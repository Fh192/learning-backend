import { Module } from '@nestjs/common';
import { DistributedLockService } from './distributed-lock.service.js';
import { RedisModule } from '../redis/redis.module.js';

@Module({
  providers: [DistributedLockService],
  imports: [RedisModule],
  exports: [DistributedLockService]
})
export class DistributedLockModule { }
