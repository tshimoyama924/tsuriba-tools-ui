interface DailyForecast {
  weather: { code?: string | null; text_ja?: string | null };
  wind_text?: string | null;
  wave_text?: string | null;
  pop: { time: string; value?: number | null }[];
}

function hasNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function hasDailyForecast(today: DailyForecast): boolean {
  return Boolean(
    today.weather.code ||
    today.weather.text_ja ||
    today.wind_text ||
    today.wave_text ||
    today.pop.some(({ value }) => hasNumber(value)),
  );
}

export function formatPrecipitation(value?: number | null): string {
  return hasNumber(value) ? `${value}%` : "不明";
}

export function formatTemperature(low?: number | null, high?: number | null): string {
  if (hasNumber(low) && hasNumber(high)) return `${low}℃ / ${high}℃`;
  if (hasNumber(low)) return `最低 ${low}℃`;
  if (hasNumber(high)) return `最高 ${high}℃`;
  return "不明";
}
