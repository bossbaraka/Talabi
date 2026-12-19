import { Controller, Get, Inject, Res } from '@nestjs/common';
import type { Response } from 'express';
import { DatabaseService } from './database/database.module';

@Controller('health')
export class HealthController {
  constructor(@Inject(DatabaseService) private readonly database: DatabaseService) {}

  @Get('live')
  getLiveness() {
    return { status: 'ok' as const };
  }

  @Get('ready')
  async getReadiness(@Res({ passthrough: true }) response: Response) {
    const postgres = await this.database.check();
    const ready = postgres === 'up';
    response.status(ready ? 200 : 503);
    return {
      status: ready ? 'ready' : 'not_ready',
      dependencies: { postgres },
    };
  }
}
