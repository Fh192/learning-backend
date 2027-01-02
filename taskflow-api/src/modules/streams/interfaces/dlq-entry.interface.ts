export interface DLQEntry {
    originalId: string
    type: string
    payload: string
    error: string
    attempts: string
    failedAt: string
}