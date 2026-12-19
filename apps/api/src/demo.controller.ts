import { Body, Controller, Inject, NotFoundException, Post, ValidationPipe } from '@nestjs/common';
import { APP_CONFIG } from './config/config.module';
import type { AppConfig } from './config/environment';
import type { Company } from './modules/fulfillment/domain/dispatch';
import { rankCompanies } from './modules/fulfillment/domain/dispatch';
import { DemoRankRequestDto } from './modules/demo/demo.dto';

@Controller('demo')
export class DemoController {
  constructor(@Inject(APP_CONFIG) private readonly config: AppConfig) {}

  @Post('rank')
  rank(
    @Body(
      new ValidationPipe({
        expectedType: DemoRankRequestDto,
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
        forbidUnknownValues: true,
        validationError: { target: false, value: false },
      }),
    )
    body: DemoRankRequestDto,
  ): string[] {
    if (!this.config.demoEndpointsEnabled) throw new NotFoundException();

    const companies: Company[] = body.companies.map((candidate) => {
      const { lat, lon } = candidate.hub;
      return {
        id: candidate.id,
        available: candidate.available,
        capacity: candidate.capacity,
        activeJobs: candidate.activeJobs,
        hubs: [candidate.hub],
        zones: [{ south: lat - 0.1, north: lat + 0.1, west: lon - 0.1, east: lon + 0.1 }],
      };
    });
    return rankCompanies(body.pickup, body.dropoff, companies);
  }
}
