import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { RedisClientType } from "redis";
import { RedisService } from "../../redis/redis.service.js";
import { StreamsService } from "../../streams/streams.service.js";
import { setTimeout as sleep } from "node:timers/promises";
import { WORKER_STREAM_GROUP_NAME, TASKS_STREAM_NAME, WORKER_AUTO_CLAIM_INTERVAL_MS, WORKER_MIN_IDLE_TIME, WORKER_MAX_ATTEMPTS, TASKS_DLQ_STREAM_NAME, TASK_CREATED_EVENT } from "../constants/worker.constants.js";
import { randomUUID } from "node:crypto";
import { DLQEntry } from "../../streams/interfaces/dlq-entry.interface.js";
import { moveToDLQScript } from "../constants/move-to-dlq.lua.js";
import { StreamMessage } from "../../streams/interfaces/stream-message.interface.js";
import { NotificationsService } from "../../notifications/notifications.service.js";
import { TaskCreatedNotification } from "../../notifications/interfaces/task-created-notification.interface.js";

@Injectable()
export class TaskNotificationsWorker implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(TaskNotificationsWorker.name)
    private readonly consumer: RedisClientType
    private readonly consumerId = randomUUID()

    private running = false
    private consumerLoop?: Promise<void>
    private lastClaimAt = 0

    constructor(
        private readonly redis: RedisService,
        private readonly streams: StreamsService,
        private readonly notifications: NotificationsService
    ) {
        this.consumer = this.redis.client.duplicate()
        this.consumer.on('error', (err) => {
            this.logger.error(err)
        })
    }

    private async handleMessage({ id, message }: StreamMessage) {
        try {
            const payload = JSON.parse(message.payload)

            switch (message.type) {
                case TASK_CREATED_EVENT:
                    await this.handleTaskCreated(id, payload)
                    break
                default:
                    this.logger.log({
                        type: message.type,
                        payload: JSON.parse(message.payload)
                    })
            }
        } catch (err) {
            this.logger.error({ err, messageId: id }, 'Failed to process message')
            const attempts = await this.getDeliveryCount(id)

            if (attempts !== null && attempts >= WORKER_MAX_ATTEMPTS) {
                await this.moveToDLQ({
                    attempts: String(attempts),
                    error: err instanceof Error ? err.message : 'Unknown error',
                    failedAt: new Date().toISOString(),
                    originalId: id,
                    payload: message.payload,
                    type: message.type
                })
            }

            return
        }

        await this.consumer.xAck(
            TASKS_STREAM_NAME,
            WORKER_STREAM_GROUP_NAME,
            id
        )
    }

    private async handleTaskCreated(id: string, payload: TaskCreatedNotification) {
        if (!payload.assigneeId) return

        await this.notifications.createTaskAssignedNotification(
            `${TASKS_STREAM_NAME}:${id}`,
            payload.taskId,
            payload.assigneeId
        )
    }

    private async processBatch(messages: StreamMessage[]) {
        for (const message of messages) {
            try {
                await this.handleMessage(message)
            } catch (error) {
                this.logger.error({
                    error,
                    messageId: message.id,
                })
            }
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
            await this.processBatch(stream.messages)
        }
    }

    private async claimPendingMessages() {
        let cursor = '0-0'

        do {
            const { nextId, messages } = await this.consumer.xAutoClaim(
                TASKS_STREAM_NAME,
                WORKER_STREAM_GROUP_NAME,
                this.consumerId,
                WORKER_MIN_IDLE_TIME,
                cursor,
                { COUNT: 10 }
            )

            cursor = nextId

            await this.processBatch(messages as StreamMessage[])
        } while (cursor !== '0-0' && this.running)

        this.lastClaimAt = Date.now()
    }

    private async consume() {
        while (this.running) {
            try {
                if (Date.now() - this.lastClaimAt >= WORKER_AUTO_CLAIM_INTERVAL_MS) {
                    await this.claimPendingMessages()
                    if (!this.running) return
                }

                await this.readMessages()
            } catch (err) {
                this.logger.error(err)
                await sleep(1000)
            }
        }
    }

    private async getDeliveryCount(
        id: string,
    ): Promise<number | null> {
        const [pending] = await this.consumer.xPendingRange(
            TASKS_STREAM_NAME,
            WORKER_STREAM_GROUP_NAME,
            id,
            id,
            1
        )

        return pending?.deliveriesCounter ?? null
    }

    private async moveToDLQ(entry: DLQEntry): Promise<void> {
        await this.consumer.eval(moveToDLQScript, {
            keys: [
                TASKS_STREAM_NAME,
                TASKS_DLQ_STREAM_NAME
            ],
            arguments: [
                WORKER_STREAM_GROUP_NAME,
                entry.originalId,
                JSON.stringify(entry),
                this.consumerId
            ]
        })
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
