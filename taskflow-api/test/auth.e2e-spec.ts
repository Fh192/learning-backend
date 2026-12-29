import { INestApplication } from "@nestjs/common"
import { createTestApp } from "./create-test-app.js"
import request from 'supertest'
import { RegisterDto } from "../src/modules/auth/dto/register.dto.js"
import { cleanDatabase } from "./helpers/clean-database.js"
import { PrismaService } from "../src/modules/prisma/prisma.service.js"
import { randomUUIDv7 } from "node:crypto"
import { LoginDto } from "../src/modules/auth/dto/login.dto.js"
import { registerAndLogin } from "./factories/auth.factory.js"
import { getRefreshCookie } from "./helpers/get-refresh-cookie.js"

describe('Auth E2E', () => {
    let app: INestApplication
    let prisma: PrismaService

    const registerDto = {
        email: 'test@example.com',
        name: 'Test name',
        password: '12345678'
    } satisfies RegisterDto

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
                .send<RegisterDto>(registerDto)
                .expect(201)
        })

        it('409 if user already exists', async () => {
            await request(app.getHttpServer())
                .post(ROUTE)
                .send<RegisterDto>(registerDto)
                .expect(201)

            await request(app.getHttpServer())
                .post(ROUTE)
                .send<RegisterDto>(registerDto)
                .expect(409)
        })

        it('400 if invalid email', async () => {
            const response = await request(app.getHttpServer())
                .post(ROUTE)
                .send<RegisterDto>({
                    ...registerDto,
                    email: 'invalid',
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
                    ...registerDto,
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
                    ...registerDto,
                    unknown: 'unknown'
                })
                .expect(400)

            expect(response.body).toMatchObject(getExpectedErrObj(400, [
                expect.stringContaining('unknown')
            ]))
        })
    })

    describe('POST /auth/login', () => {
        const ROUTE = '/auth/login'


        beforeEach(async () => {
            await request(app.getHttpServer())
                .post('/auth/register')
                .send<RegisterDto>(registerDto)
                .expect(201)
        })

        it('returns accessToken and sets refreshToken cookie', async () => {
            const response = await request(app.getHttpServer())
                .post(ROUTE)
                .set('x-csrf-protection', '1')
                .send<LoginDto>({
                    email: registerDto.email,
                    password: registerDto.password
                })
                .expect(200)

            const { value, attributes } = getRefreshCookie(response)

            expect(response.body).toMatchObject({ accessToken: expect.any(String) })
            expect(value).not.toBe('')
            expect(attributes).toContain('HttpOnly')
            expect(attributes).toContain('SameSite=Lax')
            expect(attributes).toContain('Path=/auth')
        })

        it('401 if invalid password', async () => {
            await request(app.getHttpServer())
                .post(ROUTE)
                .set('x-csrf-protection', '1')
                .send<LoginDto>({
                    email: registerDto.email,
                    password: 'invalid1234'
                })
                .expect(401)
        })

        it('401 if user not exists', async () => {
            await request(app.getHttpServer())
                .post(ROUTE)
                .set('x-csrf-protection', '1')
                .send<LoginDto>({
                    email: 'not-exists@example.com',
                    password: registerDto.password
                })
                .expect(401)
        })

        it('403 if CSRF header is not provided', async () => {
            await request(app.getHttpServer())
                .post(ROUTE)
                .send<LoginDto>({
                    email: registerDto.email,
                    password: registerDto.password
                })
                .expect(403)
        })
    })

    describe('POST /auth/refresh', () => {
        it('refresh tokens if cookie is valid', async () => {
            const agent = request.agent(app.getHttpServer())
            const loginResponse = await registerAndLogin(agent, registerDto)
            const { value: oldRefreshToken } = getRefreshCookie(loginResponse)

            const refreshResponse = await agent
                .post('/auth/refresh')
                .set('x-csrf-protection', '1')
                .expect(200)

            const { value: newRefreshToken } = getRefreshCookie(refreshResponse)

            expect(refreshResponse.body).toMatchObject({ accessToken: expect.any(String) })
            expect(newRefreshToken).not.toBe('')
            expect(oldRefreshToken).not.toBe(newRefreshToken)
        })

        it('401 if old refresh cookie', async () => {
            const agent = request.agent(app.getHttpServer())
            const loginResponse = await registerAndLogin(agent, registerDto)

            await agent
                .post('/auth/refresh')
                .set('x-csrf-protection', '1')
                .expect(200)

            const { pair: oldCookie } = getRefreshCookie(loginResponse)

            await request(app.getHttpServer())
                .post('/auth/refresh')
                .set('Cookie', oldCookie)
                .set('x-csrf-protection', '1')
                .expect(401)
        })

        it('401 if no refresh cookie', async () => {
            await request(app.getHttpServer())
                .post('/auth/refresh')
                .set('x-csrf-protection', '1')
                .expect(401)
        })

        it('403 if CSRF header is not provided', async () => {
            const agent = request.agent(app.getHttpServer())
            await registerAndLogin(agent, registerDto)

            await agent
                .post('/auth/refresh')
                .expect(403)
        })
    })

    describe('POST /auth/logout', () => {
        it('successful logout', async () => {
            const agent = request.agent(app.getHttpServer())
            await registerAndLogin(agent, registerDto)

            const response = await agent
                .post('/auth/logout')
                .set('x-csrf-protection', '1')
                .expect(204)

            const { value } = getRefreshCookie(response)

            expect(value).toBe('')
        })

        it('successful repeated logout', async () => {
            const agent = request.agent(app.getHttpServer())
            await registerAndLogin(agent, registerDto)

            await agent
                .post('/auth/logout')
                .set('x-csrf-protection', '1')
                .expect(204)

            await agent
                .post('/auth/logout')
                .set('x-csrf-protection', '1')
                .expect(204)
        })

        it('401 on refresh after logout', async () => {
            const agent = request.agent(app.getHttpServer())
            const loginResponse = await registerAndLogin(agent, registerDto)
            const { pair: oldRefreshToken } = getRefreshCookie(loginResponse)

            await agent
                .post('/auth/logout')
                .set('x-csrf-protection', '1')
                .expect(204)

            await request(app.getHttpServer())
                .post('/auth/refresh')
                .set('Cookie', oldRefreshToken)
                .set('x-csrf-protection', '1')
                .expect(401)
        })

        it('403 if CSRF header is not provided', async () => {
            const agent = request.agent(app.getHttpServer())
            await registerAndLogin(agent, registerDto)

            await agent
                .post('/auth/logout')
                .expect(403)
        })
    })

    describe('GET /users/me', () => {
        it('returns current user data', async () => {
            const agent = request.agent(app.getHttpServer())
            const { body: { accessToken } } = await registerAndLogin(agent, registerDto)

            const { body } = await agent
                .get('/users/me')
                .set('Authorization', `Bearer ${accessToken}`)
                .expect(200)

            expect(body).toMatchObject({ email: registerDto.email })
            expect(body).not.toHaveProperty('passwordHash')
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