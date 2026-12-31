import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, MinLength } from 'class-validator';

export class UpdateTaskDto {
    @ApiPropertyOptional({ example: 'Update employee dashboard' })
    @IsOptional()
    @IsString()
    @MinLength(1)
    title?: string;

    @ApiPropertyOptional({ example: 'Add filters and pagination' })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional({ example: 'in_progress', description: 'Task status' })
    @IsOptional()
    @IsString()
    status?: string;

    @ApiPropertyOptional({ example: 1, description: 'Assigned employee ID' })
    @IsOptional()
    @IsInt()
    employeeId?: number;
}
