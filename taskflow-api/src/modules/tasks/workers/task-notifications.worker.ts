import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { RedisClientType } from "redis";
import { RedisService } from "../../redis/redis.service.js";
import { StreamsService } from "../../streams/streams.service.js";
import { setTimeout as sleep } from "node:timers/promises";
import { WORKER_STREAM_GROUP_NAME, TASKS_STREAM_NAME } from "../constants/worker.constants.js";
import { randomUUID } from "node:crypto";

@Injectable()
export class TaskNotificationsWorker implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(TaskNotificationsWorker.name)
    private readonly consumer: RedisClientType
    private readonly consumerId = randomUUID()

    private running = false
    private consumerLoop?: Promise<void>

    constructor(
        private readonly redis: RedisService,
        private readonly streams: StreamsService
    ) {
        this.consumer = this.redis.client.duplicate()
        this.consumer.on('error', (err) => {
            this.logger.error(err)
        })
    }

    private async parseMessage({ id, message }: any) {
        try {
            this.logger.log({
                type: message.type,
                payload: JSON.parse(message.payload)
            })

            await this.consumer.xAck(
                TASKS_STREAM_NAME,
                WORKER_STREAM_GROUP_NAME,
                id
            )
        } catch (err) {
            this.logger.error(err)
        }
    }

    private async readMessages() {
        const streamEntries = await this.consumer.xReadGroup(
            WORKER_STREAM_GROUP_NAME,
            this.consumerId,
            { key: TASKS_STREAM_NAME, id: '>' },
            { COUNT: 10, BLOCK: 5000 }
        )

        for (const stream of streamEntries ?? []) {
            for (const reply of stream.messages) {
                await this.parseMessage(reply)
            }
        }
    }

    private async consume() {
        while (this.running) {
            try {
                await this.readMessages()
            } catch (err) {
                this.logger.error(err)
                await sleep(1000)
            }
        }
    }

    async onModuleInit() {
        await this.consumer.connect()
        await this.streams.createGroup(TASKS_STREAM_NAME, WORKER_STREAM_GROUP_NAME)

        this.running = true
        this.consumerLoop = this.consume()
    }

    async onModuleDestroy() {
        this.running = false
        await this.consumerLoop
        await this.consumer.close()
    }
}
