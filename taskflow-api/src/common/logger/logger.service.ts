import { Inject, Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import pino from 'pino'
import { MODULE_OPTIONS_TOKEN } from './logger.module-definition.js';
import type { LoggerOptions } from './logger.interface.js';
import { getRequestId } from '../request-context.js';

@Injectable()
export class LoggerService implements NestLoggerService {
    private readonly logger: pino.Logger

    constructor(
        @Inject(MODULE_OPTIONS_TOKEN)
        private readonly options: LoggerOptions
    ) {
        this.logger = pino({
            ...this.options,
            redact: {
                paths: [
                    'password',
                    'passwordHash',
                    'accessToken',
                    'refreshToken',
                    'refreshTokenHash',
                    'headers.authorization',
                    'headers.cookie',
                    'body.password',
                    'body.refreshToken',
                ],
                censor: '[REDACTED]'
            },
            mixin() {
                return {
                    requestId: getRequestId()
                }
            }
        })
    }

    verbose(message: unknown, ...optionalParams: unknown[]) {
        this.call('trace', message, ...optionalParams)
    }

    debug(message: unknown, ...optionalParams: unknown[]) {
        this.call('debug', message, ...optionalParams)
    }

    log(message: unknown, ...optionalParams: unknown[]) {
        this.call('info', message, ...optionalParams)
    }

    warn(message: unknown, ...optionalParams: unknown[]) {
        this.call('warn', message, ...optionalParams)
    }

    error(message: unknown, ...optionalParams: unknown[]) {
        this.call('error', message, ...optionalParams)
    }

    fatal(message: unknown, ...optionalParams: unknown[]) {
        this.call('fatal', message, ...optionalParams)
    }

    private isStack(value: unknown): value is string {
        return typeof value === 'string' && /\n[ \t]+at /.test(value)
    }

    private call(level: pino.Level, message: unknown, ...params: unknown[]) {
        const fields: Record<string, unknown> = {}
        const last = params.at(-1)
        const isError = level === 'error' || level === 'fatal'

        // Nest appends the logger context after the Pino arguments.
        if (typeof last === 'string' && !(isError && this.isStack(last))) {
            fields.context = params.pop()
        }

        if (isError && typeof message === 'string' && params.length === 1 && this.isStack(params[0])) {
            const err = new Error(message)
            err.stack = params[0]
            this.logger[level]({ ...fields, err })
            return
        }

        if (message !== null && typeof message === 'object') {
            const data = message instanceof Error ? { err: message } : message
            const metadata: Record<string, unknown> = { ...data, ...fields }
            delete metadata.requestId
            const [format, ...args] = params
            this.logger[level](metadata, typeof format === 'string' ? format : undefined, ...args)
            return
        }

        this.logger[level](fields, String(message), ...params)
    }
}
