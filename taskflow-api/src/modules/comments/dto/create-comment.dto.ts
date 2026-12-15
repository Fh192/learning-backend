import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateCommentDto {
  @IsUUID('7')
  taskId: string;

  @IsUUID('7')
  authorId: string;

  @IsString()
  @IsNotEmpty()
  content: string;
}
