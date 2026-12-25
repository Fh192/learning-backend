import { ForbiddenException, Injectable } from '@nestjs/common';
import { MembershipRole } from '../../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class WorkspaceAccessService {
    constructor(private readonly prisma: PrismaService) { }

    async getRole(workspaceId: string, userId: string) {
        const membership = await this.prisma.membership.findUnique({
            where: { userId_workspaceId: { workspaceId, userId }, },
            select: { role: true }
        })

        return membership?.role
    }

    async assertAccess(workspaceId: string, userId: string, roles: MembershipRole[]) {
        const userRole = await this.getRole(workspaceId, userId)
        const hasRights = userRole !== undefined && roles.includes(userRole)

        if (!hasRights) {
            throw new ForbiddenException()
        }
    }

}
