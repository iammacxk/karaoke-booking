import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const config = new DocumentBuilder()
    .setTitle('KARAOKE Manager API')
    .setDescription(
      'ระบบหลังบ้านสำหรับจัดการร้านคาราโอเกะและระบบจองห้องอัจฉริยะ',
    )
    .setVersion('1.0')
    .addTag('auth', 'ระบบยืนยันตัวตน')
    .addTag('rooms', 'จัดการข้อมูลห้อง')
    .addTag('bookings', 'ระบบจองห้องและการจัดการ')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = 3000;
  await app.listen(port);
  console.log(`🚀 Server is running on: http://localhost:${port}/api`);
}

bootstrap().catch((err) => {
  console.error(' เกิดข้อผิดพลาดร้ายแรงตอนเริ่ม Server:', err);
  process.exit(1);
});
