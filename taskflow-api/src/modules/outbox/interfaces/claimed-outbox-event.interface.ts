import { JsonValue } from "../../../generated/prisma/internal/prismaNamespace.js"

export interface ClaimedOutboxEvent {
    id: string
    stream: string
    type: string
    payload: JsonValue
}