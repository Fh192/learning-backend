import { CallHandler, ExecutionContext, NestInterceptor } from "@nestjs/common";
import { finalize } from "rxjs/operators";
import type { Request, Response } from 'express';
import { getRequestId } from "../request-context.js";

export class LoggingInterceptor implements NestInterceptor {
    intercept(context: ExecutionContext, next: CallHandler<any>) {
        const start = performance.now()
        const ctx = context.switchToHttp()
        const req = ctx.getRequest<Request>()
        const res = ctx.getResponse<Response>()

        return next.handle().pipe(
            finalize(() => {
                console.log(`${req.method} ${req.url} - ${res.statusCode} (${(performance.now() - start).toFixed(2)}ms) [${getRequestId()}]`)
            })
        )
    }
}