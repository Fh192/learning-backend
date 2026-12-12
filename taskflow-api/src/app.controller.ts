import { Body, Controller, Get, Post } from '@nestjs/common';
import { AppService } from './app.service.js';
import { IsBoolean } from 'class-validator';

class Dto {
  @IsBoolean()
  hello: boolean
}

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {
  }

  @Get()
  getHello() {
    return 'Hello world!'
  }

  @Post()
  dtoTest(@Body() dto: Dto) {
    return dto
  }

  @Get('error')
  getError() {
    JSON.parse('}')
  }
}
