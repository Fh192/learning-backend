import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { configureApp } from './configure-app.js';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true
  });

  configureApp(app)

  app.enableShutdownHooks()

  const configService = app.get(ConfigService)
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
