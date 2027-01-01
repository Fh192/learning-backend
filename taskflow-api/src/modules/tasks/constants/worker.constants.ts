export const WORKER_STREAM_GROUP_NAME = 'notifications'
export const TASKS_STREAM_NAME = 'tasks:events'
export const WORKER_AUTO_CLAIM_INTERVAL_MS = 10_000
export const WORKER_MIN_IDLE_TIME = 30_000
export const TASKS_DLQ_STREAM_NAME = 'tasks:events:dlq'
export const WORKER_MAX_ATTEMPTS = 3

export const moveToDLQScript = `
    redis.call('XADD', KEYS[2], '*', 'data', ARGV[3])
    redis.call('XACK', KEYS[1], ARGV[1], ARGV[2])
`