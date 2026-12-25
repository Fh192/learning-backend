import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Request } from "express";
import { validateJwtPayload } from "../utils/validate-jwt-payload.util.js";
import { Reflector } from "@nestjs/core";
import { Public } from "../decorators/public.decorator.js";

@Injectable()
export class AuthGuard implements CanActivate {
    constructor(
        private readonly jwtService: JwtService,
        private reflector: Reflector
    ) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const isPublic = this.reflector.getAllAndOverride(
            Public,
            [context.getHandler(), context.getClass()]
        )

        if (isPublic) {
            return true
        }

        const req = context.switchToHttp().getRequest<Request>()
        const authHeader = req.headers.authorization

        if (!authHeader?.startsWith('Bearer ')) {
            throw new UnauthorizedException('Invalid token')
        }

        try {
            const token = authHeader.slice(7)
            const payload = await this.jwtService.verifyAsync(token, { algorithms: ['HS256'] })
            const { sub: userId } = await validateJwtPayload(payload)

            req.user = {
                id: userId
            }

            return true
        } catch {
            throw new UnauthorizedException('Invalid token')
        }
    }
}