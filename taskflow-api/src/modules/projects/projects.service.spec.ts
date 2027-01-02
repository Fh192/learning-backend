import { ForbiddenException } from "@nestjs/common"
import { MembershipRole } from "../../generated/prisma/enums.js"
import { ProjectModel } from "../../generated/prisma/models.js"
import { PrismaService } from "../prisma/prisma.service.js"
import { WorkspaceAccessService } from "../workspace-access/workspace-access.service.js"
import { CreateProjectDto } from "./dto/create-project.dto.js"
import { ProjectsModule } from "./projects.module.js"
import { ProjectsService } from "./projects.service.js"
import { Test } from '@nestjs/testing'
import { PrismaClientKnownRequestError } from "../../generated/prisma/internal/prismaNamespace.js"
import { CacheService } from "../cache/cache.service.js"

describe('ProjectsService', () => {
    let projectsService: ProjectsService
    const workspaceAccessService = {
        assertAccess: vi.fn()
    }

    const currentUserId = '01a2bd3e-ef90-715c-9d4c-66cdc4179341'
    const project: ProjectModel = {
        id: '01a2bd42-e08b-728d-8740-5f7583ab05ad',
        name: 'project name',
        workspaceId: '01a2bcec-b5c1-766a-8d00-3b9a12815056',
        description: 'project description',
        createdAt: new Date(),
        updatedAt: new Date()
    }

    const prisma = {
        project: {
            create: vi.fn(),
            findUniqueOrThrow: vi.fn()
        }
    }

    const cache = {
        getOrSet: vi.fn(
            (_key: string, factory: () => Promise<unknown>) => factory()
        ),
        del: vi.fn(),
    }

    beforeEach(async () => {
        vi.resetAllMocks()

        const module = await Test.createTestingModule({
            imports: [ProjectsModule],
        })
            .overrideProvider(PrismaService)
            .useValue(prisma)
            .overrideProvider(WorkspaceAccessService)
            .useValue(workspaceAccessService)
            .overrideProvider(CacheService)
            .useValue(cache)
            .compile()

        projectsService = module.get(ProjectsService)
    })

    describe('create', () => {
        const data: CreateProjectDto = {
            name: project.name,
            workspaceId: project.workspaceId,
            description: project.description
        }

        it('create project if user has access', async () => {
            workspaceAccessService.assertAccess.mockResolvedValue(undefined)
            prisma.project.create.mockResolvedValue(project)

            await expect(
                projectsService.create(currentUserId, data)
            ).resolves.toEqual(project)
            expect(prisma.project.create).toHaveBeenCalledWith({ data })
            expect(workspaceAccessService.assertAccess).toHaveBeenCalledWith(
                data.workspaceId,
                currentUserId,
                [MembershipRole.ADMIN, MembershipRole.OWNER]
            )
        })

        it('throws ForbiddenException if user does not have access', async () => {
            workspaceAccessService.assertAccess.mockRejectedValue(new ForbiddenException())

            await expect(
                projectsService.create(currentUserId, data)
            ).rejects.toThrow(ForbiddenException)
            expect(prisma.project.create).not.toHaveBeenCalled()
        })
    })

    describe('findOne', () => {
        it('returns project if user has access', async () => {
            workspaceAccessService.assertAccess.mockResolvedValue(undefined)
            prisma.project.findUniqueOrThrow.mockResolvedValue(project)

            await expect(
                projectsService.findOne(project.id, currentUserId)
            ).resolves.toEqual(project)
            expect(prisma.project.findUniqueOrThrow).toHaveBeenCalledWith({ where: { id: project.id } })
            expect(workspaceAccessService.assertAccess).toHaveBeenCalledWith(
                project.workspaceId,
                currentUserId,
                [MembershipRole.MEMBER, MembershipRole.ADMIN, MembershipRole.OWNER]
            )
        })

        it('throws ForbiddenException if user does not have access', async () => {
            workspaceAccessService.assertAccess.mockRejectedValue(new ForbiddenException())
            prisma.project.findUniqueOrThrow.mockResolvedValue(project)

            await expect(
                projectsService.findOne(project.id, currentUserId)
            ).rejects.toThrow(ForbiddenException)
        })

        it('do not call assertAccess if project not found ', async () => {
            const error = new Error('Project not found')

            prisma.project.findUniqueOrThrow.mockRejectedValue(error)

            await expect(
                projectsService.findOne(project.id, currentUserId)
            ).rejects.toBe(error)
            expect(workspaceAccessService.assertAccess).not.toHaveBeenCalled()
        })
    })
})


