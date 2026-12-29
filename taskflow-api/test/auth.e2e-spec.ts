import { INestApplication } from "@nestjs/common"
import { createTestApp } from "./create-test-app.js"
import request from 'supertest'
import { RegisterDto } from "../src/modules/auth/dto/register.dto.js"
import { cleanDatabase } from "./helpers/clean-database.js"
import { PrismaService } from "../src/modules/prisma/prisma.service.js"
import { randomUUIDv7 } from "node:crypto"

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
        const getExpectedErrObj = (code = 400, details: unknown[] = []) => ({
            statusCode: code,
            message: expect.any(String),
            details: expect.arrayContaining(details),
            path: ROUTE,
            requestId: expect.any(String),
            timestamp: expect.any(String)
        })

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
            const response = await request(app.getHttpServer())
                .post(ROUTE)
                .send<RegisterDto>({
                    email: 'invalid',
                    name: 'Test Name',
                    password: '12345678'
                })
                .expect(400)

            expect(response.body).toMatchObject(getExpectedErrObj(400, [
                expect.stringContaining('email')
            ]))
        })

        it('400 if invalid password', async () => {
            const response = await request(app.getHttpServer())
                .post(ROUTE)
                .send<RegisterDto>({
                    email: 'test@example.com',
                    name: 'Test Name',
                    password: '1'
                })
                .expect(400)

            expect(response.body).toMatchObject(getExpectedErrObj(400, [
                expect.stringContaining('password')
            ]))
        })

        it('400 if with unknown field', async () => {
            const response = await request(app.getHttpServer())
                .post(ROUTE)
                .send({
                    email: 'test@example.com',
                    name: 'Test Name',
                    password: '12345678',
                    unknown: 'unknown'
                })
                .expect(400)

            expect(response.body).toMatchObject(getExpectedErrObj(400, [
                expect.stringContaining('unknown')
            ]))
        })
    })

    describe('GET /projects/:id', () => {
        const ROUTE = `/projects/${randomUUIDv7()}`

        it('401 if jwt is not provided', async () => {
            await request(app.getHttpServer())
                .get(ROUTE)
                .expect(401)
        })

        it('401 if jwt is not valid', async () => {
            await request(app.getHttpServer())
                .get(ROUTE)
                .set('Authorization', 'Bearer invalid-token')
                .expect(401)
        })
    })
})