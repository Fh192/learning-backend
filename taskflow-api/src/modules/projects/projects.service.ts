import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { UpdateProjectDto } from './dto/update-project.dto.js';
import { WorkspaceAccessService } from '../workspace-access/workspace-access.service.js';
import { MembershipRole } from '../../generated/prisma/enums.js';
import { CacheService } from '../cache/cache.service.js';

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
    private readonly workspaceAccessService: WorkspaceAccessService
  ) { }

  private getRedisKey(id: string) {
    return `project:${id}`
  }

  async findOne(id: string, currentUserId: string) {
    const project = await this.cache.getOrSet(
      this.getRedisKey(id),
      () => this.prisma.project.findUniqueOrThrow({
        where: { id },
      }),
      300
    )


    await this.workspaceAccessService.assertAccess(
      project.workspaceId,
      currentUserId,
      [MembershipRole.MEMBER, MembershipRole.ADMIN, MembershipRole.OWNER]
    )

    return project
  }

  async create(currentUserId: string, data: CreateProjectDto) {
    await this.workspaceAccessService.assertAccess(
      data.workspaceId,
      currentUserId,
      [MembershipRole.ADMIN, MembershipRole.OWNER]
    )

    return this.prisma.project.create({ data });
  }

  async update(id: string, currentUserId: string, data: UpdateProjectDto) {
    const { workspaceId } = await this.prisma.project.findUniqueOrThrow({
      where: { id },
      select: { workspaceId: true }
    });

    await this.workspaceAccessService.assertAccess(
      workspaceId,
      currentUserId,
      [MembershipRole.ADMIN, MembershipRole.OWNER]
    )

    const project = await this.prisma.project.update({
      where: { id },
      data,
    });

    await this.cache.del(this.getRedisKey(id))

    return project
  }

  async delete(id: string, currentUserId: string) {
    const { workspaceId } = await this.prisma.project.findUniqueOrThrow({
      where: { id },
      select: { workspaceId: true }
    });

    await this.workspaceAccessService.assertAccess(
      workspaceId,
      currentUserId,
      [MembershipRole.ADMIN, MembershipRole.OWNER]
    )

    const project = await this.prisma.project.delete({
      where: { id },
    });

    await this.cache.del(this.getRedisKey(id))

    return project
  }
}
