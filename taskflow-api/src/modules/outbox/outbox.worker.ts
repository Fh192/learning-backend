import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { OutboxService } from "./outbox.service.js";
import { RedisClientType } from "redis";
import { RedisService } from "../redis/redis.service.js";
import { setTimeout as sleep } from "node:timers/promises";
import { StreamsService } from "../streams/streams.service.js";
import { ClaimedOutboxEvent } from "./interfaces/claimed-outbox-event.interface.js";

@Injectable()
export class OutboxWorker implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(OutboxWorker.name)
    private readonly consumer: RedisClientType
    private consumerLoop?: Promise<void>

    private running = false

    constructor(
        private readonly redis: RedisService,
        private readonly streams: StreamsService,
        private readonly outbox: OutboxService
    ) {
        this.consumer = this.redis.client.duplicate()
        this.consumer.on('error', (err) => {
            this.logger.error(err)
        })
    }

    private async handleEvent(event: ClaimedOutboxEvent) {
        try {
            await this.streams.publish(event.id, event.stream, event.type, event.payload)
            await this.outbox.markPublished(event.id, event.lockToken)
        } catch (err) {
            await this.outbox.markFailed(event.id, event.lockToken, event.attempts, err)
        }
    }

    private async consume() {
        while (this.running) {
            try {
                const events = await this.outbox.claimBatch(10)

                if (!events.length) {
                    await sleep(1000)
                    continue
                }

                for (const event of events) {
                    await this.handleEvent(event)
                }

            } catch (err) {
                this.logger.error(err)
                await sleep(1000)
            }
        }
    }


    async onModuleInit() {
        await this.consumer.connect()
        this.running = true
        this.consumerLoop = this.consume()
    }

    async onModuleDestroy() {
        this.running = false
        await this.consumerLoop
        await this.consumer.close()
    }
}