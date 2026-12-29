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
    return this.usersService.findOne(id, true)
  }

  @Patch('me')
  update(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.update(currentUser.id, dto)
  }

  @Delete('me')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.usersService.delete(currentUser.id)
  }

  @Get('me/workspaces')
  getWorkspaces(@CurrentUser() currentUser: AuthenticatedUser) {
    return this.usersService.getWorkspaces(currentUser.id)
  }

  @Get(':id')
  findOne(@Param() { id }: IdParamDto) {
    return this.usersService.findOne(id)
  }
}
