import { IsUUID } from "class-validator";

export class WorkspaceParamsDto {
    @IsUUID('7')
    workspaceId: string
}