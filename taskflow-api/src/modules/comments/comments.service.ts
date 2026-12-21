import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { UpdateCommentDto } from './dto/update-comment.dto.js';
import { GetCommentsDto } from './dto/get-commetns.dto.js';
import { CursorPaginationDto } from '../../common/dto/pagination.dto.js';

@Injectable()
export class CommentsService {
  constructor(private readonly prisma: PrismaService) { }

  async findOne(id: string) {
    return this.prisma.comment.findUniqueOrThrow({
      where: {
        id,
        task: { deletedAt: null }
      },
    });
  }

  async findAll(query: GetCommentsDto) {
    const pagination = {
      cursor: query.cursor,
      limit: query.limit ?? 20
    } satisfies CursorPaginationDto

    const comments = await this.prisma.comment.findMany({
      where: {
        taskId: query.taskId,
        task: { deletedAt: null }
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
        project: {
          workspace: {
            memberships: {
              some: {
                userId: authorId
              }
            }
          }
        }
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

  async update(id: string, data: UpdateCommentDto) {
    return await this.prisma.comment.update({
      where: {
        id,
        task: {
          deletedAt: null
        }
      },
      data,
    });
  }

  async delete(id: string) {
    return this.prisma.comment.delete({
      where: {
        id,
        task: {
          deletedAt: null
        }
      },
    });
  }
}
