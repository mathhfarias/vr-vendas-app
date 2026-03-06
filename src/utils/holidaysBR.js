// utils/holidaysBR.js
// Feriados BR + ajuste para próximo dia útil
// Toggle: incluir feriados móveis (Carnaval, Sexta-feira Santa, Corpus Christi)

const pad2 = (n) => String(n).padStart(2, "0");

export const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0);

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

/** Meeus/Jones/Butcher (Gregorian) - Domingo de Páscoa */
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
 * Config padrão (você pode sobrescrever ao chamar as funções)
 * - includeMoveable: inclui Carnaval (Seg+Ter), Sexta-feira Santa, Corpus Christi
 * - localHolidays: array de datas "YYYY-MM-DD"
 */
export const HOLIDAYS_DEFAULTS = {
  includeMoveable: true,
  localHolidays: [],
};

// cache por "year|includeMoveable|localHolidays"
const holidayCache = new Map();

export function buildBrazilHolidaySet(year, { includeMoveable = true, localHolidays = [] } = HOLIDAYS_DEFAULTS) {
  const set = new Set();

  // Fixos nacionais
  const fixed = [
    `${year}-01-01`, // Confraternização Universal
    `${year}-04-21`, // Tiradentes
    `${year}-05-01`, // Dia do Trabalho
    `${year}-09-07`, // Independência
    `${year}-10-12`, // Nossa Sra Aparecida
    `${year}-11-02`, // Finados
    `${year}-11-15`, // Proclamação da República
    `${year}-12-25`, // Natal
  ];
  fixed.forEach((k) => set.add(k));

  if (includeMoveable) {
    const easter = easterSunday(year);

    // Carnaval: terça 47 dias antes da Páscoa, segunda 48
    const carnivalTue = addDaysLocal(easter, -47);
    const carnivalMon = addDaysLocal(easter, -48);

    // Sexta-feira Santa: 2 dias antes
    const goodFriday = addDaysLocal(easter, -2);

    // Corpus Christi: 60 dias depois
    const corpusChristi = addDaysLocal(easter, 60);

    [carnivalMon, carnivalTue, goodFriday, corpusChristi].forEach((d) => set.add(dateKey(d)));
  }

  // Locais (YYYY-MM-DD)
  (localHolidays || []).forEach((k) => set.add(k));

  return set;
}

export function getHolidaySet(year, { includeMoveable = true, localHolidays = [] } = HOLIDAYS_DEFAULTS) {
  const key = `${year}|${includeMoveable ? 1 : 0}|${(localHolidays || []).join(",")}`;
  if (holidayCache.has(key)) return holidayCache.get(key);
  const set = buildBrazilHolidaySet(year, { includeMoveable, localHolidays });
  holidayCache.set(key, set);
  return set;
}

export function isHolidayBR(date, { includeMoveable = true, localHolidays = [] } = HOLIDAYS_DEFAULTS) {
  const d = startOfDay(new Date(date));
  const set = getHolidaySet(d.getFullYear(), { includeMoveable, localHolidays });
  return set.has(dateKey(d));
}

export function nextBusinessDay(date, { includeMoveable = true, localHolidays = [] } = HOLIDAYS_DEFAULTS) {
  let d = startOfDay(new Date(date));
  while (isWeekend(d) || isHolidayBR(d, { includeMoveable, localHolidays })) {
    d.setDate(d.getDate() + 1);
  }
  return d;
}

/**
 * Regra: D+15 corridos a partir da venda; se cair em fds/feriado -> próximo dia útil.
 * Retorna Date (início do dia).
 */
export function dueDateDPlus15Business(dateISO, opts = HOLIDAYS_DEFAULTS) {
  const saleDate = new Date(dateISO);
  const raw = addDaysLocal(saleDate, 15);
  return nextBusinessDay(raw, opts);
}