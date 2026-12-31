import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseIntPipe,
    Patch,
    Post,
    Query,
    UploadedFile,
    UseInterceptors,
    Res,
    NotFoundException
} from '@nestjs/common';
import {FileInterceptor} from '@nestjs/platform-express';
import {Response} from 'express';
import {EmployeesService} from './employees.service';
import {CreateEmployeeDto} from './dto/create-employee.dto';
import {UpdateEmployeeDto} from './dto/update-employee.dto';
import {StorageService} from '../storage/storage.service';
import {UseGuards} from '@nestjs/common';
import {JwtAuthGuard} from '../auth/jwt-auth.guard';
import {RolesGuard} from '../common/roles.guard';
import {Roles} from '../common/roles.decorator';
import {ApiBearerAuth, ApiBody, ApiConsumes, ApiTags} from '@nestjs/swagger';

@ApiBearerAuth()
@ApiTags('Employees')
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('employees')
export class EmployeesController {
    constructor(private service: EmployeesService, private storage: StorageService) {
    }

    @Get() findAll(@Query() q: any) {
        return this.service.findAll(q)
    }

    @Get(':id') async findOne(@Param('id', ParseIntPipe) id: number) {
        const e = await this.service.findOne(id);
        const imageUrl = e.imageKey ? await this.storage.getUrl(e.imageKey) : null;
        return {...e, imageUrl}
    }

    @Post() create(@Body() dto: CreateEmployeeDto) {
        return this.service.create(dto)
    }

    @Patch(':id') update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateEmployeeDto) {
        return this.service.update(id, dto)
    }

    @Roles('admin', 'manager') @Delete(':id') remove(@Param('id', ParseIntPipe) id: number) {
        return this.service.remove(id)
    }

    @Post(':id/image') @UseInterceptors(FileInterceptor('file')) @ApiConsumes('multipart/form-data') @ApiBody({
        schema: {
            type: 'object',
            properties: {
                file: {
                    type: 'string',
                    format: 'binary',
                },
            },
            required: ['file'],
        },
    }) async upload(@Param('id', ParseIntPipe) id: number, @UploadedFile() file: Express.Multer.File) {
        if (!file) throw new NotFoundException('File is required');
        const employee = await this.service.findOne(id);
        const key = await this.storage.upload(file);
        try {
            await this.service.setImageKey(id, key)
        } catch (e) {
            await this.storage.delete(key);
            throw e
        }
        if (employee.imageKey) await this.storage.delete(employee.imageKey).catch(() => undefined);
        return {imageKey: key, imageUrl: await this.storage.getUrl(key)}
    }

    @Roles('admin', 'manager') @Delete(':id/image') async deleteImage(@Param('id', ParseIntPipe) id: number) {
        const e = await this.service.findOne(id);
        if (e.imageKey) await this.storage.delete(e.imageKey);
        await this.service.setImageKey(id, null);
        return {success: true}
    }
}
