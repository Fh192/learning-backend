import { INestApplication } from "@nestjs/common"
import { createTestApp } from "./create-test-app.js"
import request from "supertest"

describe('Health E2E', () => {
    let app: INestApplication

    beforeAll(async () => {
        app = await createTestApp()
    })

    afterAll(async () => {
        await app.close()
    })

    it('GET /health/live', async () => {
        const response = await request(app.getHttpServer())
            .get('/health/live')
            .expect(200)

        expect(response.body.status).toBe('ok')
    })

    it('GET /health/ready', async () => {
        const response = await request(app.getHttpServer())
            .get('/health/ready')
            .expect(200)

        expect(response.body.status).toBe('ok')
        expect(response.body.info.database.status).toBe('up')
    })

    it('GET /unknown-route', async () => {
        await request(app.getHttpServer())
            .get('/unknown-route')
            .expect(404)
    })
})