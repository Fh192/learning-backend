import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';
import { RedisClientType } from 'redis';

@Injectable()
export class PubSubService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(PubSubService.name)
    private readonly subscriber: RedisClientType

    constructor(private readonly redis: RedisService) {
        this.subscriber = this.redis.client.duplicate()
        this.subscriber.on('error', (err) => {
            this.logger.error(err)
        })

    }

    async onModuleInit() {
        await this.subscriber.connect()
    }

    async onModuleDestroy() {
        await this.subscriber.close()
    }

    async publish<T>(
        channel: string,
        payload: T,
    ): Promise<number> {
        return this.redis.client.publish(channel, JSON.stringify(payload))
    }

    async subscribe<T>(
        channel: string,
        handler: (payload: T) => void | Promise<void>,
    ): Promise<void> {
        await this.subscriber.subscribe(channel, async (message) => {
            try {
                await handler(JSON.parse(message))
            } catch (err) {
                this.logger.error(err)
            }
        })
    }

    async unsubscribe(
        channel: string,
    ): Promise<void> {
        await this.subscriber.unsubscribe(channel)
    }
}
