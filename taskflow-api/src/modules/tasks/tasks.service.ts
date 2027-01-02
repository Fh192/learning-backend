import { BadRequestException, ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { GetTasksDto } from './dto/get-tasks.dto.js';
import { MembershipRole, Prisma } from '../../generated/prisma/client.js';
import { OffsetPaginationDto } from '../../common/dto/pagination.dto.js';
import { StreamsService } from '../streams/streams.service.js';
import { tryCatch } from '../../common/utils/tryCatch.js';
import { TASK_CREATED_EVENT, TASKS_STREAM_NAME } from './constants/worker.constants.js';
import { TaskCreatedNotification } from '../notifications/interfaces/task-created-notification.interface.js';

const managerRoles = [MembershipRole.ADMIN, MembershipRole.OWNER];

@Injectable()
export class TasksService {
  private readonly logger = new Logger(TasksService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly streams: StreamsService
  ) { }

  private membershipFilter(userId: string, roles?: MembershipRole[]) {
    const member = roles ? { userId, role: { in: roles } } : { userId };
    return { project: { workspace: { memberships: { some: member } } } };
  }

  private editFilter(userId: string, statusOnly = false) {
    const permissions: Prisma.TaskWhereInput[] = [
      { creatorId: userId, ...this.membershipFilter(userId) },
      this.membershipFilter(userId, managerRoles),
    ];

    if (statusOnly) {
      permissions.push({ assigneeId: userId, ...this.membershipFilter(userId) });
    }

    return { OR: permissions };
  }

  async findAll(query: GetTasksDto, currentUserId: string) {
    const pagination = {
      page: query.page ?? 1,
      limit: query.limit ?? 20,
    } satisfies OffsetPaginationDto
    const where: Prisma.TaskWhereInput = {
      assigneeId: query.assigneeId,
      creatorId: query.creatorId,
      projectId: query.projectId,
      status: query.status,
      priority: query.priority,
      deletedAt: query.deleted ? { not: null } : null,
      ...this.membershipFilter(currentUserId, query.deleted ? managerRoles : undefined),
    };

    if (query.dueDateFrom && query.dueDateTo && new Date(query.dueDateFrom) > new Date(query.dueDateTo)) {
      throw new BadRequestException('dueDateFrom must be earlier than or equal to dueDateTo')
    }

    if (query.search) {
      where.title = {
        contains: query.search,
        mode: 'insensitive'
      }
    }

    if (query.dueDateFrom || query.dueDateTo) {
      where.dueDate = {
        ...(query.dueDateFrom ? { gte: new Date(query.dueDateFrom) } : {}),
        ...(query.dueDateTo ? { lte: new Date(query.dueDateTo) } : {}),
      }
    }

    return this.prisma.task.findMany({
      where,
      skip: (pagination.page - 1) * pagination.limit,
      take: pagination.limit,
      orderBy: {
        ...(query.sortBy ? {
          [query.sortBy]: query.sortOrder ?? 'asc'
        } : {}),
        id: 'asc',
      }
    })
  }

  async findOne(id: string, currentUserId: string) {
    return this.prisma.task.findUniqueOrThrow({
      where: {
        id,
        deletedAt: null,
        ...this.membershipFilter(currentUserId),
      },
    });
  }

  async create(data: CreateTaskDto, creatorId: string) {
    const members = [creatorId];
    if (data.assigneeId) members.push(data.assigneeId);

    const project = await this.prisma.project.findFirst({
      where: {
        id: data.projectId,
        AND: members.map(userId => ({
          workspace: { memberships: { some: { userId } } },
        })),
      },
      select: { id: true },
    });

    if (!project) {
      throw new ForbiddenException('Creator and assignee must belong to the workspace');
    }

    const task = await this.prisma.task.create({
      data: {
        ...data,
        creatorId
      }
    });

    const [, streamError] = await tryCatch(this.streams.publish(TASKS_STREAM_NAME, TASK_CREATED_EVENT, {
      taskId: task.id,
      creatorId: task.creatorId,
      assigneeId: task.assigneeId,
    } satisfies TaskCreatedNotification))

    if (streamError) {
      this.logger.error(streamError)
    }

    return task
  }

  async update(id: string, data: UpdateTaskDto, currentUserId: string) {
    const { status, ...otherFields } = data;
    const statusOnly = status !== undefined &&
      Object.values(otherFields).every(value => value === undefined);

    const [updated] = await this.prisma.task.updateManyAndReturn({
      where: {
        id,
        deletedAt: null,
        ...this.editFilter(currentUserId, statusOnly),
        ...(data.assigneeId && this.membershipFilter(data.assigneeId)),
      },
      data,
    });

    if (!updated) {
      // Only distinguish forbidden edits from missing tasks for workspace members.
      await this.prisma.task.findUniqueOrThrow({
        where: { id, deletedAt: null, ...this.membershipFilter(currentUserId) },
        select: { id: true },
      });
      throw new ForbiddenException('You cannot edit these task fields');
    }

    return updated;
  }

  async delete(id: string, currentUserId: string) {
    return this.prisma.task.update({
      where: { id, deletedAt: null, ...this.editFilter(currentUserId) },
      data: { deletedAt: new Date() },
    });
  }

  async restore(id: string, currentUserId: string) {
    return this.prisma.task.update({
      where: {
        id,
        deletedAt: { not: null },
        ...this.membershipFilter(currentUserId, managerRoles),
      },
      data: { deletedAt: null },
    });
  }

  async getDetails(taskId: string, currentUserId: string) {
    const { _count: { comments: commentsCount }, ...result } = await this.prisma.task.findUniqueOrThrow({
      where: {
        id: taskId,
        deletedAt: null,
        ...this.membershipFilter(currentUserId),
      },
      omit: {
        assigneeId: true,
        projectId: true,
        creatorId: true
      },
      include: {
        project: true,
        creator: {
          select: {
            id: true,
            name: true,
          }
        },
        assignee: {
          select: {
            id: true,
            name: true,
          }
        },
        _count: {
          select: {
            comments: true
          }
        }
      }
    })

    return {
      ...result,
      commentsCount,
    }
  }
}
