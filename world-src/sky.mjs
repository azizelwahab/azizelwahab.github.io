// Time of day and weather. Pure logic: no drawing here, so it can be tested on its own.
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// The looks between which the day moves. Each is placed relative to sunrise (r) and sunset (s), in minutes.
export const PHASES = [['night', (r) => r - 62], ['dawn', (r) => r - 6], ['morning', (r) => r + 105], ['afternoon', (r, s) => (r + s) / 2 + 50], ['golden', (r, s) => s - 62], ['sunset', (r, s) => s - 2], ['night', (r, s) => s + 62]];
export const PHASE_NAMES = { dawn: 'Dawn', morning: 'Morning', afternoon: 'Afternoon', golden: 'Golden hour', sunset: 'Sunset', night: 'Night' };
export const USUAL = { rise: 375, set: 1095 }; // 6:15 and 18:15, used when the real times aren't known

// Which two looks to blend for a minute of the day, how far between them, where the sun is (0 sunrise, 1 sunset), and the name to show
export function dayState(min, rise = USUAL.rise, set = USUAL.set) {
  if (min < rise - 62 && min + 1440 < set + 62) min += 1440; // a sunset after midnight
  const at = PHASES.map(([n, f]) => [n, f(rise, set)]), last = at.length - 1, sun = (min - rise) / (set - rise); let a = 'night', b = 'night', t = 0;
  if (min >= at[0][1] && min < at[last][1]) for (let i = 0; i < last; i++) if (min >= at[i][1] && min < at[i + 1][1]) { a = at[i][0]; b = at[i + 1][0]; t = (min - at[i][1]) / (at[i + 1][1] - at[i][1]); t = t * t * (3 - 2 * t); }
  return { a, b, t, sun, name: t < .5 ? a : b };
}
export const minuteFor = (phase, rise = USUAL.rise, set = USUAL.set) => phase === 'night' ? (set + 150) % 1440 : PHASES.find(([n]) => n === phase)[1](rise, set);
// The clock in any time zone, daylight saving included, because the browser's own time-zone data does the work
export function clock(tz, date = new Date()) { const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: tz || undefined }).formatToParts(date).map((q) => [q.type, q.value])); return { min: +p.hour * 60 + +p.minute, text: `${p.hour}:${p.minute}` }; }

// What each kind of weather does to the world
const W = (cloud, rain, snow, fog, wind, storm = 0) => ({ cloud, rain, snow, fog, wind, storm });
export const WEATHER = { clear: W(0, 0, 0, 0, .12), sunny: W(0, 0, 0, 0, .1), partly: W(.35, 0, 0, 0, .25), cloudy: W(.85, 0, 0, .05, .3), rainy: W(.9, .75, 0, .16, .4), foggy: W(.6, 0, 0, 1, .05), windy: W(.3, 0, 0, 0, 1), snowy: W(.8, 0, .8, .2, .25), storm: W(1, 1, 0, .25, .8, 1) };
export const WEATHER_NAMES = { clear: 'Clear', sunny: 'Sunny', partly: 'Partly cloudy', cloudy: 'Cloudy', rainy: 'Rain', foggy: 'Fog', windy: 'Windy', snowy: 'Snow', storm: 'Thunderstorm' };

// WMO weather codes, as Open-Meteo documents them
export function fromCode(code, cover, kmh) {
  const is = (...a) => a.includes(code); let kind, text, rain, snow, known = true;
  if (code === 0) [kind, text] = ['clear', 'Clear sky']; else if (code === 1) [kind, text] = ['clear', 'Mainly clear']; else if (code === 2) [kind, text] = ['partly', 'Partly cloudy']; else if (code === 3) [kind, text] = ['cloudy', 'Overcast'];
  else if (is(45, 48)) [kind, text] = ['foggy', 'Fog']; else if (is(51, 53, 55, 56, 57)) [kind, text, rain] = ['rainy', 'Drizzle', .35]; else if (is(61, 66, 80)) [kind, text, rain] = ['rainy', 'Light rain', .55]; else if (is(63, 81)) [kind, text, rain] = ['rainy', 'Rain', .8]; else if (is(65, 67, 82)) [kind, text, rain] = ['rainy', 'Heavy rain', 1];
  else if (is(71, 77, 85)) [kind, text, snow] = ['snowy', 'Light snow', .5]; else if (is(73)) [kind, text, snow] = ['snowy', 'Snow', .8]; else if (is(75, 86)) [kind, text, snow] = ['snowy', 'Heavy snow', 1]; else if (is(95, 96, 97, 99)) [kind, text] = ['storm', 'Thunderstorm'];
  else { known = false; kind = cover > 70 ? 'cloudy' : cover > 30 ? 'partly' : 'clear'; text = `${WEATHER_NAMES[kind]} (from cloud cover)`; } // a code we don't know: go by the cloud cover, and say so
  const look = { ...WEATHER[kind], wind: clamp(kmh / 45, .05, 1) }; if (rain) look.rain = rain; if (snow) look.snow = snow; if (kind === 'clear' || kind === 'partly' || kind === 'cloudy') look.cloud = clamp(cover / 100, 0, 1) * .9; if (kmh > 38 && (kind === 'clear' || kind === 'partly')) { kind = 'windy'; text += ', windy'; } return { kind, text, look, known };
}

export class SkyError extends Error { constructor(kind, message) { super(message); this.kind = kind; } }
const num = (v) => typeof v === 'number' && Number.isFinite(v);
async function get(url, ms = 8000) {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) throw new SkyError('offline', 'You’re offline.'); const c = new AbortController(), t = setTimeout(() => c.abort(), ms); let r;
  try { r = await fetch(url, { signal: c.signal, credentials: 'omit', referrerPolicy: 'no-referrer' }); } catch { throw c.signal.aborted ? new SkyError('timeout', 'The weather service took too long to answer.') : new SkyError('network', 'The weather service can’t be reached.'); } finally { clearTimeout(t); }
  if (r.status === 429) throw new SkyError('limit', 'The weather service is busy. Try again in a few minutes.'); if (!r.ok) throw new SkyError('http', `The weather service answered with an error (${r.status}).`);
  try { return await r.json(); } catch { throw new SkyError('bad', 'The weather service sent something unreadable.'); }
}
// Coordinates are rounded to about a kilometre before they leave the browser, and are never stored.
export async function fetchWeather(lat, lon, ms) {
  const q = new URLSearchParams({ latitude: lat.toFixed(2), longitude: lon.toFixed(2), current: 'temperature_2m,weather_code,cloud_cover,wind_speed_10m,is_day', daily: 'sunrise,sunset', forecast_days: '1', timezone: 'auto' }), d = await get('https://api.open-meteo.com/v1/forecast?' + q, ms), c = d?.current;
  if (!c || !num(c.temperature_2m) || !num(c.weather_code) || !num(c.cloud_cover) || !num(c.wind_speed_10m) || Math.abs(c.temperature_2m) > 75 || c.cloud_cover < 0 || c.cloud_cover > 100 || c.wind_speed_10m < 0) throw new SkyError('bad', 'The weather service sent incomplete data.');
  const hm = (s) => { const m = /T(\d\d):(\d\d)/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; }, rise = hm(d.daily?.sunrise?.[0]), set = hm(d.daily?.sunset?.[0]); let [r, s] = [rise, set]; if (rise !== null && set !== null) { if (s < r) s += 1440; if (s - r < 120 || s - r > 1320) [r, s] = c.is_day ? [-120, 1560] : [null, null]; } const dark = rise !== null && set !== null && r === null; let tz = d.timezone; try { clock(tz); } catch { tz = null; }
  return { temp: Math.round(c.temperature_2m), wind: Math.round(c.wind_speed_10m), cover: c.cloud_cover, ...fromCode(c.weather_code, c.cloud_cover, c.wind_speed_10m), code: c.weather_code, tz, rise: rise === null || set === null ? null : r, set: rise === null || set === null ? null : s, dark, at: Date.now() };
}
export async function findCity(name) {
  name = name.trim().slice(0, 80); if (name.length < 2) throw new SkyError('city', 'Type at least two letters of a city.'); const d = await get('https://geocoding-api.open-meteo.com/v1/search?' + new URLSearchParams({ name, count: '5', language: 'en' })), list = (Array.isArray(d?.results) ? d.results : []).filter((r) => num(r.latitude) && num(r.longitude) && typeof r.name === 'string');
  if (!list.length) throw new SkyError('city', `No city called “${name}” was found.`); return list.map((r) => ({ name: r.name, full: [r.name, r.admin1 !== r.name && r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude, tz: r.timezone }));
}
// A place for the weather without asking: the main city of the browser's time zone (Asia/Karachi -> Karachi).
// Nothing about the visitor leaves the browser except that city's name. Returns null for zones like UTC.
export function zoneCity(tz) { if (typeof tz !== 'string' || !tz.includes('/') || /^(Etc|SystemV|US|Canada)\//.test(tz)) return null; const n = tz.split('/').pop().replace(/_/g, ' ').trim(); return n.length >= 2 ? n : null; }
export async function guessPlace(tz) { const name = zoneCity(tz); if (!name) return null; const list = await findCity(name), hit = list.find((r) => r.tz === tz) || list.find((r) => r.name.toLowerCase() === name.toLowerCase()); return hit ? { ...hit, tz: hit.tz || tz, zone: true } : null; }
export const locate = () => new Promise((ok, no) => { if (!navigator.geolocation) return no(new SkyError('geo', 'This browser can’t share a location.')); navigator.geolocation.getCurrentPosition((p) => ok({ lat: p.coords.latitude, lon: p.coords.longitude }), (e) => no(new SkyError(e.code === 1 ? 'denied' : 'geo', e.code === 1 ? 'Location wasn’t shared. You can type a city instead.' : 'Your location couldn’t be found. You can type a city instead.')), { enableHighAccuracy: false, timeout: 12000, maximumAge: 600000 }); });
