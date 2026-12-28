import { Injectable, NestMiddleware } from "@nestjs/common";
import { NextFunction, Request, Response } from "express";
import { MetricsService } from "../../modules/metrics/metrics.service.js";

@Injectable()
export class MetricsMiddleware implements NestMiddleware<Request, Response> {
    constructor(private readonly metrics: MetricsService) { }

    use(req: Request, res: Response, next: NextFunction) {
        const stopTimer = this.metrics.httpRequestDuration.startTimer()
        this.metrics.httpRequestsGauge.inc()

        const handler = () => {
            res.removeListener('close', handler)
            res.removeListener('finish', handler)

            const labels = {
                method: req.method,
                route: req.route?.path ?? 'unknown',
                status_code: res.writableFinished ? res.statusCode : 499,
            }

            stopTimer(labels)
            this.metrics.httpRequestsGauge.dec()
            this.metrics.httpRequestsCounter.labels(labels).inc()
        }

        res.once('close', handler)
        res.once('finish', handler)

        next()
    }
}