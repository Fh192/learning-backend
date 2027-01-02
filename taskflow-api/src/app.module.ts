import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { UsersModule } from './modules/users/users.module.js';
import { WorkspacesModule } from './modules/workspaces/workspaces.module.js';
import { ProjectsModule } from './modules/projects/projects.module.js';
import { TasksModule } from './modules/tasks/tasks.module.js';
import { CommentsModule } from './modules/comments/comments.module.js';
import { ConfigModule, ConfigService } from '@nestjs/config';
import Joi from 'joi';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware.js';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter.js';
import { MailModule } from './modules/mail/mail.module.js';
import { AppService } from './app.service.js';
import { AppController } from './app.controller.js';
import { LoggingMiddleware } from './common/middleware/logging.middleware.js';
import { PrismaModule } from './modules/prisma/prisma.module.js';
import { MembershipModule } from './modules/membership/membership.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { WorkspaceAccessModule } from './modules/workspace-access/workspace-access.module.js';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler'
import { LoggerModule } from './common/logger/logger.module.js';
import { levels } from 'pino'
import { HealthModule } from './modules/health/health.module.js';
import { MetricsModule } from './modules/metrics/metrics.module.js';
import { MetricsMiddleware } from './common/middleware/metrics.middleware.js';
import { RedisThrottlerStorage } from './modules/rate-limit/redis-throttler.storage.js';
import { RateLimitModule } from './modules/rate-limit/rate-limit.module.js';
import { OutboxModule } from './modules/outbox/outbox.module.js';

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
        JWT_SECRET: Joi.string().required(),
        THROTTLER_TTL: Joi.number().integer().positive().default(60_000),
        THROTTLER_LIMIT: Joi.number().integer().positive().default(100),
        CORS_ORIGINS: Joi.string().required().custom((value: string, helpers) => {
          const urls = value.split(',').map(url => url.trim())

          const { error } = Joi.array()
            .items(Joi.string().uri({ scheme: ['http', 'https'] }))
            .validate(urls)

          return error ? helpers.error('string.uri') : urls
        }),
        LOG_LEVEL: Joi.string().equal(...Object.values(levels.labels)).default('info'),
        REDIS_URL: Joi.string().uri({ scheme: ['redis', 'rediss'] }).required(),
        REFRESH_TOKEN_TTL: Joi.number().integer().positive().default(2592000)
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
    WorkspaceAccessModule,
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule, RateLimitModule],
      inject: [ConfigService, RedisThrottlerStorage],
      useFactory: (
        configService: ConfigService,
        storage: RedisThrottlerStorage
      ) => ({
        throttlers: [
          {
            ttl: configService.getOrThrow<number>('THROTTLER_TTL'),
            limit: configService.getOrThrow<number>('THROTTLER_LIMIT'),
            blockDuration: 0
          }
        ],
        storage
      })
    }),
    LoggerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        level: configService.getOrThrow('LOG_LEVEL'),
        ...(configService.getOrThrow('NODE_ENV') === 'development' && {
          transport: {
            target: 'pino-pretty',
            options: {
              colorize: true,
              translateTime: 'SYS:standard',
              ignore: 'pid,hostname',
            }
          }
        })
      }),
    }),
    HealthModule,
    MetricsModule,
    RateLimitModule,
    OutboxModule
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_FILTER,
      useClass: GlobalExceptionFilter
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard
    },
    AppService
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware, LoggingMiddleware).forRoutes('*')
    consumer.apply(MetricsMiddleware).exclude('/metrics', '/health/{*path}').forRoutes('*')
  }
}
