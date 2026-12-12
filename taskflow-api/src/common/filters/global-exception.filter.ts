import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import type { Request, Response } from 'express';
import { getRequestId } from '../request-context.js';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
    catch(exception: unknown, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const response = ctx.getResponse<Response>();
        const request = ctx.getRequest<Request>();

        const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR
        const message = exception instanceof HttpException ? exception.message : 'Internal Server Error'

        if (status === HttpStatus.INTERNAL_SERVER_ERROR) {
            console.error(exception)
        }

        response.status(status).json({
            statusCode: status,
            message: message,
            path: request.url,
            requestId: getRequestId(),
            timestamp: new Date().toISOString(),
        })
    }
}
