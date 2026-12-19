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

@Controller('workspaces')
export class WorkspacesController {
  constructor(private readonly workspacesService: WorkspacesService) { }

  @Get(':id')
  findOne(@Param() { id }: IdParamDto) {
    return this.workspacesService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateWorkspaceDto) {
    return this.workspacesService.create(dto);
  }

  @Patch(':id')
  update(@Param() { id }: IdParamDto, @Body() dto: UpdateWorkspaceDto) {
    return this.workspacesService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param() { id }: IdParamDto) {
    return this.workspacesService.delete(id);
  }

  @Post(':id/transfer-ownership')
  @HttpCode(HttpStatus.NO_CONTENT)
  transferOwnership(
    @Param() { id }: IdParamDto,
    @Body() dto: TransferOwnershipDto
  ) {
    return this.workspacesService.transferOwnership(id, dto)
  }

  @Get(':id/projects')
  getProjects(@Param() { id }: IdParamDto) {
    return this.workspacesService.getProjects(id)
  }
}
