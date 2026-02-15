import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Patch,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBody, ApiBearerAuth } from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-bookings.dto';

@ApiTags('bookings')
@ApiBearerAuth()
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Post()
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'สร้างรายการจองห้องใหม่ (ต้อง Login)' })
  @ApiBody({ type: CreateBookingDto })
  create(@Body() createBookingDto: CreateBookingDto, @Request() req) {
    const userId: number = req.user.userId;
    return this.bookingsService.create(createBookingDto, userId);
  }

  @Get()
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'ดูรายการจองทั้งหมด' })
  findAll() {
    return this.bookingsService.findAll();
  }

  @Patch(':id/cancel')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'ยกเลิกการจอง / เช็คบิล' })
  cancel(@Param('id') id: string) {
    return this.bookingsService.cancel(+id);
  }

  @Patch(':id/checkin')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({ summary: 'เช็คอิน (เปิดห้อง) - เปลี่ยนสถานะเป็น OCCUPIED' })
  checkIn(@Param('id') id: string) {
    return this.bookingsService.checkIn(+id);
  }

  @Patch(':id/checkout')
  @UseGuards(AuthGuard('jwt'))
  @ApiOperation({
    summary:
      'เช็คเอาท์ (ปิดห้อง) - ลูกค้าใช้เสร็จแล้ว เปลี่ยนสถานะเป็น COMPLETED',
  })
  checkout(@Param('id') id: string) {
    return this.bookingsService.checkout(+id);
  }
}
