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
            RETURNING 
                id, 
                stream, 
                type, 
                payload,
                lock_token AS "lockToken",
                attempts
        `

        return events
    }

    async markPublished(
        id: string,
        lockToken: string,
    ): Promise<boolean> {
        const { count } = await this.prisma.outboxEvent.updateMany({
            where: { id, lockToken, publishedAt: null },
            data: { lockToken: null, lockedUntil: null, publishedAt: new Date() }
        })

        return count === 1
    }

    async markFailed(
        id: string,
        lockToken: string,
        attempts: number,
        error: unknown,
    ): Promise<boolean> {
        const delay = Math.min(
            1000 * 2 ** (attempts - 1),
            60_000,
        )

        const { count } = await this.prisma.outboxEvent.updateMany({
            where: { id, lockToken, publishedAt: null },
            data: {
                lockToken: null,
                lockedUntil: new Date(Date.now() + delay),
                lastError: error instanceof Error ? error.message : null
            }
        })

        return count === 1
    }
}
