export interface DLQEntry {
    originalId: string
    eventId: string
    type: string
    payload: string
    error: string
    attempts: string
    failedAt: string
}