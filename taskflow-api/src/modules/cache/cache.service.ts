import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';
import { DistributedLockService } from '../distributed-lock/distributed-lock.service.js';
import { setTimeout as sleep } from 'node:timers/promises'
import { LockAlreadyAcquiredError } from '../distributed-lock/errors/lock-already-acquired.error.js';
import { CACHE_WAIT_TIMEOUT_MS, LOCK_TTL_MS, POLLING_MAX_DELAY_MS, POLLING_MIN_DELAY_MS } from './constants/ttl.js';
@Injectable()
export class CacheService {
    private readonly logger = new Logger(CacheService.name)
    private readonly pending = new Map<string, Promise<unknown>>()

    constructor(
        private readonly redis: RedisService,
        private readonly lock: DistributedLockService
    ) { }

    async get<T>(key: string): Promise<T | null> {
        try {
            const cached = await this.redis.client.get(key)

            if (cached !== null) {
                return JSON.parse(cached)
            }

            return cached
        } catch (err) {
            this.logger.error(err)
            return null
        }
    }

    async set<T>(key: string, value: T, ttl: number) {
        try {
            await this.redis.client.set(key, JSON.stringify(value), {
                expiration: {
                    type: 'EX',
                    value: ttl
                }
            })
        } catch (err) {
            this.logger.error(err)
        }
    }

    private async loadOrCache<T>(
        key: string,
        factory: () => Promise<T>,
        ttl: number,
    ): Promise<T> {
        const cached = await this.get<T>(key)

        if (cached !== null) {
            return cached
        }

        try {
            return await this.lock.withLock(
                `cache:${key}`,
                LOCK_TTL_MS,
                async () => {
                    const cached = await this.get<T>(key)

                    if (cached !== null) {
                        return cached
                    }

                    return this.fetchAndCache(key, factory, ttl)
                }
            )

        } catch (err) {
            if (err instanceof LockAlreadyAcquiredError) {
                const result = await this.waitForResult(
                    () => this.get<T>(key),
                    CACHE_WAIT_TIMEOUT_MS
                )

                return result ?? factory()
            }

            throw err
        }
    }

    private async fetchAndCache<T>(
        key: string,
        factory: () => Promise<T>,
        ttl: number,
    ): Promise<T> {
        const value = await factory()
        await this.set(key, value, ttl)
        return value
    }

    async getOrSet<T>(
        key: string,
        factory: () => Promise<T>,
        ttl: number
    ): Promise<T> {
        const existing = this.pending.get(key)

        if (existing) {
            return existing as Promise<T>
        }

        const promise = this.loadOrCache(key, factory, ttl)
        this.pending.set(key, promise)

        try {
            return await promise
        } finally {
            this.pending.delete(key)
        }
    }

    async del(key: string) {
        try {
            await this.redis.client.del(key)
        } catch (err) {
            this.logger.error(err)
        }
    }

    private async waitForResult<T>(
        check: () => Promise<T | null>,
        timeout: number,
    ): Promise<T | null> {
        const deadline = Date.now() + timeout

        while (Date.now() < deadline) {
            const delay = POLLING_MIN_DELAY_MS + Math.floor(
                Math.random() * (POLLING_MAX_DELAY_MS - POLLING_MIN_DELAY_MS)
            )

            await sleep(delay)

            const result = await check()

            if (result !== null) {
                return result
            }
        }

        return null
    }
}
