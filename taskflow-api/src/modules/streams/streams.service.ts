import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from '../redis/redis.service.js';


@Injectable()
export class StreamsService {
    private readonly logger = new Logger(StreamsService.name)

    constructor(private readonly redis: RedisService) { }

    async publish<T>(
        stream: string,
        type: string,
        payload: T,
    ): Promise<string> {
        return this.redis.client.xAdd(stream, '*', {
            type,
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
                this.logger.error(err)
            } else {
                throw err
            }
        }
    }

}
