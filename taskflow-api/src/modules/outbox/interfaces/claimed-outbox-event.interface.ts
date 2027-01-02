import { Prisma } from "../../../generated/prisma/client.js"

export interface ClaimedOutboxEvent {
    id: string
    stream: string
    type: string
    payload: Prisma.JsonValue
    lockToken: string
    attempts: number
}