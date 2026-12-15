import { IsInt, IsNotEmpty, IsOptional, IsString, Max, Min } from "class-validator"

export class OffsetPaginationDto {
    @IsOptional()
    @IsInt()
    @Min(1)
    page?: number

    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(100)
    limit?: number
}

export class CursorPaginationDto {
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    cursor?: string

    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(100)
    limit?: number
}