import { LogLevel } from "@nestjs/common"

export const getLogLevel = (statusCode: number, path: string): LogLevel => {
    if (statusCode >= 500) return 'error'
    if (statusCode >= 400) return 'warn'
    if (path.startsWith('/health/') || path === '/metrics') return 'debug'
    return 'log'
}