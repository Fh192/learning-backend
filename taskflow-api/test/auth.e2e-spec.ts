import { INestApplication } from "@nestjs/common"
import { createTestApp } from "./create-test-app.js"
import request from 'supertest'
import { RegisterDto } from "../src/modules/auth/dto/register.dto.js"
import { cleanDatabase } from "./helpers/clean-database.js"
import { PrismaService } from "../src/modules/prisma/prisma.service.js"

describe('Auth E2E', () => {
    let app: INestApplication
    let prisma: PrismaService

    beforeAll(async () => {
        app = await createTestApp()
        prisma = app.get(PrismaService)
    })


    beforeEach(async () => {
        await cleanDatabase(prisma)
    })

    afterAll(async () => {
        await app.close()
    })

    describe('POST /auth/register', () => {
        const ROUTE = '/auth/register'

        it('201 if valid dto', async () => {
            await request(app.getHttpServer())
                .post(ROUTE)
                .send<RegisterDto>({
                    email: 'test@example.com',
                    name: 'Test Name',
                    password: '12345678'
                })
                .expect(201)
        })

        it('400 if invalid email', async () => {
            await request(app.getHttpServer())
                .post(ROUTE)
                .send<RegisterDto>({
                    email: 'invalid',
                    name: 'Test Name',
                    password: '12345678'
                })
                .expect(400)
        })

        it('400 if invalid password', async () => {
            await request(app.getHttpServer())
                .post(ROUTE)
                .send<RegisterDto>({
                    email: 'test@example.com',
                    name: 'Test Name',
                    password: '1'
                })
                .expect(400)
        })

        it('400 if with unknown field', async () => {
            await request(app.getHttpServer())
                .post(ROUTE)
                .send({
                    email: 'test@example.com',
                    name: 'Test Name',
                    password: '12345678',
                    unknown: 'unknown'
                })
                .expect(400)
        })
    })

    describe('GET /projects/:id', () => {
        const ROUTE = '/projects/:id'

        it('401 if jwt is not provided', async () => {
            await request(app.getHttpServer())
                .get(ROUTE)
                .expect(401)
        })

        it('401 if jwt is not valid', async () => {
            await request(app.getHttpServer())
                .get(ROUTE)
                .set('Authorization', 'invalid')
                .expect(401)
        })
    })
})