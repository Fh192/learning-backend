import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';
import { Session } from './interfaces/session.interface.js';
import { rotateSessionScript } from './constants/lua.js';

@Injectable()
export class SessionsService {
    private readonly logger = new Logger(SessionsService.name)

    constructor(private readonly redis: RedisService) { }

    private getRedisKey(hash: string) {
        return `session:${hash}`
    }

    private async execute<T>(
        operation: () => Promise<T>,
    ): Promise<T> {
        try {
            return await operation();
        } catch (error) {
            throw new ServiceUnavailableException(
                'Session storage unavailable',
                { cause: error },
            );
        }
    }

    private deserialize(value: string | null): Session | null {
        return value === null ? null : JSON.parse(value);
    }

    async create(tokenHash: string, session: Session): Promise<void> {
        await this.execute(
            () => this.redis.client.set(
                this.getRedisKey(tokenHash),
                JSON.stringify(session),
                {
                    expiration: {
                        type: 'PXAT',
                        value: session.expiresAt
                    }
                }
            )
        )

        this.logger.log({ userId: session.userId }, 'Session created')
    }

    async rotate(
        oldTokenHash: string,
        newTokenHash: string
    ): Promise<boolean> {
        const result = await this.execute(
            () => this.redis.client.eval(rotateSessionScript, {
                keys: [this.getRedisKey(oldTokenHash), this.getRedisKey(newTokenHash)],
            })
        )

        return result === 1
    }

    async find(tokenHash: string): Promise<Session | null> {
        const session = await this.execute(
            () => this.redis.client.get(this.getRedisKey(tokenHash))
        )
        return this.deserialize(session)
    }

    async consume(tokenHash: string): Promise<Session | null> {
        const session = await this.execute(
            () => this.redis.client.getDel(this.getRedisKey(tokenHash))
        )
        return this.deserialize(session)
    }

    async revoke(tokenHash: string): Promise<void> {
        const session = await this.consume(tokenHash)

        if (session !== null) {
            this.logger.log({ userId: session.userId }, 'Session revoked')
        }
    }
}
