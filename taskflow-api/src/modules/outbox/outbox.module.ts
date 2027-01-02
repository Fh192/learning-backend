import { Module } from '@nestjs/common';
import { OutboxService } from './outbox.service.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { OutboxWorker } from './outbox.worker.js';
import { StreamsModule } from '../streams/streams.module.js';

@Module({
  imports: [PrismaModule, StreamsModule],
  providers: [OutboxService, OutboxWorker],
  exports: [OutboxService]
})
export class OutboxModule { }
