import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { IdParamDto } from '../../common/dto/id-param.dto.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import type { AuthenticatedUser } from './interfaces/authenticated-user.interface.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {
  }

  @Get('me')
  findMe(@CurrentUser() { id }: AuthenticatedUser) {
    return this.usersService.findOne(id)
  }

  @Get(':id')
  findOne(@Param() { id }: IdParamDto) {
    return this.usersService.findOne(id)
  }

  @Patch(':id')
  update(@Param() { id }: IdParamDto, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto)
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param() { id }: IdParamDto) {
    return this.usersService.delete(id)
  }

  @Get(':id/workspaces')
  getWorkspaces(@Param() { id }: IdParamDto) {
    return this.usersService.getWorkspaces(id)
  }
}
