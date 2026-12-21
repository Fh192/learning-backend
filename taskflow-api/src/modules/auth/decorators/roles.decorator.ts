import { Reflector } from "@nestjs/core";
import { MembershipRole } from "../../../generated/prisma/enums.js";

export const Roles = Reflector.createDecorator<MembershipRole[]>()
