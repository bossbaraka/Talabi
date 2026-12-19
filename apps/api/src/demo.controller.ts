import { BadRequestException, Body, Controller, Post } from '@nestjs/common';
import { Company, Point, rankCompanies } from './modules/fulfillment/domain/dispatch';

function point(value: unknown): value is Point {
  if (!value || typeof value !== 'object') return false;
  const { lat, lon } = value as Point;
  return Number.isFinite(lat) && Math.abs(lat) <= 90 && Number.isFinite(lon) && Math.abs(lon) <= 180;
}

@Controller('demo')
export class DemoController {
  @Post('rank')
  rank(@Body() body: { pickup?: unknown; dropoff?: unknown; companies?: unknown }) {
    if (!body || !point(body.pickup) || !point(body.dropoff) ||
      !Array.isArray(body.companies) || body.companies.length > 100) throw new BadRequestException();
    const companies: Company[] = body.companies.map(item => {
      if (!item || typeof item.id !== 'string' || item.id.length > 80 || !point(item.hub) ||
        !Number.isSafeInteger(item.capacity) || item.capacity < 1 || item.capacity > 100 ||
        !Number.isSafeInteger(item.activeJobs) || item.activeJobs < 0 ||
        typeof item.available !== 'boolean') throw new BadRequestException();
      const { lat, lon } = item.hub;
      return { id: item.id, available: item.available, capacity: item.capacity,
        activeJobs: item.activeJobs, hubs: [item.hub], zones: [
          { south: lat - 0.1, north: lat + 0.1, west: lon - 0.1, east: lon + 0.1 },
        ] };
    });
    return rankCompanies(body.pickup, body.dropoff, companies);
  }
}
