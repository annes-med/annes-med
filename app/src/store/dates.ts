const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
export const DAY_LETTERS = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];
const MONTHS = ['جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان', 'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

// Days are local YYYY-MM-DD keys, which also compare in date order.
const pad = (n: number) => String(n).padStart(2, '0');
const toKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
};

export const todayKey = () => toKey(new Date());
export const keyOf = toKey;
/** 0 for Sunday. */
export const dayIndex = (key: string) => parse(key).getDay();

export function addDays(key: string, n: number) {
  const d = parse(key);
  d.setDate(d.getDate() + n);
  return toKey(d);
}

/** Same day in another month, or that month's last day. */
export function addMonths(key: string, n: number) {
  const d = parse(key);
  const last = new Date(d.getFullYear(), d.getMonth() + n + 1, 0, 12);
  return toKey(new Date(last.getFullYear(), last.getMonth(), Math.min(d.getDate(), last.getDate()), 12));
}

export const dayNumber = (key: string) => Number(key.slice(8));
export const dayName = (key: string) => DAYS[parse(key).getDay()];
export const monthName = (key: string) => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(0, 4)}`;
export const fullDate = (key: string) => `${dayName(key)} ${dayNumber(key)} ${MONTHS[Number(key.slice(5, 7)) - 1]}`;

export const shortDate = (key: string) => `${dayNumber(key)} ${MONTHS[Number(key.slice(5, 7)) - 1]}`;

/** The seven days, from Sunday, around `key`. */
export function weekOf(key: string) {
  const first = addDays(key, -parse(key).getDay());
  return Array.from({ length: 7 }, (_, i) => addDays(first, i));
}

/** The day of a moment, in words. */
export function dayOfTime(at: number) {
  const key = toKey(new Date(at));
  return key === todayKey() ? 'اليوم' : key === addDays(todayKey(), -1) ? 'البارح' : shortDate(key);
}

/** The day in the words one would use: today, tomorrow, or its name and date. */
export const nearDay = (key: string) => (key === todayKey() ? 'اليوم' : key === addDays(todayKey(), 1) ? 'غدوة' : fullDate(key));
export const MONTH_NAMES = MONTHS;

/** Weeks, from Sunday, that cover the month of `key`. */
export function monthGrid(key: string): string[][] {
  const first = `${key.slice(0, 8)}01`;
  let day = addDays(first, -parse(first).getDay());
  const weeks: string[][] = [];
  do {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)));
    day = addDays(day, 7);
  } while (day.slice(0, 7) === key.slice(0, 7));
  return weeks;
}

export function dateAt(key: string, time: string) {
  const [y, m, d] = key.split('-').map(Number);
  const [h, min] = time.split(':').map(Number);
  return new Date(y, m - 1, d, h, min);
}
