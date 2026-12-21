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
  findOne(@Param() { id }: IdParamDto) {
    return this.tasksService.findOne(id);
  }

  @Get()
  findAll(@Query() query: GetTasksDto) {
    return this.tasksService.findAll(query)
  }

  @Post()
  create(
    @CurrentUser() { id }: AuthenticatedUser,
    @Body() dto: CreateTaskDto
  ) {
    return this.tasksService.create(id, dto);
  }

  @Patch(':id')
  update(@Param() { id }: IdParamDto, @Body() dto: UpdateTaskDto) {
    return this.tasksService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param() { id }: IdParamDto) {
    return this.tasksService.delete(id);
  }

  @Post(':id/restore')
  @HttpCode(HttpStatus.NO_CONTENT)
  restore(@Param() { id }: IdParamDto) {
    return this.tasksService.restore(id);
  }

  @Get(':id/details')
  getDetails(@Param() { id }: IdParamDto) {
    return this.tasksService.getDetails(id);
  }
}
