import { DemoController } from "./demo.controller";
import { Controller, Get, Module } from '@nestjs/common';

@Controller('health')
class HealthController {
  @Get('live')
  getLiveness() {
    return { status: 'ok' };
  }
}

@Module({ controllers: [HealthController, DemoController] })
export class AppModule {}
