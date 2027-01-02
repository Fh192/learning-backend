import { Module } from '@nestjs/common';
import { TasksService } from './tasks.service.js';
import { TasksController } from './tasks.controller.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { StreamsModule } from '../streams/streams.module.js';
import { TaskNotificationsWorker } from './workers/task-notifications.worker.js';
import { RedisModule } from '../redis/redis.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';

@Module({
  controllers: [TasksController],
  providers: [TasksService, TaskNotificationsWorker],
  imports: [RedisModule, PrismaModule, StreamsModule, NotificationsModule]
})
export class TasksModule { }
