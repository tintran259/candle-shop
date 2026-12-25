// Sentry phải khởi tạo trước mọi thứ khác
import './instrument.js';
import { Logger, ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost, NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { parseOrigins } from './common/origins.js';
import { rateLimit } from './common/rate-limit.js';
import { SentryFilter } from './common/sentry.filter.js';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  // Ảnh sản phẩm, nến hủy đơn đang gửi dạng data URL nên cần giới hạn lớn hơn mặc định 100 KB
  app.useBodyParser('json', { limit: '10mb' });

  // Header bảo mật (chặn nhúng iframe, đoán kiểu file, buộc HTTPS…). API trả JSON nên tắt CSP (Swagger trên máy cần script nội tuyến)
  app.use(helmet({ contentSecurityPolicy: false }));
  // Render đứng sau proxy: lấy IP thật của người gọi từ X-Forwarded-For (để giới hạn request theo IP)
  app.set('trust proxy', 1);
  app.setGlobalPrefix('api');
  // Web (FRONTEND_URL) và Back Office (BO_URL) — mỗi biến có thể ghi nhiều địa chỉ, cách nhau dấu phẩy
  // Để trống cũng dùng giá trị mặc định (BO chạy dev ở cổng 3001, preview test 3011)
  // parseOrigins: bỏ "/" cuối, đường dẫn, khoảng trắng — ghi "https://abc.vercel.app/" vẫn khớp Origin của trình duyệt
  const origins = [...parseOrigins(process.env.FRONTEND_URL || 'http://localhost:3000'), ...parseOrigins(process.env.BO_URL || 'http://localhost:3001,http://localhost:3011')];
  app.enableCors({ origin: origins, credentials: true });
  // Sau CORS: trả lời 429 có header CORS thì BO / web mới đọc được thông báo (không thì trình duyệt báo mất kết nối)
  app.use(rateLimit());
  // Không phải bí mật — xem ở log Render khi web / BO báo lỗi CORS
  new Logger('CORS').log(`Cho phép: ${origins.join(', ')}`);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  // Lỗi 5xx báo Sentry (khi có SENTRY_DSN)
  app.useGlobalFilters(new SentryFilter(app.get(HttpAdapterHost).httpAdapter));

  // Tài liệu API (/api/docs) chỉ bật khi chạy trên máy. Render tự đặt RENDER=true → tắt, trừ khi đặt SWAGGER=true
  if (!process.env.RENDER || process.env.SWAGGER === 'true') {
    const swaggerConfig = new DocumentBuilder().setTitle('Candle Shop API').setVersion('0.1').addBearerAuth().build();
    SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, swaggerConfig));
  }

  await app.listen(process.env.PORT ?? 4000);
}
await bootstrap();
