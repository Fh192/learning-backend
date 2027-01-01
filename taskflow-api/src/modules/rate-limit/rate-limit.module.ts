import { Module } from '@nestjs/common';
import { RateLimitService } from './rate-limit.service.js';
import { RedisModule } from '../redis/redis.module.js';

@Module({
  providers: [RateLimitService],
  imports: [RedisModule]
})
export class RateLimitModule { }
