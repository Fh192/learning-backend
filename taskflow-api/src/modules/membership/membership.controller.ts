import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, Post } from '@nestjs/common';
import { MembershipService } from './membership.service.js';
import { UpdateMembershipRoleDto } from './dto/update-membership-role.dto.js';
import { WorkspaceParamsDto, MembershipParamsDto } from './dto/membership-params.dto.js';
import { CreateMembershipDto } from './dto/create-membership.dto.js';

@Controller()
export class MembershipController {
  constructor(private readonly membershipService: MembershipService) { }

  @Get('workspaces/:workspaceId/members')
  findAll(@Param() { workspaceId }: WorkspaceParamsDto) {
    return this.membershipService.findAll(workspaceId)
  }

  @Post('workspaces/:workspaceId/members')
  create(
    @Param() { workspaceId }: WorkspaceParamsDto,
    @Body() createMembershipRoleDto: CreateMembershipDto
  ) {
    return this.membershipService.create(workspaceId, createMembershipRoleDto)
  }

  @Get('workspaces/:workspaceId/members/:userId')
  findOne(@Param() { workspaceId, userId }: MembershipParamsDto) {
    return this.membershipService.findOne(workspaceId, userId)
  }

  @Patch('workspaces/:workspaceId/members/:userId')
  updateRole(
    @Param() { workspaceId, userId }: MembershipParamsDto,
    @Body() updateMembershipRoleDto: UpdateMembershipRoleDto
  ) {
    return this.membershipService.updateRole(workspaceId, userId, updateMembershipRoleDto)
  }

  @Delete('workspaces/:workspaceId/members/:userId')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param() { workspaceId, userId }: MembershipParamsDto) {
    return this.membershipService.delete(workspaceId, userId)
  }
}
