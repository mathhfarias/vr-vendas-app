// src/utils/holidaysBR.js

const pad2 = (n) => String(n).padStart(2, "0");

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

/** Meeus/Jones/Butcher (Gregoriano) */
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
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=Mar, 4=Apr
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day, 0, 0, 0);
}

/**
 * SP (capital + estado) + nacionais + móveis
 * - Inclui 20/11 (Consciência Negra) como nacional (muitos negócios já tratam assim)
 * - SP cidade: 25/01
 * - SP estado: 09/07
 * - Móveis: Carnaval (seg/ter), Sexta Santa, Corpus Christi
 */
export function buildHolidaySetSP(year) {
  const set = new Set();

  // Nacionais fixos (inclui 20/11)
  [
    `${year}-01-01`,
    `${year}-04-21`,
    `${year}-05-01`,
    `${year}-09-07`,
    `${year}-10-12`,
    `${year}-11-02`,
    `${year}-11-15`,
    `${year}-11-20`,
    `${year}-12-25`,
  ].forEach((k) => set.add(k));

  // SP cidade/estado
  set.add(`${year}-01-25`); // Aniversário de SP
  set.add(`${year}-07-09`); // Revolução Constitucionalista

  // Móveis
  const easter = easterSunday(year);
  set.add(dateKey(addDaysLocal(easter, -48))); // carnaval seg
  set.add(dateKey(addDaysLocal(easter, -47))); // carnaval ter
  set.add(dateKey(addDaysLocal(easter, -2))); // sexta santa
  set.add(dateKey(addDaysLocal(easter, 60))); // corpus christi

  return set;
}

export function nextBusinessDay(date, holidaySet) {
  let d = startOfDay(new Date(date));
  while (isWeekend(d) || isHolidayBR(d, { includeMoveable, localHolidays })) {
    d.setDate(d.getDate() + 1);
  }
  return d;
}

export function dueDateDPlus15Business(dateISO, holidaySet) {
  const raw = addDaysLocal(new Date(dateISO), 15);
  return nextBusinessDay(raw, holidaySet);
}

export function daysLeft(targetDate) {
  const today = startOfDay(new Date());
  const target = startOfDay(new Date(targetDate));
  const diffMs = target.getTime() - today.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}