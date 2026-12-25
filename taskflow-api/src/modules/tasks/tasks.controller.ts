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
  Query,
} from '@nestjs/common';
import { TasksService } from './tasks.service.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { IdParamDto } from '../../common/dto/id-param.dto.js';
import { GetTasksDto } from './dto/get-tasks.dto.js';
import { CurrentUser } from '../users/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../users/interfaces/authenticated-user.interface.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) { }

  @Get(':id')
  findOne(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Param() { id }: IdParamDto
  ) {
    return this.tasksService.findOne(id, currentUser.id);
  }

  @Get()
  findAll(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Query() query: GetTasksDto
  ) {
    return this.tasksService.findAll(query, currentUser.id)
  }

  @Post()
  create(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body() dto: CreateTaskDto
  ) {
    return this.tasksService.create(dto, currentUser.id);
  }

  @Patch(':id')
  update(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Param() { id }: IdParamDto,
    @Body() dto: UpdateTaskDto
  ) {
    return this.tasksService.update(id, dto, currentUser.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Param() { id }: IdParamDto
  ) {
    return this.tasksService.delete(id, currentUser.id);
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.NO_CONTENT)
  restore(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Param() { id }: IdParamDto
  ) {
    return this.tasksService.restore(id, currentUser.id);
  }

  @Get(':id/details')
  getDetails(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Param() { id }: IdParamDto
  ) {
    return this.tasksService.getDetails(id, currentUser.id);
  }
}
