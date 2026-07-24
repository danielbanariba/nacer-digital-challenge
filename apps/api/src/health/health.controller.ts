import { Controller, Get } from '@nestjs/common';

/**
 * Liveness probe. Deliberately does not touch GitHub — a red health check
 * must mean "our API is down", not "the upstream is having a bad day".
 */
@Controller()
export class HealthController {
  @Get('health')
  check(): { status: string; service: string; timestamp: string } {
    return {
      status: 'ok',
      service: 'nacer-digital-api',
      timestamp: new Date().toISOString(),
    };
  }
}
