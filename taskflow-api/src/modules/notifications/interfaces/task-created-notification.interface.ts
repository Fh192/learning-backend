export interface TaskCreatedNotification {
    taskId: string
    creatorId: string
    assigneeId: string | null
}