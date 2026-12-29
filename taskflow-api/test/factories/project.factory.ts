import { ProjectModel } from "../../src/generated/prisma/models.js";
import { PrismaService } from "../../src/modules/prisma/prisma.service.js";

export const createProject = (
    prisma: PrismaService,
    data: Pick<ProjectModel, 'name' | 'workspaceId'>
) => {
    return prisma.project.create({
        data
    })
}