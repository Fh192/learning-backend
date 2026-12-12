import { Inject, Injectable } from '@nestjs/common';
import { type MailOptions } from './mail.interfaces.js';
import { MODULE_OPTIONS_TOKEN } from './mail.module-definition.js';

@Injectable()
export class MailService {
    constructor(
        @Inject(MODULE_OPTIONS_TOKEN)
        private readonly options: MailOptions
    ) { }

    sendMail() {
        console.log('sendMail', this.options)
    }
}
