import { Module } from '@nestjs/common';
import { StreamsService } from './streams.service.js';
import { RedisModule } from '../redis/redis.module.js';

@Module({
  imports: [RedisModule],
  providers: [StreamsService],
  exports: [StreamsService]
})
export class StreamsModule {
}
