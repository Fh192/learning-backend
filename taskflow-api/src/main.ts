import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser'
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService)

  app.enableCors({
    origin: configService.getOrThrow<string>('CORS_ORIGINS'),
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['x-request-id', 'authorization', 'content-type'],
    credentials: true,
    maxAge: 600
  })

  app.use(helmet())
  app.use(cookieParser())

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
