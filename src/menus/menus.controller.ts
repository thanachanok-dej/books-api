import {
  BadRequestException, Body, Controller, Delete, Get, HttpCode,
  Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { CreateMenuDto } from './dto/create-menu.dto.js';
import { UpdateMenuDto } from './dto/update-menu.dto.js';
import { MENU_CATEGORIES } from './menus.data.js';
import { MenusService } from './menus.service.js';

const CATEGORIES: readonly string[] = MENU_CATEGORIES;

@Controller({ path: 'menus', version: '1' })
export class MenusController {
  constructor(private readonly menusService: MenusService) {}

  @Get()
  findAll(
    @Query('shop') shop?: string,
    @Query('maxPrice') maxPrice?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    let maxPriceNumber: number | undefined;
    if (maxPrice !== undefined) {
      if (!/^\d+$/.test(maxPrice)) {
        throw new BadRequestException('maxPrice ต้องเป็นจำนวนเต็มตั้งแต่ 0 ขึ้นไป');
      }
      maxPriceNumber = Number(maxPrice);
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);
    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      throw new BadRequestException('page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป');
    }
    if (!Number.isInteger(limitNumber) || limitNumber < 1 || limitNumber > 50) {
      throw new BadRequestException('limit ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 50');
    }

    return this.menusService.findAll(
      { shop, maxPrice: maxPriceNumber },
      pageNumber,
      limitNumber,
    );
  }

  @Get('search')
  search(@Query('q') q?: string) {
    if (!q || q.trim() === '') {
      throw new BadRequestException('ต้องระบุคำค้น q ใน Query String');
    }
    return { data: this.menusService.search(q.trim()) };
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.menusService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateMenuDto) {
    const errors = this.validate(dto, true);
    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
    return this.menusService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateMenuDto) {
    const errors = this.validate(dto, false);
    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
    return this.menusService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.menusService.remove(id);
  }

  private validate(dto: CreateMenuDto | UpdateMenuDto, isCreate: boolean): string[] {
    const errors: string[] = [];

    if (isCreate || dto.name !== undefined) {
      if (typeof dto.name !== 'string' || dto.name.trim() === '') {
        errors.push('name ต้องเป็นข้อความและห้ามว่าง');
      }
    }
    if (isCreate || dto.shop !== undefined) {
      if (typeof dto.shop !== 'string' || dto.shop.trim() === '') {
        errors.push('shop ต้องเป็นข้อความและห้ามว่าง');
      }
    }
    if (isCreate || dto.category !== undefined) {
      if (typeof dto.category !== 'string' || !CATEGORIES.includes(dto.category)) {
        errors.push(`category ต้องเป็นหนึ่งใน ${CATEGORIES.join(', ')}`);
      }
    }
    if (isCreate || dto.price !== undefined) {
      if (
        typeof dto.price !== 'number' ||
        !Number.isInteger(dto.price) ||
        dto.price < 10 ||
        dto.price > 500
      ) {
        errors.push('price ต้องเป็นจำนวนเต็มระหว่าง 10 ถึง 500');
      }
    }
    if (isCreate || dto.spicyLevel !== undefined) {
      if (
        typeof dto.spicyLevel !== 'number' ||
        !Number.isInteger(dto.spicyLevel) ||
        dto.spicyLevel < 0 ||
        dto.spicyLevel > 5
      ) {
        errors.push('spicyLevel ต้องเป็นจำนวนเต็มระหว่าง 0 ถึง 5');
      }
    }

    if (
      !isCreate &&
      dto.name === undefined &&
      dto.shop === undefined &&
      dto.category === undefined &&
      dto.price === undefined &&
      dto.spicyLevel === undefined
    ) {
      errors.push('ต้องส่งอย่างน้อยหนึ่งเขตข้อมูลที่ต้องการแก้');
    }

    return errors;
  }
}