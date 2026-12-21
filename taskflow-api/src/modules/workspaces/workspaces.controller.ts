import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { WorkspacesService } from './workspaces.service.js';
import { CreateWorkspaceDto } from './dto/create-workspace.dto.js';
import { UpdateWorkspaceDto } from './dto/update-workspace.dto.js';
import { IdParamDto } from '../../common/dto/id-param.dto.js';
import { TransferOwnershipDto } from './dto/transfer-ownership.dto.js';
import { CurrentUser } from '../users/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../users/interfaces/authenticated-user.interface.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { MembershipRole } from '../../generated/prisma/enums.js';
import { WorkspaceParamsDto } from '../../common/dto/workspace-params.dto.js';

@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) { }

  @Roles([MembershipRole.MEMBER, MembershipRole.ADMIN, MembershipRole.OWNER])
  @Get(':workspaceId')
  findOne(@Param() { workspaceId }: WorkspaceParamsDto) {
    return this.workspacesService.findOne(workspaceId);
  }

  @Roles([MembershipRole.MEMBER, MembershipRole.ADMIN, MembershipRole.OWNER])
  @Post()
  create(
    @CurrentUser() { id }: AuthenticatedUser,
    @Body() dto: CreateWorkspaceDto
  ) {
    return this.workspacesService.create(id, dto);
  }

  @Roles([MembershipRole.ADMIN, MembershipRole.OWNER])
  @Patch(':workspaceId')
  update(@Param() { workspaceId }: WorkspaceParamsDto, @Body() dto: UpdateWorkspaceDto) {
    return this.workspacesService.update(workspaceId, dto);
  }

  @Roles([MembershipRole.OWNER])
  @Delete(':workspaceId')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param() { workspaceId }: WorkspaceParamsDto) {
    return this.workspacesService.delete(workspaceId);
  }

  @Roles([MembershipRole.OWNER])
  @Post(':workspaceId/transfer-ownership')
  @HttpCode(HttpStatus.NO_CONTENT)
  transferOwnership(
    @CurrentUser() { id }: AuthenticatedUser,
    @Param() { workspaceId }: WorkspaceParamsDto,
    @Body() dto: TransferOwnershipDto
  ) {
    return this.workspacesService.transferOwnership(workspaceId, id, dto)
  }

  @Roles([MembershipRole.MEMBER, MembershipRole.ADMIN, MembershipRole.OWNER])
  @Get(':workspaceId/projects')
  getProjects(@Param() { workspaceId }: WorkspaceParamsDto) {
    return this.workspacesService.getProjects(workspaceId)
  }
}
