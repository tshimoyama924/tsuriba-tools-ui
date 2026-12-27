import { useEffect, useState } from "react";
import { japanDate } from "./japan-date";
import { tideCycleForDate } from "./tide-cycle";
import "./App.css";
import { loadTideResults, sharedTideDomain } from "./tide-comparison";
import { tideEvents } from "./tide-events";
import { describeTemperature, formatPrecipitation, hasDailyForecast } from "./weather-display";
import type { TemperatureForecast } from "./weather-display";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceDot } from "recharts";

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

function ForecastDetails({ forecast, domain }: { forecast: FishingForecastResponse; domain?: [number, number] }) {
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
    <h4>満潮・干潮</h4>
    <table style={{ borderCollapse: "collapse", width: "100%", marginBottom: 24 }}>
      <thead>
        <tr>
          <th scope="col" style={{ border: "1px solid #ccc", padding: 8 }}>種別</th>
          <th scope="col" style={{ border: "1px solid #ccc", padding: 8 }}>時刻</th>
          <th scope="col" style={{ border: "1px solid #ccc", padding: 8 }}>潮位(cm)</th>
        </tr>
      </thead>
      <tbody>
        {events.map((event, idx) => (
          <tr key={`${event.type}-${event.time}-${idx}`}>
            <td style={{ border: "1px solid #ccc", padding: 8 }}>{event.type}</td>
            <td style={{ border: "1px solid #ccc", padding: 8 }}>{event.time}</td>
            <td style={{ border: "1px solid #ccc", padding: 8 }}>{event.height}</td>
          </tr>
        ))}
      </tbody>
    </table>

    <h4>潮汐グラフ</h4>
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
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
        <Line name="潮位" type="monotone" dataKey="height" stroke="#8884d8" dot={false} legendType="line" />
        {events.map((event, idx) => {
          const isHigh = event.type === "満潮";
          const label = `${event.type} ${event.time}：${event.height} cm`;
          return (
            <ReferenceDot key={`${event.type}-${event.time}-${idx}`} x={event.x} y={event.height}
              ifOverflow="extendDomain" shape={({ cx = 0, cy = 0 }) => (
                <g aria-label={label} role="img">
                  <title>{label}</title>
                  {isHigh
                    ? <rect x={cx - 4} y={cy - 4} width={8} height={8} fill="#c62828" />
                    : <circle cx={cx} cy={cy} r={4} fill="#1565c0" />}
                </g>
              )} />
          );
        })}
      </LineChart>
    </ResponsiveContainer>
    <p className="tide-chart-key">線：毎時潮位 ／ ■ 満潮 ／ ● 干潮</p>

    <h4>天気予報</h4>
    {hasToday ? (
      <div>
        <h5>当日予報</h5>
        <p>天気: {forecast.today.weather.text_ja || "不明"}</p>
        <p>風向・風速: {forecast.today.wind_text || "不明"}</p>
        <p>波: {forecast.today.wave_text || "不明"}</p>
        <p>降水確率: {forecast.today.pop.map(p => `${p.time}: ${formatPrecipitation(p.value)}`).join(", ") || "不明"}</p>
      </div>
    ) : currentDay ? (
      <div>
        <h5>週間予報</h5>
        {currentDay && (
          <>
            <p>天気: {currentDay.weather.text_ja || "不明"}</p>
            <p>降水確率: {formatPrecipitation(currentDay.pop)}</p>
          </>
        )}
      </div>
    ) : (
      <p>該当日の予報はありません</p>
    )}
    <p>気温: {temperature.value}{temperature.point && <>（予報地点：{temperature.point}）</>}</p>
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
      <h1>潮汐・天気ダッシュボード</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void searchForecast();
        }}
        className="tide-search"
      >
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
          <h2 id="tide-results-heading">{search.stations.length === 2 ? "2地点の潮汐比較" : "検索結果"}：{search.date}</h2>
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
                        <p>満潮：{events.filter(e => e.type === "満潮").map(e => e.time).join("・") || "記録なし"}</p>
                        <p>干潮：{events.filter(e => e.type === "干潮").map(e => e.time).join("・") || "記録なし"}</p>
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
