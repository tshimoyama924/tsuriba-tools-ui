export interface TideReading {
  time: string;
  height_cm: number;
}

export function tideEvents(tide: { high: TideReading[]; low: TideReading[] }) {
  return ([["満潮", tide.high], ["干潮", tide.low]] as const).flatMap(([type, readings]) =>
    readings.flatMap(({ time, height_cm: height }) => {
      if (!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time) || !Number.isFinite(height)) return [];
      const [hour, minute] = time.split(":").map(Number);
      return [{ type, time, height, x: hour + minute / 60 }];
    }),
  ).sort((a, b) => a.x - b.x);
}
