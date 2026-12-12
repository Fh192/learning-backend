import { ConfigurableModuleBuilder } from "@nestjs/common";
import { MailOptions } from "./mail.interfaces.js";

export const {
    ConfigurableModuleClass,
    MODULE_OPTIONS_TOKEN
} = new ConfigurableModuleBuilder<MailOptions>().setClassMethodName('forRoot').build()