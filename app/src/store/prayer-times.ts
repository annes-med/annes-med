import { CalculationParameters, Coordinates, PrayerTimes } from 'adhan';

import { addDays, dateAt } from './dates';
import { WILAYAS } from './wilayas';

export const PRAYERS = [
  { id: 'fajr', name: 'الفجر' },
  { id: 'sunrise', name: 'الشروق' },
  { id: 'dhuhr', name: 'الظهر' },
  { id: 'asr', name: 'العصر' },
  { id: 'maghrib', name: 'المغرب' },
  { id: 'isha', name: 'العشاء' },
] as const;
export type PrayerId = (typeof PRAYERS)[number]['id'];
export type Prayer = { id: PrayerId; name: string; at: Date };

/** The angles used by Algeria's Ministry of Religious Affairs. */
const FAJR = 18;
const ISHA = 17;

export function prayersOn(day: string, wilaya: number): Prayer[] {
  const [, lat, lon] = WILAYAS[wilaya];
  const times = new PrayerTimes(new Coordinates(lat, lon), dateAt(day, '12:00'), new CalculationParameters('Other', FAJR, ISHA));
  return PRAYERS.map(({ id, name }) => ({ id, name, at: times[id] }));
}

/** The prayers of several days, without sunrise. */
export const prayersFrom = (day: string, count: number, wilaya: number) =>
  Array.from({ length: count }, (_, i) => prayersOn(addDays(day, i), wilaya)).flatMap((list) => list.filter((t) => t.id !== 'sunrise'));

/** HH:MM on Algerian clocks, which are one hour ahead of UTC all year. */
export const prayerClock = (at: Date) => new Date(at.getTime() + 3_600_000).toISOString().slice(11, 16);

const some = (n: number, one: string, two: string, few: string, many: string) => (n === 1 ? one : n === 2 ? two : `${n} ${n <= 10 ? few : many}`);

export function untilText(at: Date, now: Date) {
  const minutes = Math.max(1, Math.ceil((at.getTime() - now.getTime()) / 60_000));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `بعد ${[h && some(h, 'ساعة', 'ساعتين', 'سوايع', 'ساعة'), m && some(m, 'دقيقة', 'دقيقتين', 'دقايق', 'دقيقة')].filter(Boolean).join(' و ')}`;
}
