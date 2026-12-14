const SECONDS_PER_DAY = 86_400;
const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

// Tide and forecast data use Japan calendar dates, not the device time zone.
export function japanDate(now = new Date(), daysFromToday = 0): string {
  return new Date(now.getTime() + JST_OFFSET_MS + daysFromToday * SECONDS_PER_DAY * 1000)
    .toISOString()
    .slice(0, 10);
}
