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
        this.logger.trace(message, ...optionalParams)
    }

    debug(message: any, ...optionalParams: any[]) {
        this.logger.debug(message, ...optionalParams)
    }

    log(message: any, ...optionalParams: any[]) {
        this.logger.info(message, ...optionalParams)
    }

    warn(message: any, ...optionalParams: any[]) {
        this.logger.warn(message, ...optionalParams)
    }

    error(message: any, ...optionalParams: any[]) {
        this.logger.error(message, ...optionalParams)
    }

    fatal(message: any, ...optionalParams: any[]) {
        this.logger.fatal(message, ...optionalParams)
    }
}
