import { Injectable } from '@nestjs/common';
import { collectDefaultMetrics, Counter, Gauge, Histogram, Registry } from '@prometheus-io/client'

@Injectable()
export class MetricsService {
    private readonly registry = new Registry()

    readonly httpRequestsCounter = new Counter({
        name: 'http_requests_total',
        help: 'Total number of http requests',
        labelNames: ['method', 'route', 'status_code'] as const,
        registers: [this.registry]
    })

    readonly httpRequestDuration = new Histogram({
        name: 'http_request_duration_seconds',
        help: 'Http request duration in seconds',
        buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10,],
        labelNames: ['method', 'route', 'status_code'] as const,
        registers: [this.registry]
    })

    readonly httpRequestsGauge = new Gauge({
        name: 'http_requests_in_progress',
        help: 'Number of http requests currently being processed',
        registers: [this.registry]
    })

    constructor() {
        collectDefaultMetrics({
            register: this.registry
        })
    }

    async getMetrics() {
        const metrics = await this.registry.metrics()

        return {
            metrics,
            contentType: this.registry.contentType,
        }
    }
}
