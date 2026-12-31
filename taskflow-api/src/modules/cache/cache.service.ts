import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';

@Injectable()
export class CacheService {
    private readonly logger = new Logger(CacheService.name)

    constructor(private readonly redis: RedisService) { }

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

    async getOrSet<T>(
        key: string,
        factory: () => Promise<T>,
        ttl: number
    ): Promise<T> {
        const cached = await this.get<T>(key)

        if (cached !== null) {
            return cached
        }

        const value = await factory()

        await this.set(key, value, ttl)

        return value
    }

    async del(key: string) {
        try {
            await this.redis.client.del(key)
        } catch (err) {
            this.logger.error(err)
        }
    }
}
