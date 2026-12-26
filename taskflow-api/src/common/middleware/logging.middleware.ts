import { Injectable, NestMiddleware } from "@nestjs/common";
import type { NextFunction, Request, Response } from 'express';
import { LoggerService } from "../logger/logger.service.js";
import { getLogLevel } from "../logger/get-log-level.util.js";

@Injectable()
export class LoggingMiddleware implements NestMiddleware<Request, Response> {
    constructor(private readonly logger: LoggerService) { }

    use(req: Request, res: Response, next: NextFunction) {
        const start = performance.now()


        res.once('finish', () => {
            const logLevel = getLogLevel(res.statusCode.toString())

            this.logger[logLevel]({
                method: req.method,
                path: req.url.split("?")[0],
                statusCode: res.statusCode,
                durationMs: performance.now() - start
            })
        })

        next()
    }
}