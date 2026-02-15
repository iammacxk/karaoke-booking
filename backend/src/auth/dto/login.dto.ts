import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
  @ApiProperty({ example: 'admin', description: 'ชื่อผู้ใช้งาน' })
  @IsNotEmpty()
  @IsString()
  username: string;

  @ApiProperty({ example: '123456', description: 'รหัสผ่าน' })
  @IsNotEmpty()
  @IsString()
  password: string;
}
