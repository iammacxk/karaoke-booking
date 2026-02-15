import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Booking } from '../entities/booking.entity';
import { Room } from '../entities/room.entity';
import { User } from '../entities/user.entity';
import { CreateBookingDto } from './dto/create-bookings.dto';

@Injectable()
export class BookingsService {
  constructor(
    @InjectRepository(Booking)
    private bookingRepo: Repository<Booking>,
    @InjectRepository(Room)
    private roomRepo: Repository<Room>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
  ) {}

  private formatBookingNo(id: number): string {
    return `K${id.toString().padStart(6, '0')}`;
  }

  async create(createBookingDto: CreateBookingDto, userId: number) {
    const { roomId, durationHours, ...bookingData } = createBookingDto;

    // 1. หาห้องและเช็คว่าห้องว่างไหม
    const room = await this.roomRepo.findOne({ where: { id: roomId } });
    if (!room) {
      throw new NotFoundException(`ไม่เจอห้อง ID ${roomId} ว่ะเพื่อน`);
    }

    if (room.status !== 'AVAILABLE') {
      throw new BadRequestException(
        `ห้องนี้ไม่ว่างนะเพื่อน สถานะตอนนี้คือ ${room.status}`,
      );
    }

    // 2. คำนวณราคา
    const totalPrice = room.basePrice * durationHours;

    // 3. สร้างรายการจอง
    const newBooking = this.bookingRepo.create({
      ...bookingData,
      durationHours,
      totalPrice,
      startTime: new Date(),
      status: 'BOOKED',
      room: room,
      user: { id: userId } as User,
    });

    const savedBooking = await this.bookingRepo.save(newBooking);
    const bookingNo = this.formatBookingNo(savedBooking.id);

    // 4. บันทึกเลขจอง และ **เปลี่ยนสถานะห้องเป็น BOOKED**
    await this.bookingRepo.update(savedBooking.id, { bookingNo });

    room.status = 'BOOKED';
    await this.roomRepo.save(room);

    return {
      ...savedBooking,
      bookingNo,
      roomStatus: room.status,
    };
  }

  async findAll() {
    return await this.bookingRepo.find({
      relations: ['room', 'user'],
      order: { createdAt: 'DESC' },
    });
  }

  async checkIn(id: number) {
    const booking = await this.bookingRepo.findOne({
      where: { id },
      relations: ['room'],
    });

    if (!booking) throw new NotFoundException('หาใบจองไม่เจอ');

    booking.room.status = 'OCCUPIED';
    await this.roomRepo.save(booking.room);

    return {
      message: 'ลูกค้าเข้าใช้งานห้องเรียบร้อย!',
      roomStatus: 'OCCUPIED',
    };
  }

  async cancel(id: number) {
    const booking = await this.bookingRepo.findOne({
      where: { id },
      relations: ['room'],
    });

    if (!booking) {
      throw new NotFoundException(`หาการจอง ID ${id} ไม่เจอ`);
    }

    // อัปเดตสถานะการจองเป็น CANCELLED
    booking.status = 'CANCELLED';
    await this.bookingRepo.save(booking);

    // **เปลี่ยนสถานะห้องกลับมาเป็น AVAILABLE (ว่าง)**
    if (booking.room) {
      booking.room.status = 'AVAILABLE';
      await this.roomRepo.save(booking.room);
    }

    return {
      message: `ยกเลิกรายการ ${booking.bookingNo || id} เรียบร้อยแล้ว!`,
      roomStatus: 'AVAILABLE',
    };
  }

  async checkout(id: number) {
    const booking = await this.bookingRepo.findOne({
      where: { id },
      relations: ['room'],
    });

    if (!booking) {
      throw new NotFoundException(`หาการจอง ID ${id} ไม่เจอ`);
    }

    if (booking.status === 'CANCELLED' || booking.status === 'COMPLETED') {
      throw new BadRequestException(
        `รายการนี้${booking.status === 'CANCELLED' ? 'ถูกยกเลิก' : 'เช็คเอาท์'}ไปแล้ว`,
      );
    }

    // อัปเดตสถานะการจองเป็น COMPLETED
    booking.status = 'COMPLETED';
    await this.bookingRepo.save(booking);

    // เปลี่ยนสถานะห้องกลับมาเป็น AVAILABLE
    if (booking.room) {
      booking.room.status = 'AVAILABLE';
      await this.roomRepo.save(booking.room);
    }

    return {
      message: `เช็คเอาท์รายการ ${booking.bookingNo || id} เรียบร้อยแล้ว!`,
      roomStatus: 'AVAILABLE',
    };
  }
}
