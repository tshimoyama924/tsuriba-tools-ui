export type WindForecast = { status: 'available'|'outside_horizon'|'unavailable'|'busy'|'stale'|'invalid_data'|'no_data'; area_code:string|null; area_name:string|null; source_url:string; issued_at:string|null; valid_until:string|null; info_type:string|null; slots:{start_at:string;end_at:string;direction:string|null;min_m_s:number|null;max_m_s:number|null;status:'available'|'missing'}[] };
export function windRows(forecast:WindForecast,now=Date.now()) {
  if(!forecast.valid_until||!Number.isFinite(Date.parse(forecast.valid_until))||now>=Date.parse(forecast.valid_until))return [];
  return forecast.slots.filter(s=>Date.parse(s.end_at)>now).map(s=>({key:s.start_at,time:`${s.start_at.slice(11,16)}〜${s.end_at.endsWith('T00:00:00+09:00')?'24:00':s.end_at.slice(11,16)}`,direction:s.status==='missing'?'—':s.direction??'風向なし',speed:s.status==='missing'||s.min_m_s===null?'欠測':s.max_m_s===null?`${s.min_m_s}以上`: `${s.min_m_s}〜${s.max_m_s}`}));
}
export function windUnavailableText(status:WindForecast['status']|undefined) {
  switch(status){case 'outside_horizon':return '当日と翌日の予報のみ対象です。';case 'busy':return '風予報の取得が混み合っています。';case 'stale':return '予報が更新されていません。';case 'invalid_data':return '予報データの形式を確認できません。';case 'no_data':return '対象時間の予報データがありません。';default:return '風予報を取得できませんでした。';}
}
