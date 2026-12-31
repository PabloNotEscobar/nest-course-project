
import {
 Injectable,
 NotFoundException,
 Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DeepPartial, Repository } from 'typeorm';
import { LoggingService } from '../logging/logging.service';
import { Employee } from './employee.entity';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class EmployeesService {
 private readonly logger = new Logger(EmployeesService.name);

 constructor(
     @InjectRepository(Employee)
     private readonly repo: Repository<Employee>,

     private readonly redis: RedisService,

     private readonly logging: LoggingService,
 ) {}

 private listKey(query: any): string {
  return `employees:list:${JSON.stringify(query)}`;
 }

 // РџРѕР»СѓС‡РµРЅРёРµ СЃРїРёСЃРєР° СЃРѕС‚СЂСѓРґРЅРёРєРѕРІ СЃ Redis Cache
 async findAll(query: any = {}) {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(
      100,
      Math.max(1, Number(query.limit) || 10),
  );

  const cacheKey = this.listKey({
   page,
   limit,
   search: query.search || '',
   departmentId: query.departmentId || '',
  });

  const cached = await this.redis.safeGet(cacheKey);

  if (cached) {
   try {
    return JSON.parse(cached);
   } catch {
    await this.redis.safeDel(cacheKey);
   }
  }

  const qb = this.repo
      .createQueryBuilder('e')
      .leftJoinAndSelect('e.department', 'department');

  if (query.search) {
   qb.andWhere(
       '(e.firstName ILIKE :search OR e.lastName ILIKE :search OR e.email ILIKE :search)',
       { search: `%${query.search}%` },
   );
  }

  if (query.departmentId) {
   qb.andWhere(
       'e.departmentId = :departmentId',
       { departmentId: Number(query.departmentId) },
   );
  }

  const [items, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

  const result = {
   items,
   total,
   page,
   limit,
  };

  await this.redis.safeSet(
      cacheKey,
      JSON.stringify(result),
      60,
  );

  return result;
 }

 // РџРѕР»СѓС‡РµРЅРёРµ РѕРґРЅРѕРіРѕ СЃРѕС‚СЂСѓРґРЅРёРєР° СЃ Redis Cache
 async findOne(id: number): Promise<Employee> {
  const cacheKey = `employee:${id}`;

  const cached = await this.redis.safeGet(cacheKey);

  if (cached) {
   try {
    return JSON.parse(cached);
   } catch {
    await this.redis.safeDel(cacheKey);
   }
  }

  const employee = await this.repo.findOne({
   where: { id },
   relations: {
    department: true,
   },
  });

  if (!employee) {
   throw new NotFoundException('Employee not found');
  }

  await this.redis.safeSet(
      cacheKey,
      JSON.stringify(employee),
      60,
  );

  return employee;
 }

 // РРЅРІР°Р»РёРґР°С†РёСЏ РєСЌС€Р°
 private async invalidate(id?: number): Promise<void> {
  if (id) {
   await this.redis.safeDel(`employee:${id}`);
  }

  await this.redis
      .delByPattern('employees:list:*')
      .catch((error) => {
       this.logger.warn(
           `Cache invalidation failed: ${error.message}`,
       );
      });
 }

 // РЎРѕР·РґР°РЅРёРµ СЃРѕС‚СЂСѓРґРЅРёРєР°
 // РЎРѕР·РґР°РЅРёРµ СЃРѕС‚СЂСѓРґРЅРёРєР°
 async create(data: DeepPartial<Employee>): Promise<Employee> {
  const employee = this.repo.create(data);
  const saved = await this.repo.save(employee);

  // Р—Р°РїРёСЃС‹РІР°РµРј СЃРѕР±С‹С‚РёРµ СЃРѕР·РґР°РЅРёСЏ СЃРѕС‚СЂСѓРґРЅРёРєР° РІ Elasticsearch
  void this.logging.log('info', 'employee.created', {
   employeeId: saved.id,
  });

  await this.invalidate();

  return saved;
 }

 // РћР±РЅРѕРІР»РµРЅРёРµ СЃРѕС‚СЂСѓРґРЅРёРєР°
 async update(
     id: number,
     data: DeepPartial<Employee>,
 ): Promise<Employee> {
  const employee = await this.findOne(id);

  this.repo.merge(employee, data);

  const saved = await this.repo.save(employee);

  await this.invalidate(id);

  return saved;
 }

 // РЈРґР°Р»РµРЅРёРµ СЃРѕС‚СЂСѓРґРЅРёРєР°
 async remove(id: number) {
  const employee = await this.findOne(id);

  await this.repo.remove(employee);

  await this.invalidate(id);

  return { success: true };
 }

 // РЎРѕС…СЂР°РЅРµРЅРёРµ РёР»Рё СѓРґР°Р»РµРЅРёРµ РёР·РѕР±СЂР°Р¶РµРЅРёСЏ СЃРѕС‚СЂСѓРґРЅРёРєР°
 async setImageKey(
     id: number,
     key: string | null,
 ): Promise<Employee> {
  const employee = await this.findOne(id);

  employee.imageKey = key;

  const saved = await this.repo.save(employee);

  await this.invalidate(id);

  return saved;
 }
}

