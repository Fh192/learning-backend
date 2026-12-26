import { ConfigurableModuleBuilder } from "@nestjs/common";
import { LoggerOptions } from "./logger.interface.js";

export const {
    ConfigurableModuleClass,
    MODULE_OPTIONS_TOKEN
} = new ConfigurableModuleBuilder<LoggerOptions>()
    .setClassMethodName('forRoot')
    .setFactoryMethodName('forRootAsync')
    .build()