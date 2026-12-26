import { Global, Module } from '@nestjs/common';
import { LoggerService } from './logger.service.js';
import { ConfigurableModuleClass } from './logger.module-definition.js';

@Global()
@Module({
  providers: [LoggerService],
  exports: [LoggerService]
})
export class LoggerModule extends ConfigurableModuleClass { }
