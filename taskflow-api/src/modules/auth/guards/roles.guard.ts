import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Request } from "express";
import { Reflector } from "@nestjs/core";
import { Roles } from "../decorators/roles.decorator.js";
import z from "zod";
import { WorkspaceAccessService } from "../../workspace-access/workspace-access.service.js";



@Injectable()
export class RolesGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
        private readonly workspaceAccessService: WorkspaceAccessService
    ) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const roles = this.reflector.getAllAndOverride(
            Roles,
            [context.getHandler(), context.getClass()]
        )

        if (!roles?.length) {
            return true
        }

        const req = context.switchToHttp().getRequest<Request>()
        const { data: userId } = z.uuid().safeParse(req.user?.id)
        const { data: workspaceId } = z.uuid().safeParse(req.params.workspaceId)


        if (!userId || !workspaceId) {
            return false
        }

        await this.workspaceAccessService.assertAccess(
            workspaceId,
            userId,
            roles
        )

        return true
    }
}