import { createParamDecorator, ExecutionContext } from "@nestjs/common";
import { Request } from "express";

export const CurrentUser = createParamDecorator(
    (_, content: ExecutionContext) => {
        const request = content.switchToHttp().getRequest<Request>()
        return request.user
    }
)