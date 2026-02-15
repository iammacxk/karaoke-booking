import {
  IsNotEmpty,
  IsNumber,
  IsString,
  IsOptional,
  Min,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBookingDto {
  @ApiProperty({ example: 1, description: 'ID ของห้องที่ต้องการจอง' })
  @IsNotEmpty()
  @IsNumber()
  roomId: number;

  @ApiProperty({ example: 'คุณสมชาย', description: 'ชื่อลูกค้าผู้จอง' })
  @IsNotEmpty()
  @IsString()
  customerName: string;

  @ApiPropertyOptional({
    example: '081-234-5678',
    description: 'เบอร์โทรศัพท์ (ถ้ามี)',
  })
  @IsOptional()
  @IsString()
  customerPhone?: string;

  @ApiProperty({ example: 5, description: 'จำนวนคนเข้าใช้บริการ', minimum: 1 })
  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  numPeople: number;

  @ApiProperty({ example: 2, description: 'ระยะเวลาจอง (ชั่วโมง)', minimum: 1 })
  @IsNotEmpty()
  @IsNumber()
  @Min(1)
  durationHours: number;
}
