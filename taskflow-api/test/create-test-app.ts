import { Test } from "@nestjs/testing"
import { AppModule } from "../src/app.module.js"
import { configureApp } from "../src/configure-app.js"
import { getOptionsToken } from "@nestjs/throttler"

export const createTestApp = async () => {
    const module = await Test.createTestingModule({
        imports: [AppModule]
    })
        .overrideProvider(getOptionsToken())
        .useValue([
            {
                ttl: 60_000,
                limit: 100,
                skipIf: () => true
            }
        ])
        .compile()

    const app = module.createNestApplication()

    configureApp(app)

    await app.init()

    return app
}