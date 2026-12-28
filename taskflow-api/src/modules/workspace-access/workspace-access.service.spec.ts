import { ForbiddenException } from "@nestjs/common"
import { MembershipRole } from "../../generated/prisma/enums.js"
import type { PrismaService } from "../prisma/prisma.service.js"
import { WorkspaceAccessService } from "./workspace-access.service.js"

describe('WorkspaceAccessService', () => {
    let service: WorkspaceAccessService
    const workspaceId = '01a2bcec-b5c1-766a-8d00-3b9a12815056'
    const userId = '01a2bcec-d98a-75fc-b455-68839fc46ce3'

    const prisma = {
        membership: {
            findUnique: vi.fn(),
            assertAccess: vi.fn()
        }
    }

    beforeEach(() => {
        vi.resetAllMocks()
        service = new WorkspaceAccessService(prisma as unknown as PrismaService)
    })

    describe('getRole', () => {
        it('returns role of an existing user', async () => {
            const role = MembershipRole.MEMBER

            prisma.membership.findUnique.mockResolvedValue({ role })

            const result = await service.getRole(workspaceId, userId)

            expect(result).toBe(role)
        })

        it('returns un undefined when user not exists', async () => {
            prisma.membership.findUnique.mockResolvedValue(null)

            const result = await service.getRole(workspaceId, userId)

            expect(result).toBeUndefined()
        })
    })

    describe('assertAccess', () => {
        describe('[ADMIN, OWNER] roles', () => {
            const roles = [MembershipRole.ADMIN, MembershipRole.OWNER]

            it('user with ADMIN role has access', async () => {
                prisma.membership.findUnique.mockResolvedValue({ role: MembershipRole.ADMIN })

                await expect(service.assertAccess(workspaceId, userId, roles)).resolves.toBeUndefined()
            })

            it('user with OWNER role has access', async () => {
                prisma.membership.findUnique.mockResolvedValue({ role: MembershipRole.OWNER })

                await expect(service.assertAccess(workspaceId, userId, roles)).resolves.toBeUndefined()
            })

            it('throws ForbiddenException for user with role MEMBER', async () => {
                prisma.membership.findUnique.mockResolvedValue({ role: MembershipRole.MEMBER })

                await expect(service.assertAccess(workspaceId, userId, roles)).rejects.toThrow(ForbiddenException)
            })
        })

        it('throws ForbiddenException when user is not in workspace', async () => {
            prisma.membership.findUnique.mockResolvedValue(null)

            await expect(service.assertAccess(workspaceId, userId, [MembershipRole.MEMBER])).rejects.toThrow(ForbiddenException)
        })

        it('throws ForbiddenException for user with role OWNER when roles array is empty', async () => {
            prisma.membership.findUnique.mockResolvedValue({ role: MembershipRole.OWNER })

            await expect(service.assertAccess(workspaceId, userId, [])).rejects.toThrow(ForbiddenException)
        })
    })
})