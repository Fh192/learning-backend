import { Injectable, NestMiddleware } from "@nestjs/common";
import type { Request, Response, NextFunction } from 'express';
import { requestContext } from "../request-context.js";

const HEADER = 'x-request-id' as const

const parseHeader = (requestId: unknown): string => {
    if (typeof requestId === 'string' && requestId.length <= 36) {
        return requestId
    }

    return crypto.randomUUID()
}

@Injectable()
export class RequestIdMiddleware implements NestMiddleware<Request, Response> {
    use(req: Request, res: Response, next: NextFunction) {
        const requestId = parseHeader(req.headers[HEADER])
        res.setHeader(HEADER, requestId)
        requestContext.run({ requestId }, () => next())
    }
}