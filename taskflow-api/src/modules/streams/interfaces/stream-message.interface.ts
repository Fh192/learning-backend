export interface StreamMessage {
    id: string
    message: {
        type: string
        eventId: string
        payload: string
    }
}