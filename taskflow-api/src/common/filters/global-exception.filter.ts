import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';
import { getRequestId } from '../request-context.js';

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
    catch(exception: unknown, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();
        const requestId = getRequestId()

        const statusCode = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR
        const message = exception instanceof HttpException ? exception.message : 'Internal Server Error'
        const details = extractDetailsFromException(exception)

        if (statusCode === HttpStatus.INTERNAL_SERVER_ERROR) {
            console.error(`[${requestId}]`, exception)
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
