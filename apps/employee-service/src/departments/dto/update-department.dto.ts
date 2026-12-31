import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class UpdateDepartmentDto {
    @ApiPropertyOptional({
        example: 'Marketing',
        description: 'Updated department name',
    })
    @IsOptional()
    @IsString()
    @IsNotEmpty()
    name?: string;
}