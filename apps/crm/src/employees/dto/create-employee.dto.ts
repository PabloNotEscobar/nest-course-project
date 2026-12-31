
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsEmail,
    IsInt,
    IsNumber,
    IsOptional,
    IsString,
    Min,
} from 'class-validator';

export class CreateEmployeeDto {
    @ApiProperty({ example: 'Ivan', description: 'Employee first name' })
    @IsString()
    firstName: string;

    @ApiProperty({ example: 'Petrov', description: 'Employee last name' })
    @IsString()
    lastName: string;

    @ApiProperty({ example: 'ivan.petrov@example.com' })
    @IsEmail()
    email: string;

    @ApiPropertyOptional({ example: 'Backend Developer' })
    @IsOptional()
    @IsString()
    position?: string;

    @ApiPropertyOptional({ example: 85000 })
    @IsOptional()
    @IsNumber()
    @Min(0)
    salary?: number;

    @ApiPropertyOptional({ example: 2, description: 'Department ID' })
    @IsOptional()
    @IsInt()
    departmentId?: number;
}
