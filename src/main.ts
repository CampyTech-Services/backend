import { NestApplication, NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import './instrument';
import { CatchAllExceptionFilter } from './common/utils/global.filter';
import { LoggerService } from './common/logger';
import * as Sentry from '@sentry/nestjs';
import { ValidationPipe } from '@nestjs/common';
import * as dotenv from 'dotenv';
dotenv.config();

async function bootstrap() {
  const app = await NestFactory.create<NestApplication>(AppModule, { rawBody: true });
  const logger = app.get(LoggerService);
  app.useGlobalFilters(new CatchAllExceptionFilter(logger));
  app.enableCors({
    origin: ['https://campytech.com', 'https://www.campytech.com', 'https://admin.campytech.com', 'http://localhost:3001', 'http://localhost:5173', 'https://staging-frontend-8qa4.onrender.com'],
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });
  app.getHttpAdapter().getInstance().disable('x-powered-by');
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  app.useGlobalPipes(new ValidationPipe({ whitelist: false, transform: true, forbidNonWhitelisted: true }));
  const port = process.env.PORT || 3000;
  const host = process.env.HOST || '127.0.0.1';
  await app.listen(port, host);
}
bootstrap().catch((error) => {
  Sentry.captureException(error);
  console.error('Error during application bootstrap:', error);
  process.exit(1);
});
