import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';

@Injectable()
export class RateLimitService {
    constructor(private readonly redis: RedisService) { }

    async increment(
        key: string,
        ttl: number,
    ): Promise<{
        totalHits: number;
        timeToExpire: number;
    }> {
        const window = Math.floor(Date.now() / ttl)
        const redisKey = `rate-limit:${key}:${window}`
        const [totalHits, , timeToExpire] = await this.redis.client
            .multi<'untyped'>()
            .incr(redisKey)
            .pExpire(redisKey, ttl, 'NX')
            .pTTL(redisKey)
            .exec()


        return {
            totalHits,
            timeToExpire
        }
    }
}
