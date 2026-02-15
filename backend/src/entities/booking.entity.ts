import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { Room } from './room.entity';
import { User } from './user.entity';

@Entity('bookings')
export class Booking {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'customer_name' })
  customerName: string;

  @Column({ name: 'customer_phone', nullable: true })
  customerPhone: string;

  @Column({ name: 'num_people' })
  numPeople: number;

  @Column({ name: 'start_time' })
  startTime: Date;

  @Column({ name: 'duration_hours' })
  durationHours: number;

  @Column({ name: 'total_price', type: 'float' })
  totalPrice: number;

  @Column({ default: 'BOOKED' })
  status: string;

  @Column({ name: 'booking_no', nullable: true })
  bookingNo: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @ManyToOne(() => Room, (room) => room.bookings)
  @JoinColumn({ name: 'room_id' })
  room: Room;

  @ManyToOne(() => User, (user) => user.bookings)
  @JoinColumn({ name: 'user_id' })
  user: User;
}
