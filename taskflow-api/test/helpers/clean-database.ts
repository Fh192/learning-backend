import { PrismaService } from "../../src/modules/prisma/prisma.service.js";

export async function cleanDatabase(prisma: PrismaService) {
    await prisma.$executeRaw`
        TRUNCATE TABLE "users", "workspaces", "memberships", "projects", "tasks" CASCADE
    `
}