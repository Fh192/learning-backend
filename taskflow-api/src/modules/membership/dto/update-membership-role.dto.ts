import { IsEnum } from "class-validator";
import { MembershipRole } from "../../../generated/prisma/enums.js";

export class UpdateMembershipRoleDto {
    @IsEnum(MembershipRole)
    role: MembershipRole
}
