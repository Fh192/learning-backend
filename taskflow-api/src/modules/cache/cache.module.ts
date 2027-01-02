import { Module } from '@nestjs/common';
import { CacheService } from './cache.service.js';
import { RedisModule } from '../redis/redis.module.js';
import { DistributedLockModule } from '../distributed-lock/distributed-lock.module.js';

@Module({
  providers: [CacheService],
  imports: [RedisModule, DistributedLockModule],
  exports: [CacheService]
})
export class CacheModule { }
