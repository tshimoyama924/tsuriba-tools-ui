type ForecastKey = { station: { station_code: string }; date: string; fishing_spot?: { spot_id: string } };
type Result<T> = { code: string; data: T; error: null } | { code: string; data: null; error: string };

export async function loadTideResults<T extends ForecastKey>(
  base: string, date: string, first: string, second: string,
  fetcher: typeof fetch = fetch, includeWind = false,
): Promise<{ date: string; stations: Result<T>[] }> {
  const codes = [...new Set([first, second].filter(Boolean))];
  const stations = await Promise.all(codes.map(async (code): Promise<Result<T>> => {
    const spot = code.startsWith("spot:") ? code.slice(5) : null;
    const params = new URLSearchParams(spot ? { spot_id: spot, date } : { station_code: code, date });
    try {
      const signal = AbortSignal.timeout(15000);
      if (includeWind) params.set("include_wind", "1");
      let response = await fetcher(`${base}/api/v1/fishing-forecast?${params}`, { signal });
      // Rollback compatibility: only retry legacy query when old gateway rejected the new parameter.
      if (includeWind && response.status === 400) {
        params.delete("include_wind");
        response = await fetcher(`${base}/api/v1/fishing-forecast?${params}`, { signal });
      }
      if (response.status === 404) return { code, data: null, error: "この地点・日付のデータが見つかりません。地点か日付を変えてください。" };
      if (!response.ok) throw new Error("Forecast unavailable");
      const data: T = await response.json();
      if ((spot ? data?.fishing_spot?.spot_id !== spot : data?.station?.station_code !== code || !!data?.fishing_spot) || data?.date !== date) throw new Error("Unexpected station or date");
      return { code, data, error: null };
    } catch {
      return { code, data: null, error: "データを取得できませんでした。時間をおいて、もう一度検索してください。" };
    }
  }));
  return { date, stations };
}

type TideValues = {
  hourly_cm: (number | null)[];
  high: { height_cm: number }[];
  low: { height_cm: number }[];
};

export function sharedTideDomain(tides: TideValues[]): [number, number] | undefined {
  const heights = tides.flatMap(tide => [
    ...tide.hourly_cm,
    ...tide.high.map(e => e.height_cm),
    ...tide.low.map(e => e.height_cm),
  ]).filter((height): height is number => typeof height === "number" && Number.isFinite(height));
  if (!heights.length) return undefined;
  const min = Math.floor(Math.min(...heights) / 20) * 20;
  const max = Math.ceil(Math.max(...heights) / 20) * 20;
  return [min, Math.max(min + 20, max)];
}
