export type Point = Readonly<{ lat: number; lon: number }>;
export type Company = Readonly<{
  id: string;
  available: boolean;
  activeJobs: number;
  capacity: number;
  hubs: readonly Point[];
  zones: readonly Readonly<{ south: number; north: number; west: number; east: number }>[];
}>;

function valid(point: Point): boolean {
  return (
    Number.isFinite(point.lat) &&
    Math.abs(point.lat) <= 90 &&
    Number.isFinite(point.lon) &&
    Math.abs(point.lon) <= 180
  );
}

function distanceKm(a: Point, b: Point): number {
  const radians = Math.PI / 180;
  const h =
    Math.sin(((b.lat - a.lat) * radians) / 2) ** 2 +
    Math.cos(a.lat * radians) *
      Math.cos(b.lat * radians) *
      Math.sin(((b.lon - a.lon) * radians) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, h)));
}

export function rankCompanies(
  pickup: Point,
  dropoff: Point,
  companies: readonly Company[],
  excluded: ReadonlySet<string> = new Set(),
): string[] {
  if (!valid(pickup) || !valid(dropoff)) throw new RangeError('Invalid delivery coordinates');
  const covers = (company: Company, point: Point) =>
    company.zones.some(
      (zone) =>
        point.lat >= zone.south &&
        point.lat <= zone.north &&
        point.lon >= zone.west &&
        point.lon <= zone.east,
    );
  return companies
    .flatMap((company) => {
      if (
        !company.available ||
        excluded.has(company.id) ||
        !Number.isSafeInteger(company.activeJobs) ||
        !Number.isSafeInteger(company.capacity) ||
        company.activeJobs < 0 ||
        company.activeJobs >= company.capacity ||
        !covers(company, pickup) ||
        !covers(company, dropoff)
      )
        return [];
      const hubs = company.hubs.filter(valid);
      if (!hubs.length) return [];
      return [
        {
          id: company.id,
          km: Math.min(...hubs.map((hub) => distanceKm(pickup, hub))),
          load: company.activeJobs / company.capacity,
        },
      ];
    })
    .sort((a, b) => a.km - b.km || a.load - b.load || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((company) => company.id);
}
