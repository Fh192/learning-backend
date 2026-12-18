import { IsOptional, IsString, IsUUID, Length } from 'class-validator';

export class CreateProjectDto {
  @IsUUID('7')
  workspaceId: string;

  @IsString()
  @Length(1, 50)
  name: string;

  @IsOptional()
  @IsString()
  description?: string | null;
}
