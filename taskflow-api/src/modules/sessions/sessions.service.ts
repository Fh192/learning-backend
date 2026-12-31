import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';
import { Session } from './interfaces/session.interface.js';

@Injectable()
export class SessionsService {
    constructor(private readonly redis: RedisService) { }

    private getRedisKey(hash: string) {
        return `session:${hash}`
    }

    async create(tokenHash: string, session: Session): Promise<void> {
        await this.redis.client.set(
            this.getRedisKey(tokenHash),
            JSON.stringify(session),
            {
                expiration: {
                    type: 'PXAT',
                    value: session.expiresAt
                }
            }
        )
    }

    async find(tokenHash: string): Promise<Session | null> {
        const session = await this.redis.client.get(this.getRedisKey(tokenHash))
        return session === null ? session : JSON.parse(session)
    }

    async consume(tokenHash: string): Promise<Session | null> {
        const session = await this.redis.client.getDel(this.getRedisKey(tokenHash))
        return session === null ? session : JSON.parse(session)
    }

    async revoke(tokenHash: string): Promise<void> {
        await this.redis.client.del(this.getRedisKey(tokenHash))
    }
}
