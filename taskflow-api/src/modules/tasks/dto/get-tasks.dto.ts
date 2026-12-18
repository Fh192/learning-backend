import { IsBoolean, IsDateString, IsEnum, IsInt, IsOptional, IsString, IsUUID, Matches, Max, Min } from "class-validator";
import { TaskPriority, TaskStatus } from "../../../generated/prisma/enums.js";
import { SortOrder } from "../../../generated/prisma/internal/prismaNamespace.js";
import { OffsetPaginationDto } from "../../../common/dto/pagination.dto.js";
import { Transform, Type } from "class-transformer";

export enum GetTasksSortBy {
    CREATED_AT = 'createdAt',
    UPDATED_AT = 'updatedAt',
    DUE_DATE = 'dueDate',
    PRIORITY = 'priority'
}

export class GetTasksDto extends OffsetPaginationDto {
    @IsOptional()
    @IsUUID('7')
    projectId?: string;

    @IsOptional()
    @IsUUID('7')
    assigneeId?: string | null;

    @IsOptional()
    @IsUUID('7')
    creatorId?: string;

    @IsOptional()
    @IsEnum(TaskStatus)
    status?: TaskStatus;

    @IsOptional()
    @IsEnum(TaskPriority)
    priority?: TaskPriority;

    @IsOptional()
    @IsString()
    search?: string;

    @IsOptional()
    @IsDateString({ strict: true })
    @Matches(/^\d{4}-\d{2}-\d{2}$/)
    dueDateFrom?: string;

    @IsOptional()
    @IsDateString({ strict: true })
    @Matches(/^\d{4}-\d{2}-\d{2}$/)
    dueDateTo?: string;

    @IsOptional()
    @IsBoolean()
    @Transform(({ value }) => {
        if (value === 'true') return true
        if (value === 'false') return false
        return value
    })
    deleted?: boolean

    @IsOptional()
    @IsEnum(GetTasksSortBy)
    sortBy?: GetTasksSortBy

    @IsOptional()
    @IsEnum(SortOrder)
    sortOrder?: SortOrder
}