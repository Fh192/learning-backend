import { LogLevel } from "@nestjs/common"

export const getLogLevel = (statusCode: string): LogLevel => {
    if (statusCode.startsWith('4')) return 'warn'
    if (statusCode.startsWith('5')) return 'error'
    return 'log'
}