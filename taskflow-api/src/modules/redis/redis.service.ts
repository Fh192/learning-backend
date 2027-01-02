import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, RedisClientType } from 'redis'

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
    readonly client: RedisClientType
    private readonly logger = new Logger(RedisService.name)

    constructor(configService: ConfigService) {
        this.client = createClient({
            url: configService.getOrThrow<string>('REDIS_URL'),
        })

        this.client.on('error', (error) => {
            this.logger.error(error)
        }).on('ready', () => {
            this.logger.log('Redis connected')
        })
    }

    async onModuleInit() {
        await this.client.connect()
    }

    async onModuleDestroy() {
        await this.client.close()
    }
}
