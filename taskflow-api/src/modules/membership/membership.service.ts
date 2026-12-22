import { Injectable } from '@nestjs/common';
import { CreateMembershipDto } from './dto/create-membership.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateMembershipRoleDto } from './dto/update-membership-role.dto.js';
import { MembershipRole } from '../../generated/prisma/enums.js';
import { WorkspaceAccessService } from '../workspace-access/workspace-access.service.js';

@Injectable()
export class MembershipService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly workspaceAccessService: WorkspaceAccessService
  ) { }

  async create(workspaceId: string, currentUserId: string, dto: CreateMembershipDto) {
    if (dto.role && dto.role !== MembershipRole.MEMBER) {
      await this.workspaceAccessService.assertAccess(
        workspaceId,
        currentUserId,
        [MembershipRole.OWNER]
      )
    }

    return this.prisma.membership.create({
      data: { ...dto, workspaceId }
    })
  }

  async findAll(workspaceId: string) {
    return this.prisma.membership.findMany({
      where: { workspaceId },
    })
  }

  async findOne(workspaceId: string, userId: string) {
    return this.prisma.membership.findUniqueOrThrow({
      where: { userId_workspaceId: { workspaceId, userId } },
    })
  }

  async updateRole(workspaceId: string, userId: string, data: UpdateMembershipRoleDto) {
    return this.prisma.membership.update({
      data,
      where: {
        userId_workspaceId: {
          workspaceId,
          userId,
        },
        role: {
          not: MembershipRole.OWNER
        }
      },
    })
  }

  async delete(workspaceId: string, currentUserId: string, targetUserId: string) {
    const membershipToDelete = await this.prisma.membership.findUniqueOrThrow({
      where: { userId_workspaceId: { workspaceId, userId: targetUserId } },
      select: { role: true }
    })

    if (membershipToDelete.role !== MembershipRole.MEMBER) {
      await this.workspaceAccessService.assertAccess(
        workspaceId,
        currentUserId,
        [MembershipRole.OWNER]
      )
    }

    return this.prisma.membership.delete({
      where: {
        userId_workspaceId: {
          workspaceId,
          userId: targetUserId,
        },
        AND: [
          { role: { not: MembershipRole.OWNER } },
          { role: membershipToDelete.role }
        ]
      }
    })
  }
}
