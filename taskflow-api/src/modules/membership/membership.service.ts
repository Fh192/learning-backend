import { Injectable } from '@nestjs/common';
import { CreateMembershipDto } from './dto/create-membership.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateMembershipRoleDto } from './dto/update-membership-role.dto.js';
import { MembershipRole } from '../../generated/prisma/enums.js';

@Injectable()
export class MembershipService {
  constructor(private readonly prisma: PrismaService) { }

  async create(workspaceId: string, dto: CreateMembershipDto) {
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

  async delete(workspaceId: string, userId: string) {
    return this.prisma.membership.delete({
      where: {
        userId_workspaceId: {
          workspaceId,
          userId,
        },
        role: {
          not: MembershipRole.OWNER
        }
      }
    })
  }
}
