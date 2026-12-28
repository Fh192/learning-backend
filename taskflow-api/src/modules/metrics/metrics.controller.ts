import { Controller, Get, Res } from '@nestjs/common';
import { MetricsService } from './metrics.service.js';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator.js';
import { type Response } from 'express';

@SkipThrottle()
@Public()
@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) { }

  @Get()
  async getMetrics(@Res({ passthrough: true }) res: Response) {
    const { metrics, contentType } = await this.metricsService.getMetrics()
    res.type(contentType)
    return metrics
  }
}
