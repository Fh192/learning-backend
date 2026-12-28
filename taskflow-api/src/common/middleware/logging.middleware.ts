import { Injectable, Logger, NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from 'express';
import { getLogLevel } from "../logger/get-log-level.util.js";

@Injectable()
export class LoggingMiddleware implements NestMiddleware<Request, Response> {
    private readonly logger = new Logger(LoggingMiddleware.name)

    use(req: Request, res: Response, next: NextFunction) {
        const start = performance.now()


        res.once('finish', () => {
            const logLevel = getLogLevel(res.statusCode, req.path)

            this.logger[logLevel]({
                method: req.method,
                path: req.path,
                statusCode: res.statusCode,
                durationMs: performance.now() - start
            })
        })

        next()
    }
}