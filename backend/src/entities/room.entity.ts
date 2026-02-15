import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Booking } from './booking.entity';

@Entity('rooms')
export class Room {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'room_number', unique: true })
  roomNumber: string;

  @Column()
  floor: number;

  @Column({ name: 'room_type' })
  roomType: string; // 'SMALL' | 'LARGE'

  @Column()
  capacity: number;

  @Column({ name: 'base_price', type: 'float', default: 100.0 })
  basePrice: number;

  @Column({
    type: 'varchar',
    default: 'AVAILABLE',
    comment: 'AVAILABLE (ว่าง), BOOKED (ถูกจอง), OCCUPIED (กำลังใช้งาน)',
  })
  status: string;

  @OneToMany(() => Booking, (booking) => booking.room)
  bookings: Booking[];
}
