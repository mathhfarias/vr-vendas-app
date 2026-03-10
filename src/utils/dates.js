import { pad2 } from "./format";

export const startOfDay = (d) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0);

export const dateKey = (d) => {
  const x = startOfDay(new Date(d));
  return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`;
};

export const addDaysLocal = (date, days) => {
  const base = startOfDay(new Date(date));
  const out = new Date(base);
  out.setDate(out.getDate() + days);
  return out;
};

export const isWeekend = (d) => {
  const day = new Date(d).getDay();
  return day === 0 || day === 6;
};

export const daysInMonth = (y, m1to12) => new Date(y, m1to12, 0).getDate();

export function daysLeft(targetDate) {
  const today = startOfDay(new Date());
  const target = startOfDay(new Date(targetDate));
  const diffMs = target.getTime() - today.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day, 0, 0, 0);
}

export function buildBrazilHolidaySet(year, extraLocal = []) {
  const set = new Set();

  const fixed = [
    `${year}-01-01`,
    `${year}-04-21`,
    `${year}-05-01`,
    `${year}-09-07`,
    `${year}-10-12`,
    `${year}-11-02`,
    `${year}-11-15`,
    `${year}-12-25`,
  ];
  fixed.forEach((k) => set.add(k));

  const easter = easterSunday(year);
  const carnivalTue = addDaysLocal(easter, -47);
  const carnivalMon = addDaysLocal(easter, -48);
  const goodFriday = addDaysLocal(easter, -2);
  const corpusChristi = addDaysLocal(easter, 60);

  [carnivalMon, carnivalTue, goodFriday, corpusChristi].forEach((d) =>
    set.add(dateKey(d))
  );

  (extraLocal || []).forEach((k) => set.add(k));
  return set;
}

const holidayCache = new Map();
const LOCAL_HOLIDAYS = [];

export function getHolidaySet(year) {
  const key = `${year}|${LOCAL_HOLIDAYS.join(",")}`;
  if (holidayCache.has(key)) return holidayCache.get(key);

  const set = buildBrazilHolidaySet(year, LOCAL_HOLIDAYS);
  holidayCache.set(key, set);
  return set;
}

export function isHolidayBR(date) {
  const d = startOfDay(new Date(date));
  const set = getHolidaySet(d.getFullYear());
  return set.has(dateKey(d));
}

export function nextBusinessDay(date) {
  let d = startOfDay(new Date(date));
  while (isWeekend(d) || isHolidayBR(d)) {
    d.setDate(d.getDate() + 1);
  }
  return d;
}