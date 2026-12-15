import { IsUUID } from "class-validator";

export class IdParamDto {
    @IsUUID('7')
    id: string
}