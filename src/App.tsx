import { useEffect, useState } from "react";
import { japanDate } from "./japan-date";
import { tideCycleForDate } from "./tide-cycle";
import "./App.css";
import { loadTideResults, sharedTideDomain } from "./tide-comparison";
import { tideEvents } from "./tide-events";
import { describeTemperature, formatPrecipitation, hasDailyForecast } from "./weather-display";
import type { TemperatureForecast } from "./weather-display";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceDot } from "recharts";

interface Station {
  station_code: string;
  name: string;
  office_code: string;
  area_code: string;
  area_name?: string;
  forecast_area_code?: string | null;
}

interface FishingForecastResponse {
  station: Station;
  date: string;
  temperature?: TemperatureForecast | null;
  tide: {
    hourly_cm: (number | null)[];
    high: { time: string; height_cm: number }[];
    low: { time: string; height_cm: number }[];
    meta: { source: string; year: number; dataVersion: string };
  };
  today: {
    weather: {
      code?: string | null;
      text_ja?: string | null;
      icon?: string | null;
    };
    wind_text?: string | null;
    wave_text?: string | null;
    pop: { time: string; value?: number | null }[];
  };
  weekly: {
    date: string;
    weather: {
      code?: string | null;
      text_ja?: string | null;
      icon?: string | null;
    };
    pop?: number | null;
    temp_min?: number | null;
    temp_max?: number | null;
    reliability?: string | null;
  }[];
  meta: {
    forecast_source: string;
    forecast_report_datetime?: string;
    weekly_temp_area?: { name: string; code: string };
    used_area_code?: string | null;
    used_pop_area_code?: string | null;
  };
}

function getApiBase(): string {
  if (import.meta.env.DEV) return "";
  const env = (import.meta.env.VITE_API_BASE ?? "").trim();
  return (env || "https://api.tsuriba-guide.com").replace(/\/+$/, "");
}

export function ForecastDetails({ forecast, domain }: { forecast: FishingForecastResponse; domain?: [number, number] }) {
  const chartData = Array.from({ length: 24 }, (_, h) => {
    const height = forecast.tide.hourly_cm[h];
    return {
      x: h,
      label: `${String(h).padStart(2, "0")}:00`,
      height: height !== null ? height : undefined,
    };
  });

  const events = tideEvents(forecast.tide);

  const currentDay = forecast.weekly.find(w => w.date === forecast.date);

  const hasToday = hasDailyForecast(forecast.today);
  const temperature = describeTemperature(forecast.temperature, currentDay, forecast.meta.weekly_temp_area);
  return (
    <section className="tide-result-card" aria-label={forecast.station.name}>
      <h3>{forecast.station.name}（{forecast.station.station_code}）</h3>
      <p className="tide-station-caption">潮位観測点</p>
      <h4>満潮・干潮</h4>
      <div className="tide-event-grid">
        {(["満潮", "干潮"] as const).map((type) => {
          const items = events.filter(event => event.type === type);
          return (
            <section key={type} className={type === "満潮" ? "tide-event-high" : "tide-event-low"} aria-label={type}>
              <h5>{type === "満潮" ? "▲ " : "▼ "}{type}</h5>
              {items.length ? items.map((event, idx) => (
                <div className="tide-event" key={`${event.time}-${idx}`}>
                  <strong>{event.time}</strong><span>{event.height} cm</span>
                </div>
              )) : <p>記録なし</p>}
            </section>
          );
        })}
      </div>

    <h4>潮汐グラフ</h4>
    <ResponsiveContainer width="100%" height={300}>
      <AreaChart data={chartData} margin={{ top: 12, right: 14, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#dce6ed" strokeDasharray="3 3" />
        <XAxis
          dataKey="x"
          type="number"
          domain={[0, 24]}
          ticks={[0, 6, 12, 18, 24]}
          tickFormatter={(value) => `${String(Math.round(value)).padStart(2, "0")}:00`}
          allowDecimals={false}
        />
        <YAxis domain={domain ?? ["auto", "auto"]} width={40} allowDataOverflow={domain !== undefined} />
        <Tooltip labelFormatter={(hour) => `${String(hour).padStart(2, "0")}:00`} />
        <Area name="潮位" unit=" cm" type="monotone" dataKey="height" stroke="#186f9e" strokeWidth={2.5} fill="#e6f4f9" fillOpacity={0.8} dot={false} connectNulls={false} baseValue="dataMin" />
        {events.map((event, idx) => {
          const isHigh = event.type === "満潮";
          const label = `${event.type} ${event.time}：${event.height} cm`;
          return (
            <ReferenceDot key={`${event.type}-${event.time}-${idx}`} x={event.x} y={event.height}
              ifOverflow="extendDomain" shape={({ cx = 0, cy = 0 }) => (
                <g aria-label={label} role="img">
                  <title>{label}</title>
                  {isHigh
                    ? <path d={`M ${cx} ${cy - 5} L ${cx - 5} ${cy + 4} L ${cx + 5} ${cy + 4} Z`} fill="#166b90" stroke="#fff" />
                    : <path d={`M ${cx} ${cy + 5} L ${cx - 5} ${cy - 4} L ${cx + 5} ${cy - 4} Z`} fill="#a15620" stroke="#fff" />}
                </g>
              )} />
          );
        })}
      </AreaChart>
    </ResponsiveContainer>
    <p className="tide-chart-key">線：毎時潮位 ／ ▲ 満潮 ／ ▼ 干潮（点）</p>

      <h4>天気予報</h4>
      <div className="tide-weather-grid">
        <div className="tide-weather-wide">
          <span>{hasToday ? "当日予報" : currentDay ? "週間予報" : "天気予報"}</span>
          <strong>{hasToday ? forecast.today.weather.text_ja || "不明" : currentDay ? currentDay.weather.text_ja || "不明" : "該当日の予報はありません"}</strong>
        </div>
        {hasToday && <>
          <div><span>風向・風速</span>{forecast.today.wind_text || "不明"}</div>
          <div><span>波</span>{forecast.today.wave_text || "不明"}</div>
        </>}
        <div className="tide-weather-wide tide-temperature">
          <span>気温（予報）</span><strong>{temperature.value}</strong>
          {temperature.point && <span>予報地点：{temperature.point}</span>}
        </div>
      </div>
      {hasToday ? <p className="tide-precipitation">降水確率：{forecast.today.pop.map(p => `${p.time}: ${formatPrecipitation(p.value)}`).join(" ／ ") || "不明"}</p>
        : currentDay && <p className="tide-precipitation">降水確率：{formatPrecipitation(currentDay.pop)}</p>}
      {forecast.meta.forecast_report_datetime && <p className="tide-chart-key">予報発表：{forecast.meta.forecast_report_datetime}</p>}
      {temperature.point && <p className="tide-chart-key">出典：<a href="https://www.jma.go.jp/bosai/forecast/">気象庁の天気予報</a>（釣り場での実測値ではありません）</p>}
    </section>
  );
}

export default function App() {
  const [stations, setStations] = useState<Station[] | null>(null);
  const [stationCode, setStationCode] = useState("");
  const [comparisonCode, setComparisonCode] = useState("");
  const [date, setDate] = useState(() => japanDate());
  const [stationError, setStationError] = useState(false);
  const [stationLoadAttempt, setStationLoadAttempt] = useState(0);
  const [search, setSearch] = useState<Awaited<ReturnType<typeof loadTideResults<FishingForecastResponse>>> | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const fetchStations = async () => {
      try {
        const res = await fetch(`${getApiBase()}/api/v1/stations`, { signal: controller.signal });
        if (!res.ok) throw new Error();
        const data: Station[] = await res.json();
        if (!Array.isArray(data) || data.length === 0) throw new Error();
        if (!controller.signal.aborted) setStations(data);
      } catch {
        if (!controller.signal.aborted) setStationError(true);
      }
    };
    void fetchStations();
    return () => controller.abort();
  }, [stationLoadAttempt]);

  async function searchForecast() {
    if (!stations || !stationCode || !date || loading) return;
    setLoading(true);
    setSearch(null);
    try {
      setSearch(await loadTideResults<FishingForecastResponse>(getApiBase(), date, stationCode, comparisonCode));
    } finally {
      setLoading(false);
    }
  }

  const validTides = search?.stations.flatMap(result => result.data ? [result.data.tide] : []) ?? [];
  const domain = validTides.length === 2 ? sharedTideDomain(validTides) : undefined;

  return (
    <main className="tide-dashboard">
      <header className="tide-hero"><h1>潮汐・天気ダッシュボード</h1><p>地点と日付を選び、潮位と天気の予報を確認</p></header>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void searchForecast();
        }}
        className="tide-search"
      >
        <h2 className="tide-search-title">検索条件</h2>
        <label className="tide-field">
          <span>地点1（必須）</span>
          <select
            value={stationCode}
            onChange={(e) => {
              setStationCode(e.target.value);
              if (e.target.value === comparisonCode) setComparisonCode("");
            }}
            required
            disabled={!stations || loading}
          >
            <option value="">{stations ? "港を選んでください" : stationError ? "港を取得できませんでした" : "港を読み込み中…"}</option>
            {stations?.map(s => (
              <option key={s.station_code} value={s.station_code}>
                {s.name}（{s.station_code}）
              </option>
            ))}
          </select>
        </label>

        <label className="tide-field">
          <span>地点2（比較する場合）</span>
          <select value={comparisonCode} onChange={(e) => setComparisonCode(e.target.value)} disabled={!stations || loading}>
            <option value="">比較しない</option>
            {stations?.filter(s => s.station_code !== stationCode).map(s => (
              <option key={s.station_code} value={s.station_code}>{s.name}（{s.station_code}）</option>
            ))}
          </select>
        </label>

        <div className="tide-date-field">
        <label className="tide-field">
          <span>日付（日本時間）</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            disabled={loading}
          />
        </label>

        <div className="tide-days">
          <button type="button" disabled={loading} onClick={() => setDate(japanDate())}>今日</button>
          <button type="button" disabled={loading} onClick={() => setDate(japanDate(new Date(), 1))}>明日</button>
        </div>
        </div>
        <button className="tide-submit" type="submit" disabled={!stations || !stationCode || !date || loading}>
          {loading ? "検索中..." : comparisonCode ? "2地点を比較" : "検索"}
        </button>
      </form>
      <div className="tide-cycle-info">
        <p className="tide-cycle-selected" aria-live="polite">
          選択日の潮回り（目安）：<strong>{tideCycleForDate(date) ?? "未対応"}</strong>
        </p>
        <p className="tide-cycle-caption">
          旧暦の日付による目安です（2026〜2027年）。地点ごとの実際の潮位差・釣果を示すものではありません。
          出典：<a href="https://eco.mtk.nao.ac.jp/koyomi/yoko/">国立天文台の暦要項</a>・
          <a href="https://www.kaiho.mlit.go.jp/07kanku/senzaki/03_oyakudachi/pdf/guidebook2026.pdf">海上保安庁の潮の説明</a>
        </p>
      </div>

      {stationError && (
        <div>
          <p role="alert">港の一覧を取得できませんでした。</p>
          <button type="button" onClick={() => {
            setStationError(false);
            setStationLoadAttempt(attempt => attempt + 1);
          }}>再読み込み</button>
        </div>
      )}
      {loading && <p role="status">潮位と天気を読み込み中…</p>}

      {search && (
        <section aria-labelledby="tide-results-heading">
          <h2 id="tide-results-heading" className="tide-results-heading">検索結果：{search.date}{search.stations.length === 2 && <span>2地点比較</span>}</h2>
          <p className="tide-cycle-result">検索日の潮回り（目安）：<strong>{tideCycleForDate(search.date) ?? "未対応"}</strong></p>
          {domain && <p className="tide-chart-key">グラフの時間軸・縦軸の目盛りをそろえています。潮位は各観測地点の基準による予測値です。</p>}
          {search.stations.length === 2 && (
            <div className="tide-compare-summary" aria-label="満潮・干潮の見比べ">
              {search.stations.map(result => {
                const name = stations?.find(s => s.station_code === result.code)?.name ?? result.code;
                const events = result.data ? tideEvents(result.data.tide) : [];
                return (
                  <div key={result.code}>
                    <strong>{name}</strong>
                    {result.data ? (
                      <>
                        <p className="tide-summary-high">▲ 満潮：{events.filter(e => e.type === "満潮").map(e => `${e.time} ${e.height}cm`).join(" ／ ") || "記録なし"}</p>
                        <p className="tide-summary-low">▼ 干潮：{events.filter(e => e.type === "干潮").map(e => `${e.time} ${e.height}cm`).join(" ／ ") || "記録なし"}</p>
                      </>
                    ) : <p>データなし</p>}
                  </div>
                );
              })}
            </div>
          )}
          <div className={search.stations.length === 2 ? "tide-results tide-results-compare" : "tide-results"}>
            {search.stations.map(result => result.data ? (
              <ForecastDetails key={result.code} forecast={result.data} domain={domain} />
            ) : (
              <section className="tide-result-card" key={result.code}>
                <h3>{stations?.find(s => s.station_code === result.code)?.name ?? result.code}</h3>
                <p className="tide-error" role="alert">{result.error}</p>
              </section>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
