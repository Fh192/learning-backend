import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto.js';
import { MembershipRole, TaskStatus } from '../../generated/prisma/enums.js';
import { TransferOwnershipDto } from './dto/transfer-ownership.dto.js';

@Injectable()
export class WorkspacesService {
  constructor(private readonly prisma: PrismaService) { }

  async findOne(id: string) {
    return this.prisma.workspace.findUniqueOrThrow({
      where: { id },
    });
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
    return await this.prisma.workspace.update({
      where: { id },
      data,
    });
  }

  async delete(id: string) {
    return this.prisma.workspace.delete({
      where: { id },
    });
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
