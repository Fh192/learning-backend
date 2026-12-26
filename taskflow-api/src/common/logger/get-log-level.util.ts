import { LogLevel } from "@nestjs/common"

export const getLogLevel = (statusCode: number): LogLevel => {
    if (statusCode >= 500) return 'warn'
    if (statusCode >= 400) return 'error'
    return 'log'
}