import { Injectable } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';
import { PublishPayload } from './interfaces/publish-payload.interface.js';


@Injectable()
export class StreamsService {
    constructor(private readonly redis: RedisService) { }

    async publish<T>({
        stream,
        type,
        eventId,
        payload,
    }: PublishPayload<T>): Promise<string> {
        return this.redis.client.xAdd(stream, '*', {
            type,
            eventId,
            payload: JSON.stringify(payload)
        })
    }

    async createGroup(
        stream: string,
        group: string,
    ): Promise<void> {
        try {
            await this.redis.client.xGroupCreate(stream, group, '0', {
                MKSTREAM: true
            })
        } catch (err) {
            if (err instanceof Error && err.message.includes('BUSYGROUP')) {
                return
            }

            throw err
        }
    }

}
