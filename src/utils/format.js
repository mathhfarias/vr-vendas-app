export const currencyBR = (v) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(isNaN(v) ? 0 : v);

export const pad2 = (n) => String(n).padStart(2, "0");

export const normalizeEmail = (s) => String(s || "").trim().toLowerCase();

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

export const pctStrToFloat = (s) => {
  const n = parseFloat(String(s).replace(",", ".").trim());
  return isNaN(n) ? 0 : n / 100;
};