export interface StreamMessage {
    id: string
    message: {
        type: string
        payload: string
    }
}