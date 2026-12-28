// New-moon dates in JST (中央標準時), not UTC or rounded mean lunar age.
// Sources: NAOJ 暦要項 朔弦望 2025/2026/2027:
// https://eco.mtk.nao.ac.jp/koyomi/yoko/2025/rekiyou253.html
// https://eco.mtk.nao.ac.jp/koyomi/yoko/2026/rekiyou263.html
// https://eco.mtk.nao.ac.jp/koyomi/yoko/2027/rekiyou273.html
// Calendar reference: Japan Coast Guard, 仙崎海上保安部 海の安全ガイドブック 2026 (潮の説明):
// https://www.kaiho.mlit.go.jp/07kanku/senzaki/03_oyakudachi/pdf/guidebook2026.pdf
// This is a conventional old-calendar-day label for planning, not the local predicted tidal range.
const newMoonsJst = [
  "2025-12-20",
  "2026-01-19", "2026-02-17", "2026-03-19", "2026-04-17", "2026-05-17", "2026-06-15",
  "2026-07-14", "2026-08-13", "2026-09-11", "2026-10-11", "2026-11-09", "2026-12-09",
  "2027-01-08", "2027-02-07", "2027-03-08", "2027-04-07", "2027-05-06", "2027-06-05",
  "2027-07-04", "2027-08-02", "2027-09-01", "2027-09-30", "2027-10-29", "2027-11-28", "2027-12-28",
] as const;

export type TideCycle = "大潮" | "中潮" | "小潮" | "長潮" | "若潮";
const DAYS_MS = 86400000;

// Convert already-JST date strings to UTC midnight only for civil-calendar arithmetic.
// No dependence on device time zone. Return null for invalid/unverified dates.
export function lunarCalendarDay(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < "2026-01-01" || date > "2027-12-31") return null;
  const target = Date.parse(date + "T00:00:00Z");
  if (!Number.isFinite(target) || new Date(target).toISOString().slice(0, 10) !== date) return null;
  const newMoon = [...newMoonsJst].reverse().find(day => day <= date);
  if (!newMoon) return null;
  const day = (target - Date.parse(newMoon + "T00:00:00Z")) / DAYS_MS + 1;
  return day >= 1 && day <= 30 ? day : null;
}

export function tideCycleForDate(date: string): TideCycle | null {
  const day = lunarCalendarDay(date);
  if (day === null) return null;
  if (day <= 2 || (day >= 14 && day <= 17) || day >= 29) return "大潮";
  if ((day >= 7 && day <= 9) || (day >= 22 && day <= 24)) return "小潮";
  if (day === 10 || day === 25) return "長潮";
  if (day === 11 || day === 26) return "若潮";
  return "中潮";
}
