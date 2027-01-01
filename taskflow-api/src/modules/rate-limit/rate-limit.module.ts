import { Module } from '@nestjs/common';
import { RateLimitService } from './rate-limit.service.js';
import { RedisModule } from '../redis/redis.module.js';
import { RedisThrottlerStorage } from './redis-throttler.storage.js';

@Module({
  providers: [RateLimitService, RedisThrottlerStorage],
  imports: [RedisModule],
  exports: [RateLimitService, RedisThrottlerStorage]
})
export class RateLimitModule { }
