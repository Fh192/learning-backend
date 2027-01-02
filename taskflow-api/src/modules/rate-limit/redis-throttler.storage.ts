import { Injectable } from "@nestjs/common";
import { ThrottlerStorage } from "@nestjs/throttler";
import { ThrottlerStorageRecord } from "@nestjs/throttler/dist/throttler-storage-record.interface.js";
import { RateLimitService } from "./rate-limit.service.js";

@Injectable()
export class RedisThrottlerStorage implements ThrottlerStorage {
    constructor(
        private readonly rateLimitService: RateLimitService,
    ) {
    }

    async increment(
        key: string,
        ttl: number,
        limit: number,
        blockDuration: number,
        throttlerName: string
    ): Promise<ThrottlerStorageRecord> {
        const { totalHits, timeToExpire: timeToExpireMs, isBlocked } = await this.rateLimitService.incrementSlidingWindow(
            `${throttlerName}:${key}`,
            ttl,
            limit
        )
        const timeToExpire = Math.ceil(timeToExpireMs / 1000)

        return {
            isBlocked,
            timeToBlockExpire: isBlocked ? timeToExpire : 0,
            timeToExpire,
            totalHits
        }
    }
}