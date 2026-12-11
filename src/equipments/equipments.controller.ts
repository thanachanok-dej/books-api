import {
  BadRequestException, Body, Controller, Delete, Get, HttpCode,
  Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { CreateEquipmentDto } from './dto/create-equipments.dto.js';
import { UpdateEquipmentDto } from './dto/update-equipments.dto.js';
import { EQUIPMENT_STATUSES, EQUIPMENT_TYPES } from './equipments.data.js';
import { EquipmentsService } from './equipments.service.js';

const TYPES: readonly string[] = EQUIPMENT_TYPES;
const STATUSES: readonly string[] = EQUIPMENT_STATUSES;

@Controller({ path: 'equipments', version: '1' })
export class EquipmentsController {
  constructor(private readonly equipmentsService: EquipmentsService) {}

  @Get()
  findAll(
    @Query('type') type?: string,
    @Query('status') status?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    if (type !== undefined && !TYPES.includes(type)) {
      throw new BadRequestException(`type ต้องเป็นหนึ่งใน ${TYPES.join(', ')}`);
    }
    if (status !== undefined && !STATUSES.includes(status)) {
      throw new BadRequestException(`status ต้องเป็นหนึ่งใน ${STATUSES.join(', ')}`);
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);
    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      throw new BadRequestException('page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป');
    }
    if (!Number.isInteger(limitNumber) || limitNumber < 1 || limitNumber > 50) {
      throw new BadRequestException('limit ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 50');
    }

    return this.equipmentsService.findAll({ type, status }, pageNumber, limitNumber);
  }

  @Get('search')
  search(@Query('q') q?: string) {
    if (!q || q.trim() === '') {
      throw new BadRequestException('ต้องระบุคำค้น q ใน Query String');
    }
    return { data: this.equipmentsService.search(q.trim()) };
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.equipmentsService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateEquipmentDto) {
    const errors = this.validate(dto, true);
    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
    return this.equipmentsService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateEquipmentDto) {
    const errors = this.validate(dto, false);
    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
    return this.equipmentsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.equipmentsService.remove(id);
  }

  // ตรวจข้อมูลที่ส่งมา คืนรายการข้อความผิดพลาด (ว่าง = ถูกต้อง)
  // isCreate = true  : ต้องส่งครบทุกเขตข้อมูล (POST)
  // isCreate = false : ตรวจเฉพาะเขตข้อมูลที่ส่งมา (PATCH)
  private validate(
    dto: CreateEquipmentDto | UpdateEquipmentDto,
    isCreate: boolean,
  ): string[] {
    const errors: string[] = [];

    if (isCreate || dto.name !== undefined) {
      if (typeof dto.name !== 'string' || dto.name.trim() === '') {
        errors.push('name ต้องเป็นข้อความและห้ามว่าง');
      }
    }
    if (isCreate || dto.type !== undefined) {
      if (typeof dto.type !== 'string' || !TYPES.includes(dto.type)) {
        errors.push(`type ต้องเป็นหนึ่งใน ${TYPES.join(', ')}`);
      }
    }
    if (isCreate || dto.status !== undefined) {
      if (typeof dto.status !== 'string' || !STATUSES.includes(dto.status)) {
        errors.push(`status ต้องเป็นหนึ่งใน ${STATUSES.join(', ')}`);
      }
    }
    if (isCreate || dto.pricePerDay !== undefined) {
      if (
        typeof dto.pricePerDay !== 'number' ||
        !Number.isInteger(dto.pricePerDay) ||
        dto.pricePerDay < 0 ||
        dto.pricePerDay > 5000
      ) {
        errors.push('pricePerDay ต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 5000');
      }
    }
    if (isCreate || dto.year !== undefined) {
      if (
        typeof dto.year !== 'number' ||
        !Number.isInteger(dto.year) ||
        dto.year < 2550 ||
        dto.year > 2569
      ) {
        errors.push('year ต้องเป็นจำนวนเต็มระหว่าง 2550 ถึง 2569');
      }
    }

    if (
      !isCreate &&
      dto.name === undefined &&
      dto.type === undefined &&
      dto.status === undefined &&
      dto.pricePerDay === undefined &&
      dto.year === undefined
    ) {
      errors.push('ต้องส่งอย่างน้อยหนึ่งเขตข้อมูลที่ต้องการแก้');
    }

    return errors;
  }
}