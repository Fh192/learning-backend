import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto.js';
import { MembershipRole, TaskStatus } from '../../generated/prisma/enums.js';
import { TransferOwnershipDto } from './dto/transfer-ownership.dto.js';
import { CacheService } from '../cache/cache.service.js';
import { PubSubService } from '../pub-sub/pub-sub.service.js';
import { WorkspaceUpdatedEvent } from './interfaces/workspace-updated-event.interface.js';

@Injectable()
export class WorkspacesService {
  private readonly logger = new Logger(WorkspacesService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly pubSub: PubSubService
  ) { }

  private getRedisKey(id: string) {
    return `workspace:${id}`
  }

  async findOne(id: string) {
    return this.cache.getOrSet(
      this.getRedisKey(id),
      () => this.prisma.workspace.findUniqueOrThrow({
        where: { id },
      }),
      300
    )
  }

  async create(userId: string, data: CreateWorkspaceDto) {
    return this.prisma.workspace.create({
      data: {
        name: data.name,
        memberships: {
          create: {
            userId,
            role: MembershipRole.OWNER
          }
        }
      }
    });
  }

  async update(id: string, data: UpdateWorkspaceDto) {
    const workspace = await this.prisma.workspace.update({
      where: { id },
      data,
    });

    const [, pubResult] = await Promise.allSettled([
      this.cache.del(this.getRedisKey(id)),
      this.pubSub.publish('workspace.updated', {
        workspaceId: workspace.id,
        name: workspace.name,
        updatedAt: workspace.updatedAt.toISOString(),
      } satisfies WorkspaceUpdatedEvent)
    ])

    if (pubResult.status === 'rejected') {
      this.logger.error(pubResult.reason, 'Failed to publish event')
    }

    return workspace
  }

  async delete(id: string) {
    const workspace = await this.prisma.workspace.delete({
      where: { id },
    });

    await this.cache.del(this.getRedisKey(id))

    return workspace
  }

  async transferOwnership(workspaceId: string, currentOwnerId: string, data: TransferOwnershipDto) {
    if (currentOwnerId === data.newOwnerId) {
      throw new ConflictException('newOwnerId must be different from currentOwnerId')
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.membership.update({
        where: {
          userId_workspaceId: {
            workspaceId,
            userId: currentOwnerId
          },
          role: MembershipRole.OWNER
        },
        data: {
          role: MembershipRole.ADMIN
        }
      })

      await tx.membership.update({
        where: {
          userId_workspaceId: {
            workspaceId,
            userId: data.newOwnerId
          },
          role: {
            not: MembershipRole.OWNER
          }
        },
        data: {
          role: MembershipRole.OWNER
        }
      })
    })
  }

  async getProjects(workspaceId: string) {
    const { projects } = await this.prisma.workspace.findUniqueOrThrow({
      where: {
        id: workspaceId
      },
      select: {
        projects: {
          include: {
            _count: {
              select: {
                tasks: {
                  where: {
                    status: { not: TaskStatus.DONE },
                    deletedAt: null
                  }
                }
              }
            },
          }
        }
      }
    })

    return projects.map(({ _count, ...project }) => ({
      ...project,
      activeTasksCount: _count.tasks
    }))
  }
}
