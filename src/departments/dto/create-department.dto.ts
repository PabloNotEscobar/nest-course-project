import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class CreateDepartmentDto {
    @ApiProperty({
        example: 'Development',
        description: 'Department name',
    })
    @IsString()
    @IsNotEmpty()
    name: string;
}