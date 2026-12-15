import { IsEnum, IsUUID, ValidateIf } from "class-validator"
import { MembershipRole } from "../../../generated/prisma/enums.js"

export class CreateMembershipDto {
    @IsUUID('7')
    userId: string

    @ValidateIf((_, value) => value !== undefined)
    @IsEnum(MembershipRole)
    role?: MembershipRole
}
