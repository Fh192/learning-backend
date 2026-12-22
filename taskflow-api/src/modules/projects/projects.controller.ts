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
import { ProjectsService } from './projects.service.js';
import { CreateProjectDto } from './dto/create-project.dto.js';
import { UpdateProjectDto } from './dto/update-project.dto.js';
import { IdParamDto } from '../../common/dto/id-param.dto.js';
import { CurrentUser } from '../users/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../users/interfaces/authenticated-user.interface.js';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) { }

  @Get(':id')
  findOne(
    @CurrentUser() { id: currentUserId }: AuthenticatedUser,
    @Param() { id }: IdParamDto) {
    return this.projectsService.findOne(id, currentUserId);
  }

  @Post()
  create(
    @CurrentUser() { id: currentUserId }: AuthenticatedUser,
    @Body() dto: CreateProjectDto) {
    return this.projectsService.create(currentUserId, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() { id: currentUserId }: AuthenticatedUser,
    @Param() { id }: IdParamDto, @Body() dto: UpdateProjectDto) {
    return this.projectsService.update(id, currentUserId, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentUser() { id: currentUserId }: AuthenticatedUser,
    @Param() { id }: IdParamDto) {
    return this.projectsService.delete(id, currentUserId);
  }
}
