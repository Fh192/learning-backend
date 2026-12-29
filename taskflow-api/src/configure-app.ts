import { INestApplication, ValidationPipe } from "@nestjs/common"
import { ConfigService } from "@nestjs/config"
import { LoggerService } from "./common/logger/logger.service.js"
import helmet from "helmet"

export const configureApp = (app: INestApplication) => {
    const configService = app.get(ConfigService)

    app.useLogger(app.get(LoggerService))

    app.enableCors({
        origin: configService.getOrThrow<string[]>('CORS_ORIGINS'),
        methods: ['GET', 'POST', 'PATCH', 'DELETE'],
        allowedHeaders: ['x-request-id', 'x-csrf-protection', 'authorization', 'content-type'],
        credentials: true,
        maxAge: 600
    })

    app.use(helmet())

    app.useGlobalPipes(new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true
    }))

    app.enableShutdownHooks()
}