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
  findOne(@Param() { id }: IdParamDto) {
    return this.commentsService.findOne(id);
  }

  @Get()
  findAll(@Query() query: GetCommentsDto) {
    return this.commentsService.findAll(query)
  }

  @Post()
  create(
    @CurrentUser() { id }: AuthenticatedUser,
    @Body() dto: CreateCommentDto
  ) {
    return this.commentsService.create(id, dto);
  }

  @Patch(':id')
  update(@Param() { id }: IdParamDto, @Body() dto: UpdateCommentDto) {
    return this.commentsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param() { id }: IdParamDto) {
    return this.commentsService.delete(id);
  }
}
