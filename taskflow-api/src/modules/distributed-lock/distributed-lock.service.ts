import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';
import { randomUUID } from 'node:crypto';
import { releaseScript } from './constants/release-lock.lua.js';
import { LockAlreadyAcquiredError } from './errors/lock-already-acquired.error.js';
import { tryCatch } from '../../common/utils/tryCatch.js';

@Injectable()
export class DistributedLockService {
    private readonly logger = new Logger(DistributedLockService.name)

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

        return result === 'OK' ? token : null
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

    async withLock<T>(
        key: string,
        ttl: number,
        factory: () => Promise<T>,
    ): Promise<T> {
        const token = await this.acquire(key, ttl)

        if (!token) {
            throw new LockAlreadyAcquiredError()
        }

        try {
            return await factory()
        } finally {
            const [success, error] = await tryCatch(
                this.release(key, token)
            )

            if (error) {
                this.logger.error({ key, error }, 'Failed to release lock')
            } else if (!success) {
                this.logger.warn({ key }, 'Lock was lost')
            }
        }
    }

}
