import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { UsersModule } from './modules/users/users.module.js';
import { WorkspacesModule } from './modules/workspaces/workspaces.module.js';
import { ProjectsModule } from './modules/projects/projects.module.js';
import { TasksModule } from './modules/tasks/tasks.module.js';
import { CommentsModule } from './modules/comments/comments.module.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import Joi from 'joi';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware.js';
import { APP_FILTER } from '@nestjs/core';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter.js';
import { MailModule } from './modules/mail/mail.module.js';
import { AppService } from './app.service.js';
import { AppController } from './app.controller.js';
import { LoggingMiddleware } from './common/middleware/logging.middleware.js';
import { PrismaModule } from './modules/prisma/prisma.module.js';
import { MembershipModule } from './modules/membership/membership.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { WorkspaceAccessModule } from './modules/workspace-access/workspace-access.module.js';

@Module({
  imports: [
    UsersModule,
    WorkspacesModule,
    ProjectsModule,
    TasksModule,
    CommentsModule,
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        PORT: Joi.number().port().default(3000),
        DATABASE_URL: Joi.string().required(),
        NODE_ENV: Joi.string().default('development'),
        SMTP_HOST: Joi.string().required(),
        JWT_SECRET: Joi.string().required()
      })
    }),
    MailModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        host: configService.getOrThrow('SMTP_HOST'),
        // ...
      }),
    }),
    PrismaModule,
    MembershipModule,
    AuthModule,
    WorkspaceAccessModule
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter
    },
    AppService
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware, LoggingMiddleware).forRoutes('*')
  }
}
