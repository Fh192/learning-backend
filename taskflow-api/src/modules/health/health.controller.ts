import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { HealthService } from './health.service.js';
import { SkipThrottle } from '@nestjs/throttler';
import { Public } from '../auth/decorators/public.decorator.js';

@Controller('health')
@SkipThrottle()
@Public()
export class HealthController {
  constructor(private readonly healthService: HealthService) { }

  @Get('live')
  @HttpCode(HttpStatus.OK)
  live() {
    return this.healthService.live()
  }

  @Get('ready')
  @HttpCode(HttpStatus.OK)
  ready() {
    return this.healthService.ready()
  }
}
