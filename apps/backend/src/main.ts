import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });

  // Security Headers
  app.use(helmet());

  // Secure CORS (always allows production domains + optional CORS_ORIGIN env additions)
  const defaultOrigins = [
    'http://localhost:5173',
    'https://anchoredlovecounsel.com',
    'https://www.anchoredlovecounsel.com',
    'https://anchoredlove.com.ng',
    'https://www.anchoredlove.com.ng',
    'https://anchoredlovecounsel.vercel.app',
  ];
  const envOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(',')
        .map((o) => o.trim())
        .filter(Boolean)
    : [];
  const allowedOrigins = Array.from(new Set([...defaultOrigins, ...envOrigins]));

  app.enableCors({
    origin: allowedOrigins,
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  await app.listen(process.env.PORT ?? 3001, '0.0.0.0');
}
await bootstrap();
