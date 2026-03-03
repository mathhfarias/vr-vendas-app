// src/utils/formatters.js
import { PROVIDERS } from "../constants/appConstants";

export const currencyBR = (v) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(isNaN(v) ? 0 : v);

export const providerName = (id) => PROVIDERS.find((p) => p.id === id)?.name ?? id;

export const pad2 = (n) => String(n).padStart(2, "0");

export const daysInMonth = (y, m1to12) => new Date(y, m1to12, 0).getDate();

export const normalizeEmail = (s) => String(s || "").trim().toLowerCase();

export const pctStrToFloat = (s) => {
  const n = parseFloat(String(s).replace(",", ".").trim());
  return isNaN(n) ? 0 : n / 100;
};

export const genId = () => {
  try {
    if (typeof crypto !== "undefined" && crypto?.randomUUID) return crypto.randomUUID();
  } catch {}
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
};

export function moneyToCents(str) {
  if (typeof str !== "string") return 0;
  const onlyDigits = str.replace(/\D/g, "");
  if (!onlyDigits) return 0;
  const cents = parseInt(onlyDigits, 10);
  return isNaN(cents) ? 0 : cents;
}

export function centsToMoneyStr(cents) {
  const v = (cents || 0) / 100;
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}