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

type TemperatureValues = { temp_min?: number | null; temp_max?: number | null };
type ForecastPoint = { name: string; code: string };
export type TemperatureForecast = TemperatureValues & {
  area: ForecastPoint;
  report_datetime: string;
  kind: "short" | "weekly";
};

export function describeTemperature(
  current: TemperatureForecast | null | undefined,
  legacy?: TemperatureValues,
  legacyPoint?: ForecastPoint,
): { value: string; point?: string } {
  const values = current === undefined ? legacy : current;
  const point = current === undefined ? legacyPoint?.name : current?.area.name;
  const low = values?.temp_min, high = values?.temp_max;
  if (!hasNumber(low) && !hasNumber(high)) return { value: "気温の予報なし" };
  const value = hasNumber(low) && hasNumber(high)
    ? `最低 ${low}℃ / 最高 ${high}℃`
    : formatTemperature(low, high);
  return { value, point };
}
