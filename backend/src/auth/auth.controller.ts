import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  Get,
  UseGuards,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @ApiOperation({ summary: 'เข้าสู่ระบบ (สำหรับพนักงาน/Admin)' })
  @ApiResponse({ status: 200, description: 'Login สำเร็จ ได้ Token กลับไป' })
  @ApiResponse({ status: 401, description: 'ชื่อผู้ใช้หรือรหัสผิด' })
  @HttpCode(HttpStatus.OK) // ปกติ Post จะคืน 201 แต่ Login ควรคืน 200
  async login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'ดึงข้อมูล User ที่ Login อยู่' })
  @ApiResponse({ status: 200, description: 'ข้อมูล User ปัจจุบัน' })
  async getMe(@Request() req: any) {
    return this.authService.getMe(req.user.userId);
  }
}
