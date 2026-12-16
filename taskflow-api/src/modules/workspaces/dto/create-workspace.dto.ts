import { IsString, IsUUID, Length } from 'class-validator';

export class CreateWorkspaceDto {
  @IsString()
  @Length(1, 50)
  name: string;

  @IsUUID('7')
  ownerId: string
}
