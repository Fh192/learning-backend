import { randomUUID } from "crypto";
import { UserModel } from "../../src/generated/prisma/models.js";
import { PrismaService } from "../../src/modules/prisma/prisma.service.js";

export const createUser = (
    prisma: PrismaService,
    overrides: Partial<Pick<UserModel, 'name' | 'email'>> = {}
) => {
    return prisma.user.create({
        data: {
            name: 'Test user',
            email: `${randomUUID()}@example.com`,
            ...overrides
        }
    })
}