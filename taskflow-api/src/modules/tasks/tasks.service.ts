import { BadRequestException, ForbiddenException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { GetTasksDto } from './dto/get-tasks.dto.js';
import { Prisma } from '../../generated/prisma/client.js';
import { OffsetPaginationDto } from '../../common/dto/pagination.dto.js';

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) { }

  private async checkUserMembership(
    { projectId, userId }: { projectId: string, userId: string }
  ) {
    return await this.prisma.project.findFirst({
      where: {
        id: projectId,
        workspace: {
          memberships: {
            some: { userId }
          }
        }
      },
      select: {
        id: true
      }
    })
  }

  async findAll(query: GetTasksDto) {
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
      deletedAt: query.deleted ? { not: null } : null
    }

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

  async findOne(id: string) {
    return this.prisma.task.findUniqueOrThrow({
      where: {
        id,
        deletedAt: null
      },
    });
  }

  async create(creatorId: string, data: CreateTaskDto) {
    const isCreatorInWorkspace = await this.checkUserMembership({
      projectId: data.projectId,
      userId: creatorId
    })

    if (!isCreatorInWorkspace) {
      throw new ForbiddenException('You are not in this workspace')
    }

    if (data.assigneeId) {
      const isAssigneeInWorkspace = await this.checkUserMembership({
        projectId: data.projectId,
        userId: data.assigneeId
      })

      if (!isAssigneeInWorkspace) {
        throw new ForbiddenException('Assignee is not in this workspace')
      }
    }

    return this.prisma.task.create({
      data: {
        ...data,
        creatorId
      }
    });
  }

  async update(id: string, data: UpdateTaskDto) {
    if (data.assigneeId) {
      const { projectId } = await this.prisma.task.findUniqueOrThrow({
        where: { id },
        select: { projectId: true }
      })

      const isAssigneeInWorkspace = await this.checkUserMembership({
        projectId: projectId,
        userId: data.assigneeId
      })

      if (!isAssigneeInWorkspace) {
        throw new ForbiddenException('Assignee is not in this workspace')
      }
    }

    return await this.prisma.task.update({
      where: {
        id,
        deletedAt: null
      },
      data,
    });
  }

  async delete(id: string) {
    return this.prisma.task.update({
      where: {
        id,
        deletedAt: null
      },
      data: { deletedAt: new Date() }
    });
  }

  async restore(id: string) {
    return this.prisma.task.update({
      where: {
        id,
        deletedAt: { not: null }
      },
      data: { deletedAt: null }
    });
  }

  async getDetails(taskId: string) {
    const { _count: { comments: commentsCount }, ...result } = await this.prisma.task.findUniqueOrThrow({
      where: {
        id: taskId,
        deletedAt: null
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
