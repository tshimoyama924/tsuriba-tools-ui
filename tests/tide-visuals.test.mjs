import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
let server;
let App;
let ForecastDetails;
before(async () => {
  server = await createServer({ server: { middlewareMode: true }, appType: 'custom' });
  ({ default: App, ForecastDetails } = await server.ssrLoadModule('/src/App.tsx'));
});
after(async () => { await server?.close(); });
const fixture = {
  station: { station_code: 'TK', name: '東京' },
  date: '2026-12-19',
  tide: { hourly_cm: Array(24).fill(100), high: [{ time: '00:03', height_cm: 132 }, {time:'12:00',height_cm:164}], low: [{time:'05:43',height_cm:96}, {time:'19:28',height_cm:58}] },
  today: { weather: { text_ja: 'くもり' }, wind_text: '北の風', wave_text:'0.5メートル', pop: [{time:'06:00',value:0}] },
  weekly: [],
  temperature: {area:{name:'東京',code:'44132'},temp_min:8,temp_max:14},
  meta: {forecast_report_datetime:'2026-12-18T17:00:00+09:00'}
};
test('search form retains both stations and date tools plus tide-cycle notice', () => {
  const html = renderToStaticMarkup(createElement(App));
  for (const word of ['地点1（必須）','地点2（比較する場合）','日付（日本時間）','今日','明日','選択日の潮回り','国立天文台','海上保安庁']) assert.ok(html.includes(word),word);
});
test('detail cards retain all exact event times, heights and weather information', () => {
  const html = renderToStaticMarkup(createElement(ForecastDetails,{forecast:fixture,domain:[0,200]}));
  for (const word of ['00:03','132 cm','12:00','164 cm','05:43','96 cm','19:28','58 cm','▲ 満潮','▼ 干潮','くもり','北の風','0.5メートル','0%','最低 8℃ / 最高 14℃','予報地点：東京','予報発表：','気象庁の天気予報']) assert.ok(html.includes(word),word);
});
test('detail cards distinguish unavailable events, weather and temperature', () => {
  const forecast = {...fixture,tide:{hourly_cm:Array(24).fill(null),high:[],low:[]},today:{weather:{},pop:[]},temperature:null,weekly:[]};
  const html = renderToStaticMarkup(createElement(ForecastDetails,{forecast}));
  assert.equal((html.match(/記録なし/g)||[]).length,2);
  assert.ok(html.includes('該当日の予報はありません'));
  assert.ok(html.includes('気温の予報なし'));
});
