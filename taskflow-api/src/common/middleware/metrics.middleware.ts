import { Injectable, NestMiddleware } from "@nestjs/common";
import { Request, Response } from "express";
import { MetricsService } from "../../modules/metrics/metrics.service.js";

@Injectable()
export class MetricsMiddleware implements NestMiddleware<Request, Response> {
    constructor(private readonly metrics: MetricsService) { }

    use(req: Request, res: Response, next: (error?: any) => void) {
        const stopTimer = this.metrics.httpRequestDuration.startTimer()
        this.metrics.httpRequestsGauge.inc()

        const handler = () => {
            res.removeListener('close', handler)
            res.removeListener('finish', handler)

            const method = req.method
            const statusCode = res.statusCode
            const route = req.route?.path ?? 'unknown'

            stopTimer({ method, route, status_code: statusCode })
            this.metrics.httpRequestsGauge.dec()
            this.metrics.httpRequestsCounter.labels({ method, route, status_code: statusCode }).inc()
        }

        res.once('close', handler)
        res.once('finish', handler)

        next()
    }
}