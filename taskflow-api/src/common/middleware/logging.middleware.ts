import { Injectable, NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from 'express';
import { getRequestId } from "../request-context.js";


@Injectable()
export class LoggingMiddleware implements NestMiddleware<Request, Response> {
    use(req: Request, res: Response, next: NextFunction) {
        const start = performance.now()

        res.once('finish', () => {
            console.log(`${req.method} ${req.url} - ${res.statusCode} (${(performance.now() - start).toFixed(2)}ms) [${getRequestId()}]`)
        })

        next()
    }
}