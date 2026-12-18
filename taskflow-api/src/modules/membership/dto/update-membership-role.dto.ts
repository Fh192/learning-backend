import { IsEnum, IsNotIn } from "class-validator";
import { MembershipRole } from "../../../generated/prisma/enums.js";

export class UpdateMembershipRoleDto {
    @IsEnum(MembershipRole)
    @IsNotIn([MembershipRole.OWNER])
    role: Exclude<MembershipRole, 'OWNER'>
}
