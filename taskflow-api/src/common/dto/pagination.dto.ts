import { Type } from "class-transformer"
import { IsInt, IsOptional, IsUUID, Max, Min } from "class-validator"

export class OffsetPaginationDto {
    @IsOptional()
    @IsInt()
    @Min(1)
    @Type(() => Number)
    page?: number

    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(100)
    @Type(() => Number)
    limit?: number
}

export class CursorPaginationDto {
    @IsOptional()
    @IsUUID('7')
    cursor?: string

    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(100)
    @Type(() => Number)
    limit?: number
}