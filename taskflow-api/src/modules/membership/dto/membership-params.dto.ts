import { IsUUID } from "class-validator"
import { WorkspaceParamsDto } from "../../../common/dto/workspace-params.dto.js"

export class MembershipParamsDto extends WorkspaceParamsDto {
    @IsUUID('7')
    userId: string
}