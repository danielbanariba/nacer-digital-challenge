import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GithubProfileModule } from './github-profile/github-profile.module';
import { HealthController } from './health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // On Vercel the values come from the platform's env vars, not a file.
      envFilePath: ['.env.local', '.env'],
    }),
    GithubProfileModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
