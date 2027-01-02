export interface PublishPayload<T> {
    stream: string,
    type: string,
    eventId: string,
    payload: T,
}