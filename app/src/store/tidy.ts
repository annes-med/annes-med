import { DAYS, NUMBERS, plain } from './understand';

/** Sounds and words said while thinking. */
const FILLER = /^(ا+ه+|ا*م{2,}|ه+م+|ا+ي+ه+|يعني|ياخي|زعما)$/;
/** Said before getting to the point. */
const OPENING = new Set('شوف شوفي اسمع ايوا ايا هيا وي الو باهي بون دونك المهم صحا اوك'.split(' '));
/** Said when done. */
const CLOSING = new Set('وخلاص وصاي وصافي صافي هاذا هاذاك'.split(' '));
/** Saying these twice means something: "شوية شوية". */
const TWICE = new Set('شويه وحده زوج مره حبه واحد'.split(' '));
const NO = new Set('لا لالا قصدي نقصد'.split(' '));

type Word = { word: string; key: string };

const isDay = (key = '') => /^(غدوه|غدوا|غدا|بكره|اليوم|ليوم|الليله)$/.test(key) || (/^ال|^ل/.test(key) && DAYS.has(key) && !NUMBERS.has(key));
const isNumber = (key = '') => /^\d+([:.,]\d+)?$/.test(key) || NUMBERS.has(key);
/** "وزوج": the number with "and" stuck to it. */
const isAndNumber = (key = '') => !isNumber(key) && key.startsWith('و') && isNumber(key.slice(1));

/** How many words from `i` name a day: "بعد غدوة" is two. */
function dayLength(list: Word[], i: number) {
  if (/^(بعد|نهار|يوم)$/.test(list[i]?.key ?? '') && isDay(list[i + 1]?.key)) return 2;
  return isDay(list[i]?.key) ? 1 : 0;
}

/** "غدوة، لا، بعد غدوة" is "بعد غدوة", and "زوج كيلو، لا، ثلاثة كيلو" is "ثلاثة كيلو". */
function correct(list: Word[]): Word[] {
  for (let i = 1; i < list.length - 1; i++) {
    if (!NO.has(list[i].key)) continue;
    let after = i + 1;
    while (NO.has(list[after]?.key)) after++;

    if (dayLength(list, after)) {
      for (let k = i - 1; k >= Math.max(0, i - 3); k--) {
        if (!isDay(list[k].key)) continue;
        if (NO.has(list[k - 1]?.key)) break; // "لا اليوم لا غدوة" is neither, not a change of mind
        const from = k > 0 && dayLength(list, k - 1) === 2 ? k - 1 : k;
        return correct([...list.slice(0, from), ...list.slice(k + 1, i), ...list.slice(after)]);
      }
      continue;
    }

    const at = /^(علي|على|الساعه)$/.test(list[after]?.key ?? '') ? after + 1 : after;
    if (!isNumber(list[at]?.key)) continue;
    for (let k = i - 1; k >= Math.max(0, i - 5); k--) {
      const and = isAndNumber(list[k].key);
      if (!and && !isNumber(list[k].key)) continue;
      // The words after the new number that only repeat what followed the old one
      let rest = at + 1;
      for (let j = k + 1; j < i && list[rest]?.key === list[j].key; j++) rest++;
      return correct([...list.slice(0, k), and ? { word: `و${list[at].word}`, key: `و${list[at].key}` } : list[at], ...list.slice(k + 1, i), ...list.slice(rest)]);
    }
  }
  return list;
}

/** Words said again straight away count once. */
function once(list: Word[]): Word[] {
  const out: Word[] = [];
  for (const next of list) {
    out.push(next);
    for (let n = Math.min(5, Math.floor(out.length / 2)); n > 0; n--) {
      const last = out.slice(-n);
      const before = out.slice(-2 * n, -n);
      if (!last.every((w, i) => w.key === before[i].key)) continue;
      if (n === 1 && (TWICE.has(next.key) || /^\d/.test(next.key))) continue;
      out.length -= n;
      break;
    }
  }
  return out;
}

/** What was meant, without the pauses, the repeats and the changes of mind. Nothing is added. */
export function tidy(text: string): string {
  let list: Word[] = text
    .replace(/\.{2,}|…/g, ' ')
    .split(/\s+/)
    .map((word) => ({ word, key: plain(word) }))
    .filter((w) => w.key && !FILLER.test(w.key));
  while (list.length > 1 && OPENING.has(list[0].key)) list.shift();
  while (list.length > 1 && CLOSING.has(list[list.length - 1].key)) list.pop();
  list = correct(once(list));
  return once(list)
    .map((w) => w.word)
    .join(' ')
    .replace(/^[،,.\s]+|[،,\s]+$/g, '');
}
