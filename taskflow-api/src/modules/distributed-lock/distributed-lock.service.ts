import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';
import { randomUUID } from 'node:crypto';
import { releaseScript } from './constants/release-lock.lua.js';

@Injectable()
export class DistributedLockService {
    constructor(private readonly redis: RedisService) { }

    private getLockKey(key: string) {
        return `lock:${key}`
    }

    async acquire(
        key: string,
        ttl: number,
    ): Promise<string | null> {
        const token = randomUUID()
        const result = await this.redis.client.set(this.getLockKey(key), token, {
            condition: 'NX',
            expiration: {
                type: 'PX',
                value: ttl
            }
        })

        return result === null ? result : token
    }

    async release(
        key: string,
        token: string,
    ): Promise<boolean> {
        const result = await this.redis.client.eval(releaseScript, {
            keys: [this.getLockKey(key)],
            arguments: [token]
        })

        return result === 1
    }
}
