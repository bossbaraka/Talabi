import { Module, type DynamicModule } from '@nestjs/common';
import type { AppConfig } from './config/environment';
import { ConfigModule } from './config/config.module';
import { DatabaseModule } from './database/database.module';
import { DemoController } from './demo.controller';
import { HealthController } from './health.controller';

@Module({
  imports: [DatabaseModule],
  controllers: [HealthController, DemoController],
})
export class AppModule {
  static register(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [ConfigModule.register(config)],
    };
  }
}
