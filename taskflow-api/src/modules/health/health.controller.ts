import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { HealthService } from './health.service.js';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator.js';
import { HealthCheck } from '@nestjs/terminus';

@Controller('health')
@SkipThrottle()
@Public()
export class HealthController {
  constructor(private readonly healthService: HealthService) { }

  @Get('live')
  @HealthCheck()
  live() {
    return this.healthService.live()
  }

  @Get('ready')
  @HealthCheck()
  ready() {
    return this.healthService.ready()
  }
}
