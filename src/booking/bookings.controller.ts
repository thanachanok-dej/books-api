import {
  BadRequestException, Body, Controller, Delete, Get, HttpCode,
  Param, ParseIntPipe, Patch, Post, Query,
} from '@nestjs/common';
import { ROOMS } from './bookings.data.js';
import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { UpdateBookingDto } from './dto/update-booking.dto.js';

const ROOM_LIST: readonly string[] = ROOMS;

@Controller({ path: 'bookings', version: '1' })
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Get()
  findAll(
    @Query('room') room?: string,
    @Query('date') date?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '10',
  ) {
    if (room !== undefined && !ROOM_LIST.includes(room)) {
      throw new BadRequestException(`room ต้องเป็นหนึ่งใน ${ROOM_LIST.join(', ')}`);
    }
    if (date !== undefined && !this.isValidDate(date)) {
      throw new BadRequestException(
        'date ต้องอยู่ในรูปแบบ YYYY-MM-DD และเป็นวันที่ที่มีอยู่จริง',
      );
    }

    const pageNumber = Number(page);
    const limitNumber = Number(limit);
    if (!Number.isInteger(pageNumber) || pageNumber < 1) {
      throw new BadRequestException('page ต้องเป็นจำนวนเต็มตั้งแต่ 1 ขึ้นไป');
    }
    if (!Number.isInteger(limitNumber) || limitNumber < 1 || limitNumber > 50) {
      throw new BadRequestException('limit ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 50');
    }

    return this.bookingsService.findAll({ room, date }, pageNumber, limitNumber);
  }

  @Get('search')
  search(@Query('q') q?: string) {
    if (!q || q.trim() === '') {
      throw new BadRequestException('ต้องระบุคำค้น q ใน Query String');
    }
    return { data: this.bookingsService.search(q.trim()) };
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.bookingsService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateBookingDto) {
    const errors = this.validate(dto, true);
    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
    return this.bookingsService.create(dto);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateBookingDto) {
    const errors = this.validate(dto, false);
    if (errors.length > 0) {
      throw new BadRequestException(errors);
    }
    return this.bookingsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number): void {
    this.bookingsService.remove(id);
  }

  // ตรวจว่าเป็นวันที่รูปแบบ YYYY-MM-DD และมีอยู่จริง (เช่น 2026-02-30 ไม่ผ่าน)
  private isValidDate(value: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }
    const [y, m, d] = value.split('-').map(Number);
    const date = new Date(Date.UTC(y, m - 1, d));
    return (
      date.getUTCFullYear() === y &&
      date.getUTCMonth() === m - 1 &&
      date.getUTCDate() === d
    );
  }

  private validate(
    dto: CreateBookingDto | UpdateBookingDto,
    isCreate: boolean,
  ): string[] {
    const errors: string[] = [];

    if (isCreate || dto.room !== undefined) {
      if (typeof dto.room !== 'string' || !ROOM_LIST.includes(dto.room)) {
        errors.push(`room ต้องเป็นหนึ่งใน ${ROOM_LIST.join(', ')}`);
      }
    }
    if (isCreate || dto.bookedBy !== undefined) {
      if (typeof dto.bookedBy !== 'string' || dto.bookedBy.trim() === '') {
        errors.push('bookedBy ต้องเป็นข้อความและห้ามว่าง');
      }
    }
    if (isCreate || dto.date !== undefined) {
      if (typeof dto.date !== 'string' || !this.isValidDate(dto.date)) {
        errors.push('date ต้องอยู่ในรูปแบบ YYYY-MM-DD และเป็นวันที่ที่มีอยู่จริง');
      }
    }
    if (isCreate || dto.startHour !== undefined) {
      if (
        typeof dto.startHour !== 'number' ||
        !Number.isInteger(dto.startHour) ||
        dto.startHour < 8 ||
        dto.startHour > 18
      ) {
        errors.push('startHour ต้องเป็นจำนวนเต็มระหว่าง 8 ถึง 18');
      }
    }
    if (isCreate || dto.hours !== undefined) {
      if (
        typeof dto.hours !== 'number' ||
        !Number.isInteger(dto.hours) ||
        dto.hours < 1 ||
        dto.hours > 4
      ) {
        errors.push('hours ต้องเป็นจำนวนเต็มระหว่าง 1 ถึง 4');
      }
    }

    if (
      !isCreate &&
      dto.room === undefined &&
      dto.bookedBy === undefined &&
      dto.date === undefined &&
      dto.startHour === undefined &&
      dto.hours === undefined
    ) {
      errors.push('ต้องส่งอย่างน้อยหนึ่งเขตข้อมูลที่ต้องการแก้');
    }

    return errors;
  }
}