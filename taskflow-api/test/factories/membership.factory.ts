import { MembershipModel } from "../../src/generated/prisma/models.js";
import { PrismaService } from "../../src/modules/prisma/prisma.service.js";

export const createMembership = (
    prisma: PrismaService,
    data: Pick<MembershipModel, 'workspaceId' | 'userId' | 'role'>
) => {
    return prisma.membership.create({
        data
    })
}