import { Module } from '@nestjs/common';
import { PubSubService } from './pub-sub.service.js';
import { RedisModule } from '../redis/redis.module.js';

@Module({
  imports: [RedisModule],
  providers: [PubSubService],
  exports: [PubSubService]
})
export class PubSubModule { }
