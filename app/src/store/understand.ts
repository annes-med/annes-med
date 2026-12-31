import { addDays, addMonths, dateAt, dayIndex, keyOf, nearDay } from './dates';
import type { PrayerId } from './prayer-times';

/** What a sentence says about when, and what is left of it as the title. */
export type Understood = { title: string; date?: string; time?: string; daily: boolean; remind: boolean };
/** What was understood, in a few words; empty when the sentence says nothing about when. */
export const whenText = (u: Pick<Understood, 'daily' | 'date' | 'time' | 'remind'>) => [u.daily ? 'كل يوم' : u.date && nearDay(u.date), u.time, u.remind && 'مع تنبيه'].filter(Boolean).join('، ');

type Options = { now?: Date; /** The day on the screen, which a sentence without a day belongs to. */ day?: string; /** HH:MM of a prayer, for "بعد المغرب". */ prayer?: (day: string, id: PrayerId) => string | undefined };

/** One spelling for the many ways a word is written. */
export const plain = (word: string) =>
  word
    .replace(/[\u064B-\u0652\u0640\u200E\u200F]/g, '')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/^[«"'(،,.]+|[؟?!،,.:؛»"')]+$/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة$/, 'ه');

const table = <T,>(...rows: [T, string][]) => new Map(rows.flatMap(([value, words]) => words.split(' ').map((w) => [plain(w), value] as const)));

const REMIND = new Set('فكرني فكريني ذكرني ذكريني نبهني نبهيني نوضني نوضيني'.split(' '));
const ADD = new Set('زيد زيدلي زيدي سجل سجلي سجللي حط حطلي ضيف ضيفلي دير ديرلي'.split(' '));
export const DAYS = table<number>(
  [0, 'الأحد لحد الحد أحد'],
  [1, 'الاثنين الإثنين لثنين لاثنين التنين لتنين اثنين'],
  [2, 'الثلاثاء الثلاثا الثلاث لثلاثا لتلاتا التلاتا التلات لتلات ثلاثاء'],
  [3, 'الأربعاء الأربعا لاربعا لربعا الربعا لربع أربعاء'],
  [4, 'الخميس لخميس خميس'],
  [5, 'الجمعة لجمعة جمعة'],
  [6, 'السبت السبث سبت'],
);
const MONTHS = table<number>(
  [1, 'جانفي يناير'], [2, 'فيفري فبراير'], [3, 'مارس'], [4, 'أفريل أبريل'], [5, 'ماي مايو'], [6, 'جوان يونيو'],
  [7, 'جويلية يوليو'], [8, 'أوت أغسطس'], [9, 'سبتمبر'], [10, 'أكتوبر'], [11, 'نوفمبر'], [12, 'ديسمبر'],
);
export const NUMBERS = table<number>(
  [1, 'الوحدة لوحدة وحدة واحدة الواحدة'], [2, 'الزوج زوج الثنين اثنين الثانية جوج'], [3, 'الثلاثة ثلاثة تلاتة التلاتة الثالثة'], [4, 'الربعة ربعة أربعة الأربعة الرابعة'],
  [5, 'الخمسة خمسة الخامسة'], [6, 'الستة ستة السادسة'], [7, 'السبعة سبعة السابعة'], [8, 'الثمنية ثمنية الثمانية ثمانية الثامنة تمنية التمنية'],
  [9, 'التسعة تسعة التاسعة تسعود'], [10, 'العشرة عشرة العاشرة'], [11, 'الحداش حداش الحادية'], [12, 'الثناش ثناش اثناش الاثناش طناش الطناش'],
  [15, 'ربعطاش خمسطاش'], [20, 'عشرين'], [25, 'خمسة وعشرين'], [30, 'ثلاثين'], [45, 'خمسة واربعين'],
);
type Part = 'am' | 'noon' | 'pm' | 'night';
const PARTS = table<Part>([
  'am', 'الصباح صباح صباحا الصبح بكري'], ['noon', 'القايلة لقايلة'], ['pm', 'العشية لعشية عشية العشوية مساء المساء مساءا'], ['night', 'الليل ليل ليلا الليلة بالليل فالليل',
]);
const PRAYERS = table<PrayerId>(['fajr', 'الفجر لفجر'], ['dhuhr', 'الظهر الظهور'], ['asr', 'العصر لعصر'], ['maghrib', 'المغرب لمغرب'], ['isha', 'العشاء العشا لعشا']);
const AT = new Set('على علي ع عا مع الساعه ساعه للساعه لساعه'.split(' '));
const OF = new Set('تاع نتاع متاع في ف من ديال'.split(' '));
const DAY = new Set('نهار يوم ليوم'.split(' '));
const NEXT = new Set('الجاي جاي الجايه جايه القادم المقبل القادمه المقبله لجاي لجايه'.split(' '));
const MINUTES = new Set('دقيقه دقايق دقائق'.split(' '));
const DAILY = new Set('يوميا'.split(' '));
/** "على 3 كيلو" is not an hour. */
const UNITS = new Set('دقيقه دقايق دقائق كيلو كيلوات الف الاف دينار دج دورو مليون مليونت ايام يوم اشهر شهر مرات ناس صفحات صفحه حبات حبه بالميه سوايع ساعات'.split(' '));

const two = (n: number) => String(n).padStart(2, '0');
const pace = (h: number, m: number) => `${two(h)}:${two(m)}`;

export function understand(text: string, today: string, { now = new Date(), day = today, prayer }: Options = {}): Understood {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const w = words.map(plain);
  const used = new Set<number>();
  const use = (from: number, count = 1) => {
    for (let i = from; i < from + count; i++) used.add(i);
  };
  /** Words like "تاع" and "في" that led to what was just understood. */
  const useBefore = (i: number, lead: Set<string>) => {
    if (i > 0 && !used.has(i - 1) && lead.has(w[i - 1])) use(i - 1);
  };
  /** A word, or the same one with "ف", "ل" or "ب" stuck to it. */
  const find = <T,>(map: Map<string, T>, word = '') => map.get(word) ?? (/^[فلبع]ال/.test(word) ? map.get(word.slice(1)) : undefined);
  const number = (word = '') => (/^\d{1,2}$/.test(word) ? Number(word) : NUMBERS.get(word) ?? (/^[فع]ال/.test(word) ? NUMBERS.get(word.slice(1)) : undefined));

  let remind = false;
  let daily = false;
  let date: string | undefined;
  let hour: number | undefined;
  let minute = 0;
  let part: Part | undefined;
  let exact: Date | undefined;
  let time: string | undefined;

  // "فكرني باش …", "زيدلي مهمة …"
  for (let i = 0; i < Math.min(w.length, 4); i++) {
    if (REMIND.has(w[i])) {
      remind = true;
      if (!w[i].startsWith('نوض')) use(i);
    } else if (ADD.has(w[i]) && /^(مهمه|تنبيه|تذكير)$/.test(w[i + 1] ?? '')) {
      remind ||= w[i + 1] !== 'مهمه';
      use(i, 2);
    }
  }

  for (let i = 0; i < w.length; i++) {
    if (used.has(i)) continue;
    const [a, b = '', c = ''] = [w[i], w[i + 1], w[i + 2]];

    // Every day
    if (DAILY.has(a)) (daily = true), use(i);
    else if (a === 'كل' && (b === 'يوم' || b === 'نهار')) (daily = true), use(i, 2);
    else if (a === 'كل' && ['صباح', 'عشيه', 'ليله', 'ليل'].includes(b)) (daily = true), (part = b === 'صباح' ? 'am' : b === 'عشيه' ? 'pm' : 'night'), use(i, 2);
    // From now: "بعد نص ساعة", "بعد 10 دقايق", "بعد 3 أيام"
    else if (a === 'بعد' || a === 'من' || a === 'مور') {
      const n = number(b);
      const later = (m: number, count: number) => (exact = new Date(now.getTime() + m * 60_000)) && use(i, count);
      if (/^(نص|نصف)$/.test(b) && /^ساعه/.test(c)) later(30, 3);
      else if (b === 'ربع' && /^ساعه/.test(c)) later(15, 3);
      else if (b === 'ساعه') w[i + 2] === 'ونص' ? later(90, 3) : later(60, 2);
      else if (b === 'ساعتين') later(120, 2);
      else if (n !== undefined && /^(ساعات|سوايع|ساعه)$/.test(c)) later(n * 60, 3);
      else if (n !== undefined && MINUTES.has(c)) later(n, 3);
      else if (b === 'يومين') (date = addDays(today, 2)), use(i, 2);
      else if (n !== undefined && /^(ايام|يوم)$/.test(c)) (date = addDays(today, n)), use(i, 3);
      else if (/^(سمانه|اسبوع|جمعه)$/.test(b)) (date = addDays(today, 7)), use(i, 2);
      else if (b === 'شهر') (date = addMonths(today, 1)), use(i, 2);
      else if (/^(غدوه|غدوا|غدا|بكره)$/.test(b)) (date = addDays(today, 2)), use(i, 2);
    }
    // Days
    else if (/^(اليوم|ليوم|لنهار)$/.test(a) && !DAY.has(w[i - 1] ?? '')) (date = today), use(i);
    else if (/^(غدوه|غدوا|غدا|بكره|لغدوه)$/.test(a)) (date = addDays(today, w[i - 1] === 'غير' ? 2 : 1)), use(i), useBefore(i, new Set(['غير', 'نهار', 'تاع']));
    else if (/^(السمانه|الاسبوع)$/.test(a) && NEXT.has(b)) (date = addDays(today, 7)), use(i, 2), useBefore(i, OF);
    else if (/^\d{1,2}$/.test(a) && MONTHS.has(b)) {
      const day = (year: number) => `${year}-${two(MONTHS.get(b)!)}-${two(Number(a))}`;
      const year = Number(today.slice(0, 4));
      const found = day(year) < today ? day(year + 1) : day(year);
      if (addDays(found, 0) === found) (date = found), use(i, 2), useBefore(i, DAY), useBefore(i, OF);
    } else if (/^(نهار|يوم)$/.test(a) && /^\d{1,2}$/.test(b) && !UNITS.has(c) && !MONTHS.has(c)) {
      // "نهار 12": the next day with that number
      for (let k = 0; k < 62; k++) if (Number(addDays(today, k).slice(8)) === Number(b)) { date = addDays(today, k); use(i, 2); useBefore(i, OF); break; }
    } else if (find(DAYS, a) !== undefined && !(NUMBERS.has(a) && AT.has(w[i - 1] ?? ''))) {
      const ahead = (find(DAYS, a)! - dayIndex(today) + 7) % 7 || 7;
      const named = /^(صلاه|لصلاه|كل)$/.test(w[i - 1] ?? '');
      // "الثلاث", "اثنين" may be counts: only a day when it is said as one
      if (/^ال|^ل|^[فع]ال/.test(a) || DAY.has(w[i - 1] ?? '')) {
        date = addDays(today, ahead);
        if (!named) {
          use(i, NEXT.has(b) ? 2 : 1);
          if (DAY.has(w[i - 1] ?? '')) use(i - 1), useBefore(i - 1, OF);
          else useBefore(i, OF);
        }
      }
    }
    // "بعد المغرب" is caught below; the parts of the day here
    else if (a === 'الليله' && date === undefined) (date = today), (part = 'night'), use(i);
    // "الصباح على 8", and "على 8 غدوة الصباح"
    else if (find(PARTS, a) && ((hour === undefined && AT.has(b) && (number(c) !== undefined || /^\d{1,2}[:hH]/.test(c) || AT.has(c))) || (hour !== undefined && part === undefined && used.has(i - 1))))
      (part = find(PARTS, a)), use(i), useBefore(i, OF);

    if (used.has(i) || hour !== undefined) continue;

    // The hour: 17:30, 5h30, "على 5 ونص", "الساعة الخمسة"
    const clock = a.match(/^(?:ع|عل|على)?(\d{1,2})[:hH](\d{2})?$/);
    const stuck = a.match(/^(?:ع|عل|علي)(\d{1,2})$/);
    let next = i + 1;
    if (clock && Number(clock[1]) < 24 && Number(clock[2] ?? 0) < 60) {
      hour = Number(clock[1]);
      minute = Number(clock[2] ?? 0);
      use(i);
      useBefore(i, AT);
      useBefore(i - 1, AT);
    } else if (stuck && Number(stuck[1]) < 24) {
      hour = Number(stuck[1]);
      use(i);
    } else {
      const led = AT.has(a) || /^(الساعه|للساعه)$/.test(a);
      let at = led ? i + 1 : i;
      if (led && AT.has(w[at] ?? '')) at++; // "على الساعة"
      const n = number(w[at]);
      const said = led || /^عال/.test(a) || (PARTS.has(w[at + 1] ?? '') && /\d/.test(a)) || (OF.has(w[at + 1] ?? '') && PARTS.has(w[at + 2] ?? '') && /\d/.test(a));
      if (n === undefined || n > 23 || !said || UNITS.has(w[at + 1] ?? '')) continue;
      hour = n;
      use(i, at - i + 1);
      next = at + 1;
    }
    // "ونص", "و نص", "غير ربع", "و 20"
    let at = next;
    const sign = /^(غير|الا|قل)$/.test(w[at] ?? '') ? -1 : 1;
    let bit = w[at] ?? '';
    if (sign < 0 || bit === 'و') bit = w[++at] ?? '';
    else if (/^و./.test(bit)) bit = bit.slice(1);
    else bit = '';
    const more = /^(نص|نصف)$/.test(bit) ? 30 : /^(ربع|الربع)$/.test(bit) ? 15 : /^(ثلث|تلت)$/.test(bit) ? 20 : /^\d{1,2}$/.test(bit) ? Number(bit) : /^(قسم|قسمين)$/.test(bit) ? (bit === 'قسم' ? 5 : 10) : undefined;
    if (more !== undefined && more < 60) {
      if (sign > 0) minute = more;
      else (hour = (hour + 23) % 24), (minute = 60 - more);
      use(next, at - next + 1);
      if (MINUTES.has(w[at + 1] ?? '')) use(at + 1);
    }
    while (used.has(next)) next++;
    // "تاع الصباح"
    const p = OF.has(w[next] ?? '') ? next + 1 : next;
    if (w[next] === 'بعد' && w[next + 1] === 'الظهر') (part = 'noon'), use(next, 2);
    const found = find(PARTS, w[p]) ?? (w[p] === 'الظهر' ? 'noon' : undefined);
    if (found) {
      part = found;
      if (/^الليله$/.test(w[p])) date ??= today;
      use(next, p - next + 1);
    }
  }

  // "بعد المغرب", when no hour was said. The words stay in the title.
  if (hour === undefined && !exact && prayer) {
    const i = w.findIndex((word, k) => k > 0 && find(PRAYERS, word) && /^(بعد|قبل|مع|مور|على|علي|كي|وقت|لصلاه|صلاه)$/.test(w[k - 1]));
    const at = i > 0 ? prayer(date ?? day, find(PRAYERS, w[i])!) : undefined;
    if (at) {
      const before = w[i - 1] === 'قبل' || w[i - 2] === 'قبل';
      const after = /^(بعد|مور)$/.test(w[i - 1]) || /^(بعد|مور)$/.test(w[i - 2] ?? '');
      const moment = new Date(dateAt(date ?? day, at).getTime() + (before ? -20 : after ? 20 : 0) * 60_000);
      time = pace(moment.getHours(), moment.getMinutes());
      if (date === undefined && !daily && day === today && moment <= now) date = addDays(today, 1);
    }
  }

  if (exact) {
    date = keyOf(exact);
    time = pace(exact.getHours(), exact.getMinutes());
    remind = true; // nobody counts minutes for nothing
  } else if (hour !== undefined) {
    let h = hour;
    if (h >= 1 && h <= 12) {
      const half = h % 12;
      const future = (x: number) => dateAt(date ?? day, pace(x, minute)) > now;
      const usual = h === 12 ? 12 : h < 7 ? h + 12 : h;
      if (part === 'am') h = half;
      else if (part === 'noon') h = h >= 10 ? h : h + 12;
      else if (part === 'pm') h = half + 12;
      else if (part === 'night') h = h === 12 ? 0 : h < 5 ? h : h + 12;
      else if (!daily && (date ?? day) === today && !future(usual) && usual < 12 && future(usual + 12)) h = usual + 12;
      else h = usual;
    }
    time = pace(h, minute);
    const night = part === 'night' && h < 5; // the small hours belong to the next day
    if (night && date === today) date = addDays(today, 1);
    if (date === undefined && !daily && day === today && dateAt(today, time) <= now) date = addDays(today, 1);
  }

  const left = words.filter((_, i) => !used.has(i));
  // What was joined to a word that is gone
  while (left.length > 1 && /^(باش|بلي|بلى|انو|بانو|ب|و|في|ف|تاع|على|ليا)$/.test(plain(left[0]))) left.shift();
  while (left.length > 1 && /^(في|ف|تاع|على|علي|و|مع|من|باش)$/.test(plain(left[left.length - 1]))) left.pop();
  const title = left.join(' ').replace(/\s+([،,.؟!])/g, '$1').replace(/^[،,.\s]+|[،,.\s]+$/g, '');
  return { title: title || text.trim(), date, time, daily, remind: remind && time !== undefined };
}
