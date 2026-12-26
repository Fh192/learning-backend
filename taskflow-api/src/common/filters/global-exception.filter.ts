import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { getRequestId } from '../request-context.js';
import { PrismaExceptionMapper } from '../mappers/prisma-exception-mapper.js';
import { LoggerService } from '../logger/logger.service.js';

const extractDetailsFromException = (exception: unknown) => {
    if (!(exception instanceof HttpException)) return []

    const res = exception.getResponse()

    if (typeof res === 'string' || !('message' in res) || !Array.isArray(res.message)) {
        return []
    }

    return res.message ?? []
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(GlobalExceptionFilter.name)

    catch(e: unknown, host: ArgumentsHost) {
        const exception = PrismaExceptionMapper.map(e) ?? e
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();
        const requestId = getRequestId()

        const statusCode = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR
        const message = exception instanceof HttpException ? exception.message : 'Internal Server Error'
        const details = extractDetailsFromException(exception)

        if (statusCode === HttpStatus.INTERNAL_SERVER_ERROR) {
            this.logger.error({ err: exception })
        }

        response.status(statusCode).json({
            statusCode,
            message,
            details,
            path: request.url,
            requestId,
            timestamp: new Date().toISOString(),
        })
    }
}
