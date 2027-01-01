import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';
import { slidingWindowScript } from './constants/sliding-window.lua.js';
import { randomUUID } from 'node:crypto';

@Injectable()
export class RateLimitService {
    constructor(private readonly redis: RedisService) { }

    async incrementFixedWindow(
        key: string,
        ttl: number,
    ): Promise<{
        totalHits: number;
        timeToExpire: number;
    }> {
        const window = Math.floor(Date.now() / ttl)
        const windowEnd = (window + 1) * ttl
        const redisKey = `rate-limit:${key}:${window}`
        const [totalHits, , timeToExpire] = await this.redis.client
            .multi<'untyped'>()
            .incr(redisKey)
            .pExpireAt(redisKey, windowEnd, 'NX')
            .pTTL(redisKey)
            .exec()


        return {
            totalHits,
            timeToExpire
        }
    }

    async incrementSlidingWindow(
        key: string,
        ttl: number,
        limit: number,
    ): Promise<{
        totalHits: number;
        timeToExpire: number;
        isBlocked: boolean;
    }> {
        const [totalHits, timeToExpire, blocked] = await this.redis.client.eval(slidingWindowScript, {
            keys: [`rate-limit:${key}`],
            arguments: [
                String(ttl),
                String(limit),
                randomUUID()
            ]
        }) as [number, number, 0 | 1]

        return {
            isBlocked: blocked === 1,
            totalHits,
            timeToExpire
        }
    }
}
