import { Injectable } from '@nestjs/common';
import { HealthCheckService, PrismaHealthIndicator } from '@nestjs/terminus';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class HealthService {
    constructor(
        private readonly health: HealthCheckService,
        private readonly prismaHealth: PrismaHealthIndicator,
        private readonly prisma: PrismaService
    ) { }

    live() {
        return this.health.check([])
    }

    ready() {
        return this.health.check([
            () => this.prismaHealth.pingCheck(
                'database',
                this.prisma,
                { timeout: 1000 }
            )
        ])

    }
}
