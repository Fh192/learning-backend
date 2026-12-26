import pino from "pino";

export interface LoggerOptions extends Omit<pino.LoggerOptions, 'mixin' | 'redact'> { }