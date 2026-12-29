import { WorkspaceModel } from "../../src/generated/prisma/models.js";
import { PrismaService } from "../../src/modules/prisma/prisma.service.js";

export const createWorkspace = (
    prisma: PrismaService,
    overrides: Partial<Pick<WorkspaceModel, 'name'>> = {}
) => {
    return prisma.workspace.create({
        data: {
            name: 'Test Workspace',
            ...overrides
        }
    })
}