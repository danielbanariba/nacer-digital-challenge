import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

/**
 * Vercel detects `src/main.ts` and turns this whole app into a single Vercel
 * Function on Fluid compute — no vercel.json, no serverless-express wrapper.
 * Keep this file free of anything that assumes a long-lived process.
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Read-only public API with no cookies or credentials, so a wildcard origin
  // exposes nothing. Narrow it via CORS_ORIGINS if that ever stops being true.
  const origins = process.env.CORS_ORIGINS?.split(',').map((o) => o.trim());
  app.enableCors({ origin: origins?.length ? origins : '*' });

  const port = process.env.PORT ?? 3001;
  await app.listen(port);

  Logger.log(`API listening on http://localhost:${port}`, 'Bootstrap');
}

void bootstrap();
