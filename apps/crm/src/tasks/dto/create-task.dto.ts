import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, MinLength } from 'class-validator';

export class CreateTaskDto {
    @ApiProperty({ example: 'Implement employee dashboard' })
    @IsString()
    @MinLength(1)
    title: string;

    @ApiPropertyOptional({ example: 'Build the dashboard for the employees section' })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional({ example: 1, description: 'Assigned employee ID' })
    @IsOptional()
    @IsInt()
    employeeId?: number;
}
