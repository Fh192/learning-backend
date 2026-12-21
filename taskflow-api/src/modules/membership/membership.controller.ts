import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import { MembershipService } from './membership.service.js';
import { UpdateMembershipRoleDto } from './dto/update-membership-role.dto.js';
import { MembershipParamsDto } from './dto/membership-params.dto.js';
import { CreateMembershipDto } from './dto/create-membership.dto.js';
import { MembershipRole } from '../../generated/prisma/enums.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { WorkspaceParamsDto } from '../../common/dto/workspace-params.dto.js';
import { CurrentUser } from '../users/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../users/interfaces/authenticated-user.interface.js';

@Controller()
export class MembershipController {
  constructor(private readonly membershipService: MembershipService) { }

  @Roles([MembershipRole.MEMBER, MembershipRole.ADMIN, MembershipRole.OWNER])
  @Get('workspaces/:workspaceId/members')
  findAll(@Param() { workspaceId }: WorkspaceParamsDto) {
    return this.membershipService.findAll(workspaceId)
  }

  @Roles([MembershipRole.ADMIN, MembershipRole.OWNER])
  @Post('workspaces/:workspaceId/members')
  create(
    @CurrentUser() { id }: AuthenticatedUser,
    @Param() { workspaceId }: WorkspaceParamsDto,
    @Body() createMembershipRoleDto: CreateMembershipDto
  ) {
    return this.membershipService.create(workspaceId, id, createMembershipRoleDto)
  }

  @Roles([MembershipRole.MEMBER, MembershipRole.ADMIN, MembershipRole.OWNER])
  @Get('workspaces/:workspaceId/members/:userId')
  findOne(@Param() { workspaceId, userId }: MembershipParamsDto) {
    return this.membershipService.findOne(workspaceId, userId)
  }

  @Roles([MembershipRole.OWNER])
  @Patch('workspaces/:workspaceId/members/:userId')
  updateRole(
    @Param() { workspaceId, userId }: MembershipParamsDto,
    @Body() updateMembershipRoleDto: UpdateMembershipRoleDto
  ) {
    return this.membershipService.updateRole(workspaceId, userId, updateMembershipRoleDto)
  }

  @Roles([MembershipRole.ADMIN, MembershipRole.OWNER])
  @Delete('workspaces/:workspaceId/members/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentUser() { id }: AuthenticatedUser,
    @Param() { workspaceId, userId }: MembershipParamsDto
  ) {
    return this.membershipService.delete(workspaceId, id, userId)
  }
}
