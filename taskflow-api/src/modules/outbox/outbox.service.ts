import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { randomUUIDv7 } from 'node:crypto';
import { ClaimedOutboxEvent } from './interfaces/claimed-outbox-event.interface.js';

@Injectable()
export class OutboxService {
    constructor(private readonly prisma: PrismaService) { }

    async claimBatch(
        limit: number,
    ): Promise<ClaimedOutboxEvent[]> {
        const token = randomUUIDv7()
        const events = await this.prisma.$queryRaw<ClaimedOutboxEvent[]>`
            WITH selected_events AS (
                SELECT id FROM outbox_events
                WHERE published_at IS NULL AND (
                    locked_until IS NULL
                    OR locked_until <= NOW()
                )
                ORDER BY created_at
                LIMIT ${limit}
                FOR UPDATE SKIP LOCKED
            )

            UPDATE outbox_events
            SET locked_until = NOW() + INTERVAL '30 seconds',
                lock_token = ${token},
                attempts = attempts + 1
            WHERE id IN (SELECT id FROM selected_events)
            RETURNING id, stream, type, payload
        `

        return events
    }
}
