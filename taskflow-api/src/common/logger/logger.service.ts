import { Inject, Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import pino from 'pino'
import { MODULE_OPTIONS_TOKEN } from './logger.module-definition.js';
import type { LoggerOptions } from './logger.interface.js';
import { getRequestId } from '../request-context.js';

@Injectable()
export class LoggerService implements NestLoggerService {
    private logger: pino.Logger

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

    verbose(message: any, ...optionalParams: any[]) {
        this.call('trace', message, ...optionalParams)
    }

    debug(message: any, ...optionalParams: any[]) {
        this.call('debug', message, ...optionalParams)
    }

    log(message: any, ...optionalParams: any[]) {
        this.call('info', message, ...optionalParams)
    }

    warn(message: any, ...optionalParams: any[]) {
        this.call('warn', message, ...optionalParams)
    }

    error(message: any, ...optionalParams: any[]) {
        this.call('error', message, ...optionalParams)
    }

    fatal(message: any, ...optionalParams: any[]) {
        this.call('fatal', message, ...optionalParams)
    }

    private call(level: pino.Level, message: any, ...optionalParams: any[]) {
        const objArgs: Record<string, any> = {}
        const params: any[] = []

        if (optionalParams.length !== 0) {
            objArgs.context = optionalParams.at(-1)
            params.push(...optionalParams.slice(0, -1))
        }

        if (typeof message === 'object') {
            if (message instanceof Error) {
                objArgs.err = message
            } else {
                Object.assign(objArgs, message)
            }

            this.logger[level](objArgs, ...params)
        } else {
            this.logger[level](objArgs, message, ...params)
        }
    }
}
