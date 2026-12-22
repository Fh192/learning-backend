import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { UpdateCommentDto } from './dto/update-comment.dto.js';
import { GetCommentsDto } from './dto/get-commetns.dto.js';
import { CursorPaginationDto } from '../../common/dto/pagination.dto.js';
import { MembershipRole } from '../../generated/prisma/enums.js';
import { Prisma } from '../../generated/prisma/client.js';

const managerRoles = [MembershipRole.ADMIN, MembershipRole.OWNER];


@Injectable()
export class CommentsService {
  constructor(private readonly prisma: PrismaService) { }

  private membershipFilter(userId: string, roles?: MembershipRole[]) {
    const member = { userId, ...(roles ? { role: { in: roles } } : {}) }
    return { task: { project: { workspace: { memberships: { some: member } } } } }
  }

  private deleteFilter(userId: string) {
    const permissions: Prisma.CommentWhereInput[] = [
      { authorId: userId, ...this.membershipFilter(userId) },
      this.membershipFilter(userId, managerRoles)
    ]

    return { OR: permissions }
  }

  async findOne(id: string, currentUserId: string) {
    return this.prisma.comment.findUniqueOrThrow({
      where: {
        id,
        task: {
          deletedAt: null,
          ...this.membershipFilter(currentUserId).task
        }
      },
    });
  }

  async findAll(query: GetCommentsDto, currentUserId: string) {
    const pagination = {
      cursor: query.cursor,
      limit: query.limit ?? 20
    } satisfies CursorPaginationDto

    const comments = await this.prisma.comment.findMany({
      where: {
        taskId: query.taskId,
        task: {
          deletedAt: null,
          ...this.membershipFilter(currentUserId).task
        }
      },
      take: pagination.limit + 1,
      ...(pagination.cursor && {
        cursor: { id: pagination.cursor },
        skip: 1
      }),
      orderBy: {
        id: 'asc'
      },
    })

    const hasNextPage = comments.length > pagination.limit

    if (hasNextPage) {
      comments.pop()
    }

    return {
      data: comments,
      nextCursor: hasNextPage
        ? comments.at(-1)?.id
        : null,
      hasNextPage
    }
  }

  async create(authorId: string, data: CreateCommentDto) {
    const accessibleTask = await this.prisma.task.findFirst({
      where: {
        id: data.taskId,
        ...this.membershipFilter(authorId).task
      },
      select: {
        id: true,
        deletedAt: true
      }
    })

    if (!accessibleTask) {
      throw new ForbiddenException()
    }

    if (accessibleTask.deletedAt) {
      throw new NotFoundException()
    }

    return this.prisma.comment.create({
      data: {
        ...data,
        authorId
      }
    });
  }

  async update(id: string, data: UpdateCommentDto, currentUserId: string) {
    return await this.prisma.comment.update({
      where: {
        id,
        authorId: currentUserId,
        task: {
          deletedAt: null,
          ...this.membershipFilter(currentUserId).task
        },
      },
      data,
    });
  }

  async delete(id: string, currentUserId: string) {
    return this.prisma.comment.delete({
      where: {
        id,
        task: { deletedAt: null },
        ...this.deleteFilter(currentUserId)
      },
    });
  }
}
