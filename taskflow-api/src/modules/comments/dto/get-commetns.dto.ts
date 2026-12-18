import { IsOptional, IsUUID } from "class-validator";
import { CursorPaginationDto } from "../../../common/dto/pagination.dto.js";

export class GetCommentsDto extends CursorPaginationDto {
    @IsOptional()
    @IsUUID('7')
    taskId?: string
}