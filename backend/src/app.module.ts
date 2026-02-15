import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { BookingsModule } from './bookings/bookings.module';
import { RoomsModule } from './rooms/rooms.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'sqlite',
      database: 'karaoke.sqlite',
      autoLoadEntities: true,
      synchronize: true,
    }),
    AuthModule,
    BookingsModule,
    RoomsModule,
  ],
})
export class AppModule {}
