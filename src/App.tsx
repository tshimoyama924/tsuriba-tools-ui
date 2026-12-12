import { useEffect, useState } from "react";
import { japanDate } from "./japan-date";
import "./App.css";
import { tideEvents } from "./tide-events";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceDot } from "recharts";

interface Station {
  station_code: string;
  name: string;
  office_code: string;
  area_code: string;
  area_name?: string;
  forecast_area_code?: string;
}

interface FishingForecastResponse {
  station: Station;
  date: string;
  tide: {
    hourly_cm: (number | null)[];
    high: { time: string; height_cm: number }[];
    low: { time: string; height_cm: number }[];
    meta: { source: string; year: number; dataVersion: string };
  };
  today: {
    weather: {
      code?: string;
      text_ja?: string;
      icon?: string;
    };
    wind_text?: string;
    wave_text?: string;
    pop: { time: string; value?: number }[];
  };
  weekly: {
    date: string;
    weather: {
      code?: string;
      text_ja?: string;
      icon?: string;
    };
    pop?: number;
    temp_min?: number;
    temp_max?: number;
    reliability?: string;
  }[];
  meta: {
    forecast_source: string;
    forecast_report_datetime?: string;
    weekly_temp_area?: { name: string; code: string };
    used_area_code?: string;
    used_pop_area_code?: string;
  };
}

function getApiBase(): string {
  if (import.meta.env.DEV) return "";
  const env = (import.meta.env.VITE_API_BASE ?? "").trim();
  return (env || "https://api.tsuriba-guide.com").replace(/\/+$/, "");
}

export default function App() {
  const [stations, setStations] = useState<Station[] | null>(null);
  const [stationCode, setStationCode] = useState("");
  const [date, setDate] = useState(() => japanDate());
  const [stationError, setStationError] = useState(false);
  const [stationLoadAttempt, setStationLoadAttempt] = useState(0);
  const [forecast, setForecast] = useState<FishingForecastResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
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

  const fetchForecast = async (st: string, dt: string) => {
    if (!st || !dt) {
      setError("港と日付を選択してください");
      return;
    }
    setLoading(true);
    setError(null);
    setForecast(null);
    const base = getApiBase();
    const url = `${base}/api/v1/fishing-forecast?station_code=${encodeURIComponent(st)}&date=${encodeURIComponent(dt)}`;
    try {
      const res = await fetch(url);
      if (!res.ok) {
        setError(res.status === 404
          ? "この港・日付のデータが見つかりません。港か日付を変えてください。"
          : "データを取得できませんでした。時間をおいて、もう一度検索してください。");
        return;
      }
      const data: FishingForecastResponse = await res.json();
      setForecast(data);
    } catch {
      setError("データを取得できませんでした。通信状況を確認して、もう一度検索してください。");
    } finally {
      setLoading(false);
    }
  };

  const chartData = forecast ? Array.from({ length: 24 }, (_, h) => {
    const height = forecast.tide.hourly_cm[h];
    return {
      x: h,
      label: `${String(h).padStart(2, "0")}:00`,
      height: height !== null ? height : undefined,
    };
  }) : [];

  const events = forecast ? tideEvents(forecast.tide) : [];

  const currentDay = forecast?.weekly.find(w => w.date === forecast.date);

  const hasToday = forecast ? (
    forecast.today.weather.code ||
    forecast.today.wind_text ||
    forecast.today.wave_text ||
    forecast.today.pop.some(p => p.value !== undefined)
  ) : false;


  return (
    <main className="tide-dashboard">
      <h1>潮汐・天気ダッシュボード</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!loading && stations) void fetchForecast(stationCode, date);
        }}
        className="tide-search"
      >
        <label className="tide-field">
          <span>港選択</span>
          <select
            value={stationCode}
            onChange={(e) => setStationCode(e.target.value)}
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
          {loading ? "検索中..." : "検索"}
        </button>
      </form>

      {stationError && (
        <div>
          <p role="alert">港の一覧を取得できませんでした。</p>
          <button type="button" onClick={() => {
            setStationError(false);
            setStationLoadAttempt(attempt => attempt + 1);
          }}>再読み込み</button>
        </div>
      )}
      {error && <p role="alert" className="tide-error">{error}</p>}
      {loading && <p role="status">潮位と天気を読み込み中…</p>}

      {forecast && (
        <>
          <h2>検索結果: {forecast.station.name} ({forecast.date})</h2>

          <h3>満潮・干潮</h3>
          <table style={{ borderCollapse: "collapse", width: "100%", marginBottom: 24 }}>
            <thead>
              <tr>
                <th style={{ border: "1px solid #ccc", padding: 8 }}>種別</th>
                <th style={{ border: "1px solid #ccc", padding: 8 }}>時刻</th>
                <th style={{ border: "1px solid #ccc", padding: 8 }}>潮位(cm)</th>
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

          <h3>潮汐グラフ</h3>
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
              <YAxis />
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

          <h3>天気予報</h3>
          {hasToday ? (
            <div>
              <h4>当日予報</h4>
              <p>天気: {forecast.today.weather.text_ja || "不明"}</p>
              <p>風向・風速: {forecast.today.wind_text || "不明"}</p>
              <p>波: {forecast.today.wave_text || "不明"}</p>
              <p>降水確率: {forecast.today.pop.map(p => `${p.time}: ${p.value !== undefined ? `${p.value}%` : "不明"}`).join(", ")}</p>
            </div>
          ) : currentDay ? (
            <div>
              <h4>週間予報</h4>
              {currentDay && (
                <>
                  <p>天気: {currentDay.weather.text_ja || "不明"}</p>
                  <p>降水確率: {currentDay.pop !== undefined ? `${currentDay.pop}%` : "不明"}</p>
                  <p>気温: {currentDay.temp_min !== undefined && currentDay.temp_max !== undefined ? `${currentDay.temp_min}℃ / ${currentDay.temp_max}℃` : "不明"}</p>
                </>
              )}
            </div>
          ) : (
            <p>該当日の予報はありません</p>
          )}
        </>
      )}
    </main>
  );
}
