import { IsUUID } from "class-validator"

export class WorkspaceParamsDto {
    @IsUUID('7')
    workspaceId: string
}

export class MembershipParamsDto {
    @IsUUID('7')
    workspaceId: string

    @IsUUID('7')
    userId: string
}