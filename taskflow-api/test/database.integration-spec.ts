import { ConfigService } from "@nestjs/config"
import { PrismaService } from "../src/modules/prisma/prisma.service.js"

describe('database', () => {
    let prisma: PrismaService
    const DATABASE_NAME = 'taskflow_test' as const

    beforeAll(() => {
        prisma = new PrismaService(new ConfigService())
        prisma.$connect()
    })

    afterAll(() => {
        prisma.$disconnect()
    })

    it('database name is taskflow_test', async () => {
        const [result] = await prisma.$queryRaw<[{ name: string }]>`
            SELECT current_database() AS name
        `

        console.log(result)

        expect(result.name).toBe(DATABASE_NAME)
    })
})