import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { OutboxService } from "./outbox.service.js";
import { setTimeout as sleep } from "node:timers/promises";
import { StreamsService } from "../streams/streams.service.js";
import { ClaimedOutboxEvent } from "./interfaces/claimed-outbox-event.interface.js";
import { BATCH_SIZE, CONSUME_TIMEOUT } from "./constants/worker.constants.js";

@Injectable()
export class OutboxWorker implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(OutboxWorker.name)
    private consumerLoop?: Promise<void>
    private running = false

    constructor(
        private readonly streams: StreamsService,
        private readonly outbox: OutboxService
    ) { }

    private async handleEvent(event: ClaimedOutboxEvent) {
        try {
            await this.streams.publish({
                eventId: event.id,
                stream: event.stream,
                type: event.type,
                payload: event.payload
            })

            const success = await this.outbox.markPublished(event.id, event.lockToken)

            if (!success) {
                this.logger.warn({
                    eventId: event.id,
                }, 'Outbox lease lost')
            }
        } catch (err) {
            const success = await this.outbox.markFailed(event.id, event.lockToken, event.attempts, err)

            if (!success) {
                this.logger.warn({
                    eventId: event.id,
                }, 'Outbox lease lost')
            }
        }
    }

    private async processBatch(events: ClaimedOutboxEvent[]) {
        for (const event of events) {
            try {
                await this.handleEvent(event)
            } catch (err) {
                this.logger.error({ err, eventId: event.id })
            }
        }
    }

    private async consume() {
        while (this.running) {
            try {
                const events = await this.outbox.claimBatch(BATCH_SIZE)

                if (!events.length) {
                    await sleep(CONSUME_TIMEOUT)
                    continue
                }

                await this.processBatch(events)
            } catch (err) {
                this.logger.error(err)
                await sleep(CONSUME_TIMEOUT)
            }
        }
    }


    async onModuleInit() {
        this.running = true
        this.consumerLoop = this.consume()
    }

    async onModuleDestroy() {
        this.running = false
        await this.consumerLoop
    }
}