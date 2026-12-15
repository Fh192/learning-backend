import { Module } from '@nestjs/common';
import { MailService } from './mail.service.js';
import { ConfigurableModuleClass } from './mail.module-definition.js';

@Module({
  providers: [MailService],
  exports: [MailService]
})
export class MailModule extends ConfigurableModuleClass { }
