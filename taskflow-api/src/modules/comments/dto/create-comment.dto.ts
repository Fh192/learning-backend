import { IsNotEmpty, IsString, IsUUID } from 'class-validator';

export class CreateCommentDto {
  @IsUUID('7')
  taskId: string;

  @IsString()
  @IsNotEmpty()
  content: string;
}
