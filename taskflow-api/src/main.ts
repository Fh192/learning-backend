import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { ConfigService } from '@nestjs/config';
import { LoggerService } from './common/logger/logger.service.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true
  });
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

  const config = new DocumentBuilder()
    .setTitle('Taskflow API')
    .setDescription('Taskflow API Description')
    .setVersion('1.0')
    .build()

  const documentFactory = () => SwaggerModule.createDocument(app, config)
  SwaggerModule.setup('docs', app, documentFactory)

  await app.listen(configService.getOrThrow<number>('PORT'));
}
await bootstrap();
