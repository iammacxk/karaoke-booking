import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { Booking } from './booking.entity'; // เดี๋ยวเราค่อยสร้าง Booking

@Entity('user') // ระบุชื่อตารางให้ตรงกับ DB เป๊ะๆ ว่า 'user'
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  username: string;

  // ใน DB มึงชื่อ 'passwordHash' เราก็ต้องแมพให้ตรง
  @Column({ name: 'passwordHash' })
  passwordHash: string;

  @Column()
  name: string;

  @Column({ default: 'admin' })
  role: string;

  @CreateDateColumn({ name: 'createdAt' }) // แมพให้ตรงกับ createdAt ใน DB
  createdAt: Date;

  // ความสัมพันธ์ (เดี๋ยวค่อยว่ากันตอนทำ Booking แต่ใส่ไว้ก่อนไม่เสียหาย)
  @OneToMany(() => Booking, (booking) => booking.user)
  bookings: Booking[];
}
