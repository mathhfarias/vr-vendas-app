import { addDaysLocal, nextBusinessDay } from "./dates";

export function dueDateByProvider(dateISO, providerId) {
  const saleDate = new Date(dateISO);

  if (providerId === "caju" || providerId === "flash") {
    const raw = addDaysLocal(saleDate, 1);
    return nextBusinessDay(raw);
  }

  const raw = addDaysLocal(saleDate, 15);
  return nextBusinessDay(raw);
}

export const genId = () => {
  try {
    if (typeof crypto !== "undefined" && crypto?.randomUUID) {
      return crypto.randomUUID();
    }
  } catch {}

  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
};