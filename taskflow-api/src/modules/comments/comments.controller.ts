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
import { CommentsService } from './comments.service.js';
import { CreateCommentDto } from './dto/create-comment.dto.js';
import { UpdateCommentDto } from './dto/update-comment.dto.js';
import { IdParamDto } from '../../common/dto/id-param.dto.js';
import { GetCommentsDto } from './dto/get-commetns.dto.js';
import { CurrentUser } from '../users/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../users/interfaces/authenticated-user.interface.js';

@Controller('comments')
export class CommentsController {
  constructor(private readonly commentsService: CommentsService) { }

  @Get(':id')
  findOne(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Param() { id }: IdParamDto
  ) {
    return this.commentsService.findOne(id, currentUser.id);
  }

  @Get()
  findAll(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Query() query: GetCommentsDto
  ) {
    return this.commentsService.findAll(query, currentUser.id)
  }

  @Post()
  create(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Body() dto: CreateCommentDto
  ) {
    return this.commentsService.create(currentUser.id, dto);
  }

  @Patch(':id')
  update(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Param() { id }: IdParamDto,
    @Body() dto: UpdateCommentDto
  ) {
    return this.commentsService.update(id, dto, currentUser.id);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(
    @CurrentUser() currentUser: AuthenticatedUser,
    @Param() { id }: IdParamDto
  ) {
    return this.commentsService.delete(id, currentUser.id);
  }
}
