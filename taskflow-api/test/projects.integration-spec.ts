import { ConfigService } from "@nestjs/config"
import { PrismaService } from "../src/modules/prisma/prisma.service.js"
import { ProjectsService } from "../src/modules/projects/projects.service.js"
import { WorkspaceAccessService } from "../src/modules/workspace-access/workspace-access.service.js"
import { createUser } from "./factories/user.factory.js"
import { createMembership } from "./factories/membership.factory.js"
import { createWorkspace } from "./factories/workspace.factory.js"
import { MembershipRole } from "../src/generated/prisma/enums.js"
import { ForbiddenException } from "@nestjs/common"
import { cleanDatabase } from "./helpers/clean-database.js"
import { CreateProjectDto } from "../src/modules/projects/dto/create-project.dto.js"
import { createProject } from "./factories/project.factory.js"
import { randomUUIDv7 } from "node:crypto"

describe('ProjectsService integration', () => {
    let projectsService: ProjectsService
    let workspaceAccessService: WorkspaceAccessService
    let prisma: PrismaService

    beforeAll(async () => {
        prisma = new PrismaService(new ConfigService())
        workspaceAccessService = new WorkspaceAccessService(prisma)
        projectsService = new ProjectsService(prisma, workspaceAccessService)

        await prisma.$connect()
    })

    beforeEach(async () => {
        await cleanDatabase(prisma)
    })

    afterAll(async () => {
        await prisma.$disconnect()
    })

    describe('ProjectsService.create', () => {
        it.each([MembershipRole.OWNER, MembershipRole.ADMIN])('user with %s role creates project', async (role) => {
            const user = await createUser(prisma)
            const workspace = await createWorkspace(prisma)
            await createMembership(prisma, {
                workspaceId: workspace.id,
                userId: user.id,
                role
            })

            const dto: CreateProjectDto = {
                name: 'Test project',
                workspaceId: workspace.id,
                description: null
            }

            const project = await projectsService.create(user.id, dto)

            await expect(
                prisma.project.findUnique({
                    where: { id: project.id }
                })
            ).resolves.toMatchObject(dto)
        })

        it('throws ForbiddenException for user with MEMBER role', async () => {
            const user = await createUser(prisma)
            const workspace = await createWorkspace(prisma)
            await createMembership(prisma, {
                workspaceId: workspace.id,
                userId: user.id,
                role: MembershipRole.MEMBER
            })

            await expect(
                projectsService.create(user.id, {
                    name: 'Test project',
                    workspaceId: workspace.id,
                    description: null
                })
            ).rejects.toThrow(ForbiddenException)

            await expect(
                prisma.project.count({
                    where: { workspaceId: workspace.id }
                })
            ).resolves.toBe(0)
        })

        it('throws ForbiddenException if user is not in workspace', async () => {
            const user = await createUser(prisma)
            const workspace = await createWorkspace(prisma)

            await expect(
                projectsService.create(user.id, {
                    name: 'Test project',
                    workspaceId: workspace.id,
                    description: null
                })
            ).rejects.toThrow(ForbiddenException)

            await expect(
                prisma.project.count({
                    where: { workspaceId: workspace.id }
                })
            ).resolves.toBe(0)
        })

        it('throws ForbiddenException if user ADMIN of another workspace', async () => {
            const user = await createUser(prisma)
            const userWorkspace = await createWorkspace(prisma)
            const projectWorkspace = await createWorkspace(prisma)

            await createMembership(prisma, {
                workspaceId: userWorkspace.id,
                userId: user.id,
                role: MembershipRole.ADMIN
            })

            await expect(
                projectsService.create(user.id, {
                    name: 'Test project',
                    workspaceId: projectWorkspace.id,
                    description: null
                })
            ).rejects.toThrow(ForbiddenException)

            await expect(
                prisma.project.count({
                    where: { workspaceId: projectWorkspace.id }
                })
            ).resolves.toBe(0)
        })
    })

    describe('ProjectsService.findOne', () => {
        it.each([MembershipRole.MEMBER, MembershipRole.OWNER, MembershipRole.ADMIN])(
            'returns project if user with role %s in proper workspace',
            async (role) => {
                const [user, workspace] = await Promise.all([createUser(prisma), createWorkspace(prisma)])
                await createMembership(prisma, {
                    workspaceId: workspace.id,
                    userId: user.id,
                    role
                })
                const project = await createProject(prisma, {
                    name: 'Test Project',
                    workspaceId: workspace.id
                })

                await expect(projectsService.findOne(project.id, user.id)).resolves.toEqual(project)
            }
        )

        it('throws ForbiddenException if user is not in the proper workspace', async () => {
            const [user, userWorkspace, projectWorkspace] = await Promise.all([
                createUser(prisma),
                createWorkspace(prisma),
                createWorkspace(prisma)
            ])

            await createMembership(prisma, {
                workspaceId: userWorkspace.id,
                userId: user.id,
                role: MembershipRole.MEMBER
            })

            const project = await createProject(prisma, {
                name: 'Test Project',
                workspaceId: projectWorkspace.id
            })

            await expect(projectsService.findOne(project.id, user.id)).rejects.toThrow(ForbiddenException)
        })

        it('throws Prisma P2025 if project not exists', async () => {
            const user = await createUser(prisma)

            await expect(projectsService.findOne(randomUUIDv7(), user.id)).rejects.toMatchObject({
                code: 'P2025'
            })
        })
    })
})