import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase, hasSupabaseConfig } from "./services/supabase";

const TABLES = {
  profiles: "profiles",
  clients: "clients",
  machines: "machines",
  sales: "sales",
};

const CACHE_PREFIX = "vr-vendas:v1:";

const UI = {
  bg: "#0B1220",
  bg2: "#0f172a",
  panel: "#121a2a",
  panel2: "#0e1626",
  panelAlt: "#0b1220",
  border: "#1f2a44",
  borderSoft: "#334155",
  text: "#dbe7ff",
  muted: "#9fb3c8",
  dim: "#6f8299",
  primary: "#2563eb",
  success: "#16a34a",
  warning: "#f59e0b",
  danger: "#dc2626",
  info: "#38bdf8",
};

const PROVIDERS = [
  { id: "alelo", name: "Alelo", retentionPct: 0.036005 },
  { id: "ticket", name: "Ticket", retentionPct: 0.036005 },
  { id: "vrb", name: "VR Benefícios", retentionPct: 0.036005 },
  { id: "pluxee", name: "Pluxee", retentionPct: 0.036005 },
  { id: "up", name: "Up Brasil", retentionPct: 0.036005 },
  { id: "caju", name: "Caju", retentionPct: 0.036005 },
  { id: "flash", name: "Flash", retentionPct: 0.036005 },
  { id: "swile", name: "Swile", retentionPct: 0.036005 },
];

const DEFAULT_MACHINES = [
  { name: "Máquina do Math", ownerName: "Math" },
  { name: "Máquina da Mimi", ownerName: "Mimi" },
  { name: "Outros / não informado", ownerName: "Outros" },
];

const TABS = [
  { key: "sale", icon: "➕", label: "Venda" },
  { key: "clients", icon: "👥", label: "Clientes" },
  { key: "sales", icon: "🧾", label: "Vendas" },
  { key: "calendar", icon: "📅", label: "Recebíveis" },
  { key: "summary", icon: "📊", label: "Resumo" },
  { key: "machines", icon: "💳", label: "Máquinas" },
  { key: "account", icon: "⚙️", label: "Conta" },
];

const MONTHS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

function alertBox(title, message) {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

function getPasswordRecoveryRedirectUrl() {
  if (Platform.OS === "web" && typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return undefined;
}

function isPasswordRecoveryUrl() {
  if (Platform.OS !== "web" || typeof window === "undefined") return false;
  const href = String(window.location.href || "").toLowerCase();
  return href.includes("type=recovery") || href.includes("/recovery") || href.includes("password_recovery");
}

function clearPasswordRecoveryUrl() {
  if (Platform.OS !== "web" || typeof window === "undefined" || !window.history?.replaceState) return;
  window.history.replaceState({}, document?.title || "VR Vendas", window.location.origin + window.location.pathname);
}

async function sendPasswordRecoveryEmail(email) {
  const options = {};
  const redirectTo = getPasswordRecoveryRedirectUrl();
  if (redirectTo) options.redirectTo = redirectTo;
  return supabase.auth.resetPasswordForEmail(email, Object.keys(options).length ? options : undefined);
}

function newId() {
  try {
    if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  } catch {}
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ""));
}

function normalizeText(value) {
  return String(value || "").trim();
}

function normalizeEmail(value) {
  return normalizeText(value).toLowerCase();
}

function onlyDigits(value) {
  return String(value || "").replace(/\D/g, "");
}

function normalizeCpf(value) {
  return onlyDigits(value).slice(0, 11);
}

function formatCpfBR(value) {
  const d = normalizeCpf(value);
  if (!d) return "";
  const p1 = d.slice(0, 3);
  const p2 = d.slice(3, 6);
  const p3 = d.slice(6, 9);
  const p4 = d.slice(9, 11);
  let out = p1;
  if (p2) out += `.${p2}`;
  if (p3) out += `.${p3}`;
  if (p4) out += `-${p4}`;
  return out;
}

function normalizeCnpj(value) {
  return onlyDigits(value).slice(0, 14);
}

function formatCnpjBR(value) {
  const d = normalizeCnpj(value);
  if (!d) return "";
  const p1 = d.slice(0, 2);
  const p2 = d.slice(2, 5);
  const p3 = d.slice(5, 8);
  const p4 = d.slice(8, 12);
  const p5 = d.slice(12, 14);
  let out = p1;
  if (p2) out += `.${p2}`;
  if (p3) out += `.${p3}`;
  if (p4) out += `/${p4}`;
  if (p5) out += `-${p5}`;
  return out;
}

function normalizePhoneBR(value) {
  let d = onlyDigits(value);
  if (d.startsWith("55")) d = d.slice(2);
  d = d.slice(0, 11);
  return d ? `+55${d}` : "";
}

function formatPhoneBR(value) {
  let d = onlyDigits(value);
  if (d.startsWith("55")) d = d.slice(2);
  d = d.slice(0, 11);
  if (!d) return "";
  const ddd = d.slice(0, 2);
  const local = d.slice(2);
  let out = "+55";
  if (ddd) out += ` (${ddd}`;
  if (ddd.length === 2) out += ")";
  if (local) out += ` ${local.length > 5 ? `${local.slice(0, 5)}-${local.slice(5)}` : local}`;
  return out;
}

function formatDocument(value) {
  const d = onlyDigits(value);
  if (d.length <= 11) return formatCpfBR(d);
  return formatCnpjBR(d);
}

function normalizePixKeyByType(pixType, value) {
  const type = String(pixType || "cpf");
  if (type === "cpf") return normalizeCpf(value);
  if (type === "cnpj") return normalizeCnpj(value);
  if (type === "phone") return normalizePhoneBR(value);
  if (type === "email") return normalizeEmail(value);
  return normalizeText(value);
}

function formatPixKeyByType(pixType, value) {
  const type = String(pixType || "cpf");
  if (type === "cpf") return formatCpfBR(value);
  if (type === "cnpj") return formatCnpjBR(value);
  if (type === "phone") return formatPhoneBR(value);
  if (type === "email") return normalizeEmail(value);
  return normalizeText(value);
}

function pixPlaceholderByType(pixType) {
  const type = String(pixType || "cpf");
  if (type === "cpf") return "000.000.000-00";
  if (type === "cnpj") return "00.000.000/0000-00";
  if (type === "phone") return "+55 (11) 99999-9999";
  if (type === "email") return "email@dominio.com";
  return "Chave aleatória ou código PIX";
}

function pixKeyboardByType(pixType) {
  const type = String(pixType || "cpf");
  if (type === "email") return Platform.OS === "web" ? "default" : "email-address";
  if (type === "phone") return "phone-pad";
  if (type === "cpf" || type === "cnpj") return "numeric";
  return "default";
}

function displayClientPhone(client) {
  return formatPhoneBR(client?.phone);
}

function displayClientCpf(client) {
  return formatDocument(client?.cpf);
}

function displayClientPix(client) {
  return formatPixKeyByType(client?.pixType, client?.pixKey);
}

function moneyTextToCents(value) {
  const digits = onlyDigits(value);
  if (!digits) return 0;
  const cents = Number.parseInt(digits, 10);
  return Number.isFinite(cents) ? cents : 0;
}

function centsToMoney(cents) {
  return ((Number(cents) || 0) / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function centsToInput(cents) {
  return ((Number(cents) || 0) / 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function pctTextToFloat(value) {
  const parsed = Number.parseFloat(String(value || "0").replace("%", "").replace(",", "."));
  if (!Number.isFinite(parsed)) return 0;
  return parsed / 100;
}

function pctToLabel(value) {
  return `${((Number(value) || 0) * 100).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}%`;
}

function providerById(providerId) {
  return PROVIDERS.find((p) => p.id === providerId) || PROVIDERS[2];
}

function dateInputValue(date = new Date()) {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, "0");
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const y = d.getFullYear();
  return `${day}/${m}/${y}`;
}

function parseDateInput(dateText) {
  const text = String(dateText || "").trim();
  const br = text.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (br) {
    const [, day, month, year] = br;
    return `${year}-${month}-${day}`;
  }
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (iso) return text;
  return null;
}

function timeInputValue(date = new Date()) {
  const d = new Date(date);
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function combineDateTime(dateText, timeText) {
  const parsedDate = parseDateInput(dateText);
  const fallback = new Date();
  const safeDate = parsedDate || `${fallback.getFullYear()}-${String(fallback.getMonth() + 1).padStart(2, "0")}-${String(fallback.getDate()).padStart(2, "0")}`;
  const safeTime = /^\d{2}:\d{2}$/.test(String(timeText || "")) ? timeText : timeInputValue();
  return new Date(`${safeDate}T${safeTime}:00`).toISOString();
}

function noteMonthLabel(dateISO) {
  const d = new Date(dateISO || new Date());
  return `${MONTHS[d.getMonth()]}/${d.getFullYear()}`;
}

function percentFixed(value, digits = 2) {
  return `${((Number(value) || 0) * 100).toFixed(digits)}%`;
}

function mapClient(row) {
  return {
    id: row.id,
    createdBy: row.created_by || row.owner_id,
    ownerId: row.owner_id || row.created_by,
    name: row.name || "",
    phone: row.phone || "",
    cpf: row.cpf || "",
    pixType: row.pix_type || "cpf",
    pixKey: row.pix_key || "",
    defaultProviderId: row.default_provider_id || row.provider_id || "",
    notes: row.notes || "",
    active: row.active !== false,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || row.created_at || new Date().toISOString(),
  };
}

function mapMachine(row) {
  return {
    id: row.id,
    createdBy: row.created_by || row.owner_id,
    ownerId: row.owner_id || row.created_by,
    name: row.name || "",
    ownerName: row.owner_name || "",
    notes: row.notes || "",
    active: row.active !== false,
    createdAt: row.created_at || new Date().toISOString(),
    updatedAt: row.updated_at || row.created_at || new Date().toISOString(),
  };
}

function mapSale(row) {
  return {
    id: row.id,
    createdBy: row.created_by || row.owner_id,
    ownerId: row.owner_id || row.created_by,
    dateISO: row.date_at || row.created_at || new Date().toISOString(),
    clientId: row.client_id || null,
    clientName: row.client_name_snapshot || row.client_name || "Cliente não informado",
    machineId: row.machine_id || null,
    machineName: row.machine_name_snapshot || "Sem maquininha",
    machineOwner: row.machine_owner_snapshot || "",
    providerId: row.provider_id || "vrb",
    vaCents: Number(row.va_cents) || 0,
    vrCents: Number(row.vr_cents) || 0,
    faceCents: Number(row.face_cents) || 0,
    salePct: Number(row.sale_pct) || 0,
    retentionPct: Number(row.retention_pct) || 0,
    paid: row.paid === true,
    paidAtISO: row.paid_at || null,
    paidAmountCents: row.paid_amount_cents == null ? null : Number(row.paid_amount_cents),
    paidMethod: row.paid_method || "",
    paidNotes: row.paid_notes || "",
    createdAt: row.created_at || new Date().toISOString(),
  };
}

function saleNumbers(sale) {
  const gross = Number(sale.faceCents) || 0;
  const saleFee = Math.round(gross * (Number(sale.salePct) || 0));
  const retentionFee = Math.round(gross * (Number(sale.retentionPct) || 0));
  const payout = Math.max(0, gross - saleFee);
  const afterProvider = Math.max(0, gross - retentionFee);
  return { gross, saleFee, retentionFee, payout, afterProvider };
}

function monthKey(dateISO) {
  const d = new Date(dateISO);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function currentMonthKey() {
  return monthKey(new Date().toISOString());
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function startOfDay(date = new Date()) {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
}

function addDaysLocal(date, days) {
  const d = startOfDay(date);
  d.setDate(d.getDate() + Number(days || 0));
  return d;
}

function dateKeyBR(date) {
  const d = startOfDay(date);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function easterSunday(year) {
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
  return new Date(year, month - 1, day, 0, 0, 0, 0);
}

const HOLIDAY_CACHE = new Map();

function getBrazilHolidaySet(year) {
  if (HOLIDAY_CACHE.has(year)) return HOLIDAY_CACHE.get(year);
  const set = new Set([
    `${year}-01-01`,
    `${year}-04-21`,
    `${year}-05-01`,
    `${year}-09-07`,
    `${year}-10-12`,
    `${year}-11-02`,
    `${year}-11-15`,
    `${year}-12-25`,
  ]);
  const easter = easterSunday(year);
  [addDaysLocal(easter, -48), addDaysLocal(easter, -47), addDaysLocal(easter, -2), addDaysLocal(easter, 60)].forEach((d) => set.add(dateKeyBR(d)));
  HOLIDAY_CACHE.set(year, set);
  return set;
}

function isWeekend(date) {
  const day = new Date(date).getDay();
  return day === 0 || day === 6;
}

function isHolidayBR(date) {
  const d = startOfDay(date);
  return getBrazilHolidaySet(d.getFullYear()).has(dateKeyBR(d));
}

function nextBusinessDay(date) {
  const d = startOfDay(date);
  while (isWeekend(d) || isHolidayBR(d)) d.setDate(d.getDate() + 1);
  return d;
}

function dueDateByProvider(dateISO, providerId) {
  const base = new Date(dateISO || new Date());
  const daysToAdd = providerId === "caju" || providerId === "flash" ? 1 : 15;
  return nextBusinessDay(addDaysLocal(base, daysToAdd));
}

function daysLeft(date) {
  const today = startOfDay(new Date());
  const target = startOfDay(date);
  return Math.max(0, Math.ceil((target.getTime() - today.getTime()) / 86400000));
}

function enrichReceivable(sale) {
  const due = dueDateByProvider(sale.dateISO, sale.providerId);
  const n = saleNumbers(sale);
  const receive = n.afterProvider;
  const transferClient = n.payout;
  const profit = Math.max(0, receive - transferClient);
  return {
    ...sale,
    dueDateISO: due.toISOString(),
    dueY: due.getFullYear(),
    dueM: due.getMonth() + 1,
    dueD: due.getDate(),
    daysRemaining: daysLeft(due),
    retentionCents: n.retentionFee,
    feeCents: n.saleFee,
    receiveCents: receive,
    transferClientCents: transferClient,
    profitCents: profit,
  };
}

function safeDateParts(dateISO) {
  const d = new Date(dateISO || new Date());
  if (Number.isNaN(d.getTime())) return { year: new Date().getFullYear(), month: new Date().getMonth() + 1 };
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

function yearsFromSales(sales) {
  const current = new Date().getFullYear();
  const years = new Set([current]);
  (sales || []).forEach((s) => years.add(safeDateParts(s.dateISO).year));
  return Array.from(years).sort((a, b) => b - a);
}

function filterSalesByPeriod(sales, mode, year, month) {
  if (mode === "all") return [...(sales || [])];
  return (sales || []).filter((s) => {
    const parts = safeDateParts(s.dateISO);
    if (mode === "year") return parts.year === Number(year);
    return parts.year === Number(year) && parts.month === Number(month);
  });
}

function periodLabel(mode, year, month) {
  if (mode === "all") return "Todos os anos";
  if (mode === "year") return `Ano inteiro de ${year}`;
  return `${MONTHS[Number(month) - 1]}/${year}`;
}

function aggregateSalesMetrics(items) {
  return (items || []).reduce(
    (acc, sale) => {
      const n = saleNumbers(sale);
      const profit = Math.max(0, n.afterProvider - n.payout);
      acc.count += 1;
      acc.gross += n.gross;
      acc.saleFee += n.saleFee;
      acc.retentionFee += n.retentionFee;
      acc.receive += n.afterProvider;
      acc.payout += n.payout;
      acc.profit += profit;
      if (sale.paid) {
        acc.paidCount += 1;
        acc.paidPayout += sale.paidAmountCents == null ? n.payout : Number(sale.paidAmountCents) || 0;
        acc.paidProfit += profit;
      } else {
        acc.pendingCount += 1;
        acc.pendingPayout += n.payout;
        acc.pendingProfit += profit;
      }
      return acc;
    },
    {
      count: 0,
      paidCount: 0,
      pendingCount: 0,
      gross: 0,
      saleFee: 0,
      retentionFee: 0,
      receive: 0,
      payout: 0,
      profit: 0,
      paidPayout: 0,
      pendingPayout: 0,
      paidProfit: 0,
      pendingProfit: 0,
    }
  );
}

function aggregateSalesByMachine(items, machines) {
  const map = new Map();
  (machines || []).forEach((machine) => {
    map.set(machine.id, { machine, metrics: aggregateSalesMetrics([]) });
  });

  (items || []).forEach((sale) => {
    const key = sale.machineId || sale.machineName || "sem-maquina";
    if (!map.has(key)) {
      map.set(key, {
        machine: {
          id: key,
          name: sale.machineName || "Sem maquininha",
          ownerName: sale.machineOwner || "",
          active: true,
        },
        metrics: aggregateSalesMetrics([]),
      });
    }
    const row = map.get(key);
    row.metrics = aggregateSalesMetrics([...(row.items || []), sale]);
    row.items = [...(row.items || []), sale];
  });

  return Array.from(map.values())
    .filter((row) => row.metrics.count > 0 || row.machine.active !== false)
    .sort((a, b) => {
      if (b.metrics.profit !== a.metrics.profit) return b.metrics.profit - a.metrics.profit;
      return String(a.machine.name || "").localeCompare(String(b.machine.name || ""), "pt-BR");
    });
}

function buildCalendarWeeks(year, month) {
  const first = new Date(year, month - 1, 1);
  const totalDays = new Date(year, month, 0).getDate();
  const startOffset = (first.getDay() + 6) % 7; // segunda-feira como primeira coluna
  const today = startOfDay(new Date());
  const cells = [];

  for (let i = 0; i < startOffset; i += 1) cells.push({ kind: "empty", key: `e-${i}` });
  for (let day = 1; day <= totalDays; day += 1) {
    const d = new Date(year, month - 1, day);
    cells.push({
      kind: "day",
      key: `${year}-${month}-${day}`,
      day,
      isToday: d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate(),
    });
  }
  while (cells.length % 7 !== 0) cells.push({ kind: "empty", key: `p-${cells.length}` });

  const weeks = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

function buildReceivablesCsv(items) {
  const header = [
    "Data venda",
    "Data recebimento",
    "Cliente",
    "Maquininha",
    "Provedor",
    "Face",
    "Retencao provedor",
    "Vou receber",
    "Transferido ao cliente",
    "Lucro",
    "Status",
  ];
  const rows = items.map((s) => [
    new Date(s.dateISO).toLocaleString("pt-BR"),
    new Date(s.dueDateISO).toLocaleDateString("pt-BR"),
    s.clientName,
    s.machineName,
    providerById(s.providerId).name,
    (s.faceCents / 100).toFixed(2).replace(".", ","),
    (s.retentionCents / 100).toFixed(2).replace(".", ","),
    (s.receiveCents / 100).toFixed(2).replace(".", ","),
    (s.transferClientCents / 100).toFixed(2).replace(".", ","),
    (s.profitCents / 100).toFixed(2).replace(".", ","),
    s.paid ? "Pago" : "Pendente",
  ]);
  return [header, ...rows].map((row) => row.map(csvEscape).join(";")).join("\n");
}

function csvEscape(value) {
  const text = String(value ?? "");
  if (/[";\n]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

function buildSalesCsv(sales) {
  const header = [
    "Data",
    "Cliente",
    "Maquininha",
    "Dono Maquininha",
    "Provedor",
    "VA",
    "VR",
    "Valor Face",
    "% Venda",
    "% Retencao",
    "Valor a Pagar",
    "Status",
    "Pago em",
  ];
  const rows = sales.map((s) => {
    const n = saleNumbers(s);
    return [
      new Date(s.dateISO).toLocaleString("pt-BR"),
      s.clientName,
      s.machineName,
      s.machineOwner,
      providerById(s.providerId).name,
      (s.vaCents / 100).toFixed(2).replace(".", ","),
      (s.vrCents / 100).toFixed(2).replace(".", ","),
      (s.faceCents / 100).toFixed(2).replace(".", ","),
      pctToLabel(s.salePct),
      pctToLabel(s.retentionPct),
      (n.payout / 100).toFixed(2).replace(".", ","),
      s.paid ? "Pago" : "Pendente",
      s.paidAtISO ? new Date(s.paidAtISO).toLocaleString("pt-BR") : "",
    ];
  });
  return [header, ...rows].map((row) => row.map(csvEscape).join(";")).join("\n");
}

function buildSaleNote(sale, client) {
  const numbers = saleNumbers(sale);
  const provider = providerById(sale.providerId);
  const providerNet = Math.max(0, numbers.gross - numbers.retentionFee);
  const profit = Math.max(0, providerNet - numbers.payout);
  const pixKey = displayClientPix(client);
  const phone = displayClientPhone(client);
  const extraLines = [];
  if (pixKey) extraLines.push(`*Chave Pix:* ${pixKey}`);
  if (phone) extraLines.push(`*Telefone:* ${phone}`);
  return [
    `*Venda – ${noteMonthLabel(sale.dateISO)}*`,
    `*Cliente:* ${sale.clientName || client?.name || "Cliente não informado"}`,
    `*Data:* ${new Date(sale.dateISO || new Date()).toLocaleDateString("pt-BR")}`,
    `VA: ${centsToMoney(sale.vaCents || 0)}`,
    `VR: ${centsToMoney(sale.vrCents || 0)}`,
    `Face (VA+VR): ${centsToMoney(numbers.gross)}`,
    `% cobrada: ${percentFixed(sale.salePct, 2)}`,
    `Taxa provedor (retenção): ${percentFixed(sale.retentionPct, 4)}`,
    "--------------------------------",
    `Pagar ao cliente: ${centsToMoney(numbers.payout)}`,
    `Lucro: ${centsToMoney(profit)}`,
    `Provedor: ${provider.name}`,
    ...extraLines,
  ].join("\n");
}

async function copyTextToClipboard(text) {
  if (Platform.OS === "web" && typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return true;
  }
  return false;
}

async function cacheSet(key, value) {
  try {
    await AsyncStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(value));
  } catch {}
}

async function cacheGet(key) {
  try {
    const raw = await AsyncStorage.getItem(`${CACHE_PREFIX}${key}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function AppButton({ title, onPress, variant = "primary", disabled = false, style }) {
  const palette =
    variant === "danger"
      ? { bg: UI.danger, border: UI.danger, text: "#fff" }
      : variant === "secondary"
      ? { bg: UI.panel2, border: UI.border, text: UI.text }
      : variant === "warning"
      ? { bg: UI.warning, border: UI.warning, text: "#111827" }
      : { bg: UI.primary, border: UI.primary, text: "#fff" };

  return (
    <TouchableOpacity
      onPress={disabled ? undefined : onPress}
      style={{
        minHeight: 44,
        paddingHorizontal: 14,
        borderRadius: 12,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: palette.bg,
        borderWidth: 1,
        borderColor: palette.border,
        opacity: disabled ? 0.55 : 1,
        ...(style || {}),
      }}
    >
      <Text style={{ color: palette.text, fontWeight: "900", textAlign: "center" }}>{title}</Text>
    </TouchableOpacity>
  );
}

function Field({ label, value, onChangeText, placeholder, keyboardType = "default", secureTextEntry = false, multiline = false, maxLength, autoCapitalize, autoCorrect, textContentType }) {
  return (
    <View style={{ marginBottom: 10 }}>
      {!!label && <Text style={{ color: UI.muted, fontWeight: "800", marginBottom: 6 }}>{label}</Text>}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={UI.dim}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        multiline={multiline}
        maxLength={maxLength}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        textContentType={textContentType}
        style={{
          minHeight: multiline ? 82 : 46,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: UI.border,
          backgroundColor: UI.bg2,
          color: UI.text,
          paddingHorizontal: 12,
          paddingVertical: 10,
          textAlignVertical: multiline ? "top" : "center",
        }}
      />
    </View>
  );
}

function MoneyField({ label, cents, setCents, placeholder = "0,00" }) {
  return (
    <Field
      label={label}
      value={cents ? centsToInput(cents) : ""}
      onChangeText={(text) => setCents(moneyTextToCents(text))}
      placeholder={placeholder}
      keyboardType="numeric"
    />
  );
}

function SelectField({ label, value, options, onChange, placeholder = "Selecione...", disabled = false }) {
  const [open, setOpen] = useState(false);
  const selected = (options || []).find((o) => String(o.value) === String(value));

  return (
    <View style={{ marginBottom: 10 }}>
      {!!label && <Text style={{ color: UI.muted, fontWeight: "800", marginBottom: 6 }}>{label}</Text>}
      <Pressable
        onPress={() => !disabled && setOpen(true)}
        style={{
          minHeight: 46,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: UI.border,
          backgroundColor: UI.bg2,
          paddingHorizontal: 12,
          justifyContent: "center",
          opacity: disabled ? 0.6 : 1,
        }}
      >
        <Text style={{ color: selected ? UI.text : UI.dim, fontWeight: "700" }}>{selected?.label || placeholder}</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "center", padding: 18 }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              maxHeight: "78%",
              backgroundColor: UI.panel,
              borderRadius: 18,
              borderWidth: 1,
              borderColor: UI.border,
              overflow: "hidden",
            }}
          >
            <View style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: UI.border }}>
              <Text style={{ color: UI.text, fontSize: 17, fontWeight: "900" }}>{label || "Selecionar"}</Text>
            </View>
            <ScrollView>
              {(options || []).map((opt) => {
                const active = String(opt.value) === String(value);
                return (
                  <TouchableOpacity
                    key={String(opt.value)}
                    onPress={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    style={{
                      paddingHorizontal: 14,
                      paddingVertical: 13,
                      borderBottomWidth: 1,
                      borderBottomColor: UI.border,
                      backgroundColor: active ? "#1e293b" : "transparent",
                    }}
                  >
                    <Text style={{ color: active ? "#fff" : UI.text, fontWeight: active ? "900" : "700" }}>{opt.label}</Text>
                    {!!opt.description && <Text style={{ color: UI.dim, marginTop: 2 }}>{opt.description}</Text>}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
            <View style={{ padding: 12 }}>
              <AppButton title="Fechar" variant="secondary" onPress={() => setOpen(false)} />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

function Card({ title, value, subtitle, children, style }) {
  return (
    <View
      style={{
        backgroundColor: UI.panel,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: UI.border,
        padding: 14,
        ...(style || {}),
      }}
    >
      {!!title && <Text style={{ color: UI.muted, fontWeight: "900", marginBottom: 4 }}>{title}</Text>}
      {value != null && <Text style={{ color: UI.text, fontSize: 21, fontWeight: "900" }}>{value}</Text>}
      {!!subtitle && <Text style={{ color: UI.dim, marginTop: 4 }}>{subtitle}</Text>}
      {children}
    </View>
  );
}

function Pill({ text, tone = "info" }) {
  const color = tone === "success" ? UI.success : tone === "danger" ? UI.danger : tone === "warning" ? UI.warning : UI.info;
  return (
    <View style={{ borderColor: color, borderWidth: 1, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 }}>
      <Text style={{ color, fontWeight: "900", fontSize: 12 }}>{text}</Text>
    </View>
  );
}

function Toast({ toast }) {
  if (!toast?.message) return null;
  const border = toast.type === "success" ? UI.success : toast.type === "error" ? UI.danger : toast.type === "warning" ? UI.warning : UI.info;
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 10,
        left: 10,
        right: 10,
        zIndex: 999,
        backgroundColor: UI.panel,
        borderColor: border,
        borderWidth: 1,
        borderRadius: 14,
        padding: 12,
      }}
    >
      <Text style={{ color: UI.text, fontWeight: "900" }}>{toast.message}</Text>
    </View>
  );
}

function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [loading, setLoading] = useState(false);

  const login = async () => {
    if (!hasSupabaseConfig) return alertBox("Configuração faltando", "Configure EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY.");
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail || !password) return alertBox("Atenção", "Informe e-mail e senha.");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
    setLoading(false);
    if (error) alertBox("Erro ao entrar", error.message);
  };

  const signup = async () => {
    if (!hasSupabaseConfig) return alertBox("Configuração faltando", "Configure EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY.");
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail) return alertBox("Atenção", "Informe o e-mail.");
    if (password.length < 6) return alertBox("Atenção", "A senha precisa ter no mínimo 6 caracteres.");
    if (password !== password2) return alertBox("Atenção", "As senhas não conferem.");
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({ email: cleanEmail, password });
    if (!error && data?.user?.id) {
      await supabase.from(TABLES.profiles).upsert([{ id: data.user.id, role: "user" }], { onConflict: "id" });
    }
    setLoading(false);
    if (error) return alertBox("Erro ao criar conta", error.message);
    alertBox("Conta criada", "Se a confirmação por e-mail estiver ativa no Supabase, confirme o e-mail antes de entrar.");
    setMode("login");
    setPassword("");
    setPassword2("");
  };

  const resetPassword = async () => {
    if (!hasSupabaseConfig) return alertBox("Configuração faltando", "Configure EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY.");
    const cleanEmail = normalizeEmail(email);
    if (!cleanEmail) return alertBox("Atenção", "Informe o e-mail para recuperar a senha.");
    setLoading(true);
    const { error } = await sendPasswordRecoveryEmail(cleanEmail);
    setLoading(false);
    if (error) return alertBox("Erro", error.message);
    alertBox("E-mail enviado", "Se este e-mail existir, enviamos um link de recuperação. Verifique a caixa de entrada e o spam.");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: UI.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 18 }}>
          <View style={{ maxWidth: 520, width: "100%", alignSelf: "center" }}>
            <Card>
              <Text style={{ color: UI.text, fontSize: 28, fontWeight: "900" }}>VR Vendas</Text>
              <Text style={{ color: UI.muted, marginTop: 6, marginBottom: 18 }}>
                Controle de vendas, clientes e maquininhas com Supabase.
              </Text>
              {!hasSupabaseConfig && (
                <View style={{ backgroundColor: "#3b2600", borderColor: UI.warning, borderWidth: 1, padding: 10, borderRadius: 12, marginBottom: 12 }}>
                  <Text style={{ color: "#fde68a", fontWeight: "800" }}>
                    Variáveis do Supabase não configuradas. No Netlify, cadastre EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY.
                  </Text>
                </View>
              )}
              <Field label="E-mail" value={email} onChangeText={setEmail} placeholder="seuemail@dominio.com" keyboardType="email-address" />
              <Field label="Senha" value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry />
              {mode === "signup" && <Field label="Confirmar senha" value={password2} onChangeText={setPassword2} placeholder="••••••••" secureTextEntry />}
              <AppButton title={loading ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar conta"} onPress={mode === "login" ? login : signup} disabled={loading} />
              {mode === "login" && (
                <TouchableOpacity onPress={resetPassword} style={{ marginTop: 12 }}>
                  <Text style={{ color: UI.info, fontWeight: "900" }}>Esqueci minha senha</Text>
                </TouchableOpacity>
              )}
              <View style={{ marginTop: 12 }}>
                <AppButton
                  variant="secondary"
                  title={mode === "login" ? "Criar nova conta" : "Já tenho conta"}
                  onPress={() => {
                    setMode(mode === "login" ? "signup" : "login");
                    setPassword("");
                    setPassword2("");
                  }}
                />
              </View>
            </Card>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function PasswordRecoveryScreen({ onDone }) {
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [loading, setLoading] = useState(false);

  const savePassword = async () => {
    if (password.length < 6) return alertBox("Atenção", "A nova senha precisa ter no mínimo 6 caracteres.");
    if (password !== password2) return alertBox("Atenção", "As senhas não conferem.");

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (error) return alertBox("Erro ao alterar senha", error.message);
    alertBox("Senha alterada", "Sua senha foi atualizada com sucesso. Você já pode continuar usando o VR-VENDAS.");
    onDone?.();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: UI.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 18 }}>
          <View style={{ maxWidth: 520, width: "100%", alignSelf: "center" }}>
            <Card>
              <Text style={{ color: UI.text, fontSize: 26, fontWeight: "900" }}>Criar nova senha</Text>
              <Text style={{ color: UI.muted, marginTop: 6, marginBottom: 16 }}>
                Digite sua nova senha para concluir a recuperação do acesso.
              </Text>
              <Field label="Nova senha" value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry />
              <Field label="Confirmar nova senha" value={password2} onChangeText={setPassword2} placeholder="••••••••" secureTextEntry />
              <AppButton title={loading ? "Salvando..." : "Salvar nova senha"} onPress={savePassword} disabled={loading} />
              <View style={{ marginTop: 10 }}>
                <AppButton variant="secondary" title="Voltar para o sistema" onPress={onDone} disabled={loading} />
              </View>
            </Card>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ChangePasswordModal({ visible, onClose, onChanged }) {
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!visible) {
      setPassword("");
      setPassword2("");
      setLoading(false);
    }
  }, [visible]);

  const savePassword = async () => {
    if (password.length < 6) return alertBox("Atenção", "A nova senha precisa ter no mínimo 6 caracteres.");
    if (password !== password2) return alertBox("Atenção", "As senhas não conferem.");

    setLoading(true);
    const { error } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (error) return alertBox("Erro ao alterar senha", error.message);
    onChanged?.();
    onClose?.();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.58)", justifyContent: "center", padding: 18 }}>
        <View style={{ backgroundColor: UI.panel, borderColor: UI.border, borderWidth: 1, borderRadius: 18, padding: 16, maxWidth: 520, width: "100%", alignSelf: "center" }}>
          <Text style={{ color: UI.text, fontSize: 20, fontWeight: "900" }}>Trocar minha senha</Text>
          <Text style={{ color: UI.muted, marginTop: 6, marginBottom: 14 }}>Informe uma nova senha para o seu login.</Text>
          <Field label="Nova senha" value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry />
          <Field label="Confirmar nova senha" value={password2} onChangeText={setPassword2} placeholder="••••••••" secureTextEntry />
          <View style={{ flexDirection: "row", gap: 10, marginTop: 6 }}>
            <AppButton title="Cancelar" variant="secondary" onPress={onClose} disabled={loading} style={{ flex: 1 }} />
            <AppButton title={loading ? "Salvando..." : "Salvar"} onPress={savePassword} disabled={loading} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

function AccountScreen({ user, onLogout, onPasswordChanged }) {
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [sendingRecovery, setSendingRecovery] = useState(false);

  const sendRecoveryToCurrentUser = async () => {
    const cleanEmail = normalizeEmail(user?.email);
    if (!cleanEmail) return alertBox("Atenção", "Não encontramos o e-mail do usuário logado.");
    setSendingRecovery(true);
    const { error } = await sendPasswordRecoveryEmail(cleanEmail);
    setSendingRecovery(false);
    if (error) return alertBox("Erro ao enviar recuperação", error.message);
    alertBox("E-mail enviado", "Enviamos um link de recuperação para o seu e-mail. Verifique a caixa de entrada e o spam.");
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 12, paddingBottom: 24 }}>
      <Card title="Minha conta" subtitle="Gerencie o acesso sem precisar excluir usuários do Supabase.">
        <Text style={{ color: UI.text, fontWeight: "900", marginTop: 8 }}>{user?.email || "Usuário logado"}</Text>
        <Text style={{ color: UI.dim, marginTop: 6, lineHeight: 20 }}>
          Para preservar clientes, vendas e histórico financeiro, prefira trocar ou recuperar senha em vez de excluir usuários do Auth.
        </Text>
        <View style={{ marginTop: 14, gap: 10 }}>
          <AppButton title="Trocar minha senha" onPress={() => setChangePasswordOpen(true)} />
          <AppButton
            title={sendingRecovery ? "Enviando..." : "Enviar recuperação para meu e-mail"}
            variant="secondary"
            onPress={sendRecoveryToCurrentUser}
            disabled={sendingRecovery}
          />
          <AppButton title="Sair da conta" variant="danger" onPress={onLogout} />
        </View>
      </Card>

      <Card title="Próxima evolução" style={{ marginTop: 12 }}>
        <Text style={{ color: UI.muted, lineHeight: 20 }}>
          Esta versão já deixa pronto o fluxo de senha. Depois podemos evoluir para painel administrativo com usuário ativo/inativo, permissões e dados da equipe.
        </Text>
      </Card>

      <ChangePasswordModal
        visible={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        onChanged={onPasswordChanged}
      />
    </ScrollView>
  );
}

function SaleScreen({ clients, machines, sales, onCreateClient, onCreateSale, setTab, loading }) {
  const [clientMode, setClientMode] = useState("existing");
  const [clientId, setClientId] = useState("");
  const [newClientName, setNewClientName] = useState("");
  const [newClientPhone, setNewClientPhone] = useState("");
  const [newClientCpf, setNewClientCpf] = useState("");
  const [newClientProviderId, setNewClientProviderId] = useState("vrb");
  const [providerId, setProviderId] = useState("vrb");
  const [machineId, setMachineId] = useState("");
  const [vaCents, setVaCents] = useState(0);
  const [vrCents, setVrCents] = useState(0);
  const [faceCents, setFaceCents] = useState(0);
  const [salePctText, setSalePctText] = useState("15");
  const [dateText, setDateText] = useState(dateInputValue());
  const [timeText, setTimeText] = useState(timeInputValue());
  const [useNow, setUseNow] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!clientId && clients.length) setClientId(clients[0].id);
  }, [clients, clientId]);

  useEffect(() => {
    if (!machineId && machines.length) setMachineId(machines[0].id);
  }, [machines, machineId]);

  useEffect(() => {
    if (clientMode !== "existing" || !clientId) return;
    const selectedClient = clients.find((c) => c.id === clientId);
    if (selectedClient?.defaultProviderId) setProviderId(selectedClient.defaultProviderId);
  }, [clientId, clientMode, clients]);

  useEffect(() => {
    if (clientMode === "new") setProviderId(newClientProviderId || "vrb");
  }, [clientMode, newClientProviderId]);

  const activeClients = useMemo(() => clients.filter((c) => c.active !== false), [clients]);
  const activeMachines = useMemo(() => machines.filter((m) => m.active !== false), [machines]);
  const totalFace = vaCents + vrCents > 0 ? vaCents + vrCents : faceCents;
  const salePct = pctTextToFloat(salePctText);
  const provider = providerById(providerId);
  const payout = Math.max(0, totalFace - Math.round(totalFace * salePct));
  const providerNet = Math.max(0, totalFace - Math.round(totalFace * provider.retentionPct));

  const submit = async () => {
    if (saving) return;
    if (totalFace <= 0) return alertBox("Valor inválido", "Informe VA/VR ou Valor Face maior que zero.");
    if (salePct <= 0) return alertBox("Percentual inválido", "Informe o percentual de venda. Exemplo: 15.");
    if (!machineId && activeMachines.length) return alertBox("Maquininha obrigatória", "Selecione a maquininha da venda.");

    setSaving(true);
    try {
      let finalClient = null;
      if (clientMode === "new") {
        const cleanName = normalizeText(newClientName);
        if (!cleanName) throw new Error("Informe o nome do novo cliente.");
        finalClient = await onCreateClient({ name: cleanName, phone: newClientPhone, cpf: newClientCpf, pixType: "cpf", pixKey: newClientCpf, defaultProviderId: newClientProviderId || providerId });
        setClientMode("existing");
        setClientId(finalClient.id);
      } else {
        finalClient = clients.find((c) => c.id === clientId) || null;
        if (!finalClient) throw new Error("Selecione um cliente. Caso seja novo, use 'Cadastrar cliente junto da venda'.");
      }

      const selectedMachine = activeMachines.find((m) => m.id === machineId) || machines.find((m) => m.id === machineId) || null;
      const finalDateISO = useNow ? new Date().toISOString() : combineDateTime(dateText, timeText);
      await onCreateSale({
        dateISO: finalDateISO,
        client: finalClient,
        machine: selectedMachine,
        providerId,
        vaCents,
        vrCents,
        faceCents: totalFace,
        salePct,
        retentionPct: provider.retentionPct,
      });

      setVaCents(0);
      setVrCents(0);
      setFaceCents(0);
      setSalePctText("15");
      setNewClientName("");
      setNewClientPhone("");
      setNewClientCpf("");
      setNewClientProviderId("vrb");
      setDateText(dateInputValue());
      setTimeText(timeInputValue());
    } catch (error) {
      alertBox("Não foi possível salvar", error.message || "Verifique os dados e tente novamente.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
      <Text style={{ color: UI.text, fontSize: 24, fontWeight: "900", marginBottom: 4 }}>Cadastrar venda</Text>
      <Text style={{ color: UI.muted, marginBottom: 14 }}>Agora a venda reaproveita clientes salvos no Supabase e separa por maquininha.</Text>

      <Card style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16 }}>Cliente</Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={{ color: UI.muted, marginRight: 8 }}>Novo</Text>
            <Switch value={clientMode === "new"} onValueChange={(v) => setClientMode(v ? "new" : "existing")} />
          </View>
        </View>

        {clientMode === "existing" ? (
          <>
            <SelectField
              label="Cliente já cadastrado"
              value={clientId}
              onChange={(v) => setClientId(String(v))}
              placeholder={activeClients.length ? "Selecione um cliente" : "Nenhum cliente cadastrado"}
              options={activeClients.map((c) => ({
                label: c.name,
                value: c.id,
                description: [displayClientPhone(c), displayClientCpf(c), c.defaultProviderId ? `Padrão: ${providerById(c.defaultProviderId).name}` : ""].filter(Boolean).join(" • "),
              }))}
            />
            {activeClients.length === 0 && (
              <AppButton title="Cadastrar primeiro cliente" variant="secondary" onPress={() => setClientMode("new")} />
            )}
          </>
        ) : (
          <>
            <Field label="Nome do cliente" value={newClientName} onChangeText={setNewClientName} placeholder="Ex.: João Silva" />
            <Field label="Telefone" value={newClientPhone} onChangeText={(text) => setNewClientPhone(formatPhoneBR(text))} placeholder="+55 (11) 99999-9999" keyboardType="phone-pad" maxLength={19} />
            <Field label="CPF" value={newClientCpf} onChangeText={(text) => setNewClientCpf(formatCpfBR(text))} placeholder="000.000.000-00" keyboardType="numeric" maxLength={14} />
            <SelectField
              label="Provedor / bandeira padrão do cliente"
              value={newClientProviderId}
              onChange={(v) => setNewClientProviderId(String(v))}
              options={PROVIDERS.map((p) => ({ label: p.name, value: p.id, description: `Retenção padrão: ${pctToLabel(p.retentionPct)}` }))}
            />
          </>
        )}
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16, marginBottom: 10 }}>Venda</Text>
        <SelectField
          label="Maquininha"
          value={machineId}
          onChange={(v) => setMachineId(String(v))}
          options={activeMachines.map((m) => ({ label: m.name, value: m.id, description: m.ownerName ? `Responsável: ${m.ownerName}` : "" }))}
          placeholder="Selecione a maquininha"
        />
        <SelectField
          label="Provedor / bandeira"
          value={providerId}
          onChange={(v) => setProviderId(String(v))}
          options={PROVIDERS.map((p) => ({ label: p.name, value: p.id, description: `Retenção padrão: ${pctToLabel(p.retentionPct)}` }))}
        />
        <MoneyField label="VA (R$)" cents={vaCents} setCents={setVaCents} />
        <MoneyField label="VR (R$)" cents={vrCents} setCents={setVrCents} />
        <MoneyField label="Valor face fallback (R$)" cents={faceCents} setCents={setFaceCents} />
        <Text style={{ color: UI.dim, marginTop: -4, marginBottom: 10 }}>
          O sistema usa VA + VR quando um deles for preenchido. Caso contrário, usa o valor face fallback.
        </Text>
        <Field label="% de venda" value={salePctText} onChangeText={setSalePctText} placeholder="Ex.: 15" keyboardType="numeric" />
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16 }}>Data e hora</Text>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={{ color: UI.muted, marginRight: 8 }}>Agora</Text>
            <Switch value={useNow} onValueChange={setUseNow} />
          </View>
        </View>
        <Field label="Data" value={dateText} onChangeText={setDateText} placeholder="DD/MM/AAAA" keyboardType="numbers-and-punctuation" />
        <Field label="Hora" value={timeText} onChangeText={setTimeText} placeholder="HH:MM" keyboardType="numbers-and-punctuation" />
      </Card>

      <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4, marginBottom: 12 }}>
        <View style={{ width: "50%", padding: 4 }}>
          <Card title="Face" value={centsToMoney(totalFace)} />
        </View>
        <View style={{ width: "50%", padding: 4 }}>
          <Card title="A pagar ao cliente" value={centsToMoney(payout)} subtitle={`Taxa venda: ${pctToLabel(salePct)}`} />
        </View>
        <View style={{ width: "100%", padding: 4 }}>
          <Card title="Após retenção da bandeira" value={centsToMoney(providerNet)} subtitle={`Retenção ${provider.name}: ${pctToLabel(provider.retentionPct)}`} />
        </View>
      </View>

      <AppButton title={saving || loading ? "Salvando..." : "Salvar venda"} onPress={submit} disabled={saving || loading} />

      <View style={{ marginTop: 18 }}>
        <Text style={{ color: UI.text, fontSize: 18, fontWeight: "900", marginBottom: 8 }}>Últimas vendas</Text>
        {sales.slice(0, 6).map((s) => {
          const n = saleNumbers(s);
          return (
            <Card key={s.id} style={{ marginBottom: 8 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: UI.text, fontWeight: "900" }}>{s.clientName}</Text>
                  <Text style={{ color: UI.muted, marginTop: 2 }}>{new Date(s.dateISO).toLocaleString("pt-BR")}</Text>
                  <Text style={{ color: UI.dim, marginTop: 2 }}>{s.machineName} • {providerById(s.providerId).name}</Text>
                </View>
                <Pill text={s.paid ? "Pago" : "Pendente"} tone={s.paid ? "success" : "warning"} />
              </View>
              <Text style={{ color: UI.text, marginTop: 8, fontWeight: "800" }}>Face {centsToMoney(n.gross)} • Pagar {centsToMoney(n.payout)}</Text>
            </Card>
          );
        })}
        <AppButton title="Ver todas as vendas" variant="secondary" onPress={() => setTab("sales")} />
      </View>
    </ScrollView>
  );
}


function ClientEditModal({ client, visible, onClose, onSave, loading }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [cpf, setCpf] = useState("");
  const [pixType, setPixType] = useState("cpf");
  const [pixKey, setPixKey] = useState("");
  const [defaultProviderId, setDefaultProviderId] = useState("vrb");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!client) return;
    setName(client.name || "");
    setPhone(formatPhoneBR(client.phone));
    setCpf(formatCpfBR(client.cpf));
    const nextPixType = client.pixType || "cpf";
    setPixType(nextPixType);
    setPixKey(formatPixKeyByType(nextPixType, client.pixKey));
    setDefaultProviderId(client.defaultProviderId || "vrb");
    setNotes(client.notes || "");
  }, [client]);

  const submit = async () => {
    if (!client || saving) return;
    if (!normalizeText(name)) return alertBox("Atenção", "Informe o nome do cliente.");
    setSaving(true);
    try {
      await onSave(client.id, { name, phone, cpf, pixType, pixKey, defaultProviderId, notes });
      onClose();
    } catch (error) {
      alertBox("Erro ao atualizar cliente", error.message || "Verifique os dados.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible && !!client} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.62)", justifyContent: "center", padding: 14 }}>
        <View style={{ maxHeight: "92%", backgroundColor: UI.panel, borderRadius: 18, borderWidth: 1, borderColor: UI.border, overflow: "hidden" }}>
          <View style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: UI.border }}>
            <Text style={{ color: UI.text, fontSize: 18, fontWeight: "900" }}>Editar cliente</Text>
            <Text style={{ color: UI.muted, marginTop: 2 }}>A alteração fica salva no Supabase e será usada nas próximas vendas.</Text>
          </View>
          <ScrollView contentContainerStyle={{ padding: 14 }}>
            <Field label="Nome" value={name} onChangeText={setName} placeholder="Nome do cliente" />
            <Field label="Telefone" value={phone} onChangeText={(text) => setPhone(formatPhoneBR(text))} placeholder="+55 (11) 99999-9999" keyboardType="phone-pad" maxLength={19} />
            <Field label="CPF" value={cpf} onChangeText={(text) => setCpf(formatCpfBR(text))} placeholder="000.000.000-00" keyboardType="numeric" maxLength={14} />
            <SelectField
              label="Tipo de chave PIX"
              value={pixType}
              onChange={(v) => setPixType(String(v))}
              options={[
                { label: "CPF", value: "cpf" },
                { label: "CNPJ", value: "cnpj" },
                { label: "Telefone", value: "phone" },
                { label: "E-mail", value: "email" },
                { label: "Aleatória", value: "random" },
              ]}
            />
            <Field label="Chave PIX" value={pixKey} onChangeText={(text) => setPixKey(formatPixKeyByType(pixType, text))} placeholder={pixPlaceholderByType(pixType)} keyboardType={pixKeyboardByType(pixType)} />
            <SelectField
              label="Provedor / bandeira padrão"
              value={defaultProviderId}
              onChange={(v) => setDefaultProviderId(String(v))}
              options={PROVIDERS.map((p) => ({ label: p.name, value: p.id, description: `Retenção padrão: ${pctToLabel(p.retentionPct)}` }))}
            />
            <Field label="Observações" value={notes} onChangeText={setNotes} placeholder="Opcional" multiline />
          </ScrollView>
          <View style={{ flexDirection: "row", padding: 12, borderTopWidth: 1, borderTopColor: UI.border, marginHorizontal: -4 }}>
            <View style={{ flex: 1, paddingHorizontal: 4 }}><AppButton title="Cancelar" variant="secondary" onPress={onClose} disabled={saving} /></View>
            <View style={{ flex: 1, paddingHorizontal: 4 }}><AppButton title={saving || loading ? "Salvando..." : "Salvar alterações"} onPress={submit} disabled={saving || loading} /></View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function SaleEditModal({ sale, clients, machines, visible, onClose, onSave, loading }) {
  const [clientId, setClientId] = useState("");
  const [machineId, setMachineId] = useState("");
  const [providerId, setProviderId] = useState("vrb");
  const [vaCents, setVaCents] = useState(0);
  const [vrCents, setVrCents] = useState(0);
  const [faceCents, setFaceCents] = useState(0);
  const [salePctText, setSalePctText] = useState("15");
  const [dateText, setDateText] = useState(dateInputValue());
  const [timeText, setTimeText] = useState(timeInputValue());
  const [paid, setPaid] = useState(false);
  const [paidAmountCents, setPaidAmountCents] = useState(0);
  const [lastAutoClientId, setLastAutoClientId] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!sale) return;
    const d = new Date(sale.dateISO || new Date());
    setClientId(sale.clientId || "");
    setMachineId(sale.machineId || "");
    setProviderId(sale.providerId || "vrb");
    setLastAutoClientId(sale.clientId || "");
    setVaCents(Number(sale.vaCents) || 0);
    setVrCents(Number(sale.vrCents) || 0);
    setFaceCents(Number(sale.faceCents) || 0);
    setSalePctText(((Number(sale.salePct) || 0) * 100).toLocaleString("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 4 }));
    setDateText(dateInputValue(d));
    setTimeText(timeInputValue(d));
    setPaid(sale.paid === true);
    setPaidAmountCents(sale.paidAmountCents == null ? saleNumbers(sale).payout : Number(sale.paidAmountCents) || 0);
  }, [sale]);

  const activeClients = useMemo(() => clients.filter((c) => c.active !== false), [clients]);
  const activeMachines = useMemo(() => machines.filter((m) => m.active !== false), [machines]);

  useEffect(() => {
    if (!clientId || clientId === lastAutoClientId) return;
    const selectedClient = clients.find((c) => c.id === clientId);
    if (selectedClient?.defaultProviderId) setProviderId(selectedClient.defaultProviderId);
    setLastAutoClientId(clientId);
  }, [clientId, clients, lastAutoClientId]);
  const totalFace = vaCents + vrCents > 0 ? vaCents + vrCents : faceCents;
  const salePct = pctTextToFloat(salePctText);
  const provider = providerById(providerId);
  const preview = saleNumbers({ faceCents: totalFace, salePct, retentionPct: provider.retentionPct });

  const submit = async () => {
    if (!sale || saving) return;
    if (totalFace <= 0) return alertBox("Valor inválido", "Informe VA/VR ou Valor Face maior que zero.");
    if (salePct <= 0) return alertBox("Percentual inválido", "Informe o percentual de venda. Exemplo: 15.");
    const selectedClient = activeClients.find((c) => c.id === clientId) || clients.find((c) => c.id === clientId) || null;
    const selectedMachine = activeMachines.find((m) => m.id === machineId) || machines.find((m) => m.id === machineId) || null;
    if (!selectedClient) return alertBox("Cliente obrigatório", "Selecione um cliente válido.");
    if (!selectedMachine) return alertBox("Maquininha obrigatória", "Selecione uma maquininha válida.");

    setSaving(true);
    try {
      await onSave(sale.id, {
        dateISO: combineDateTime(dateText, timeText),
        client: selectedClient,
        machine: selectedMachine,
        providerId,
        vaCents,
        vrCents,
        faceCents: totalFace,
        salePct,
        retentionPct: provider.retentionPct,
        paid,
        paidAmountCents: paid ? (paidAmountCents || preview.payout) : null,
      });
      onClose();
    } catch (error) {
      alertBox("Erro ao atualizar venda", error.message || "Verifique os dados.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible && !!sale} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.62)", justifyContent: "center", padding: 14 }}>
        <View style={{ maxHeight: "94%", backgroundColor: UI.panel, borderRadius: 18, borderWidth: 1, borderColor: UI.border, overflow: "hidden" }}>
          <View style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: UI.border }}>
            <Text style={{ color: UI.text, fontSize: 18, fontWeight: "900" }}>Editar venda</Text>
            <Text style={{ color: UI.muted, marginTop: 2 }}>Corrija cliente, valores, data, provedor, maquininha e status.</Text>
          </View>
          <ScrollView contentContainerStyle={{ padding: 14 }}>
            <SelectField
              label="Cliente"
              value={clientId}
              onChange={(v) => setClientId(String(v))}
              placeholder="Selecione um cliente"
              options={clients.map((c) => ({ label: c.name, value: c.id, description: [displayClientPhone(c), displayClientCpf(c), c.defaultProviderId ? `Padrão: ${providerById(c.defaultProviderId).name}` : ""].filter(Boolean).join(" • ") }))}
            />
            <SelectField
              label="Maquininha"
              value={machineId}
              onChange={(v) => setMachineId(String(v))}
              placeholder="Selecione a maquininha"
              options={machines.map((m) => ({ label: m.name, value: m.id, description: m.ownerName ? `Responsável: ${m.ownerName}` : "" }))}
            />
            <SelectField
              label="Provedor / bandeira"
              value={providerId}
              onChange={(v) => setProviderId(String(v))}
              options={PROVIDERS.map((p) => ({ label: p.name, value: p.id, description: `Retenção padrão: ${pctToLabel(p.retentionPct)}` }))}
            />
            <MoneyField label="VA (R$)" cents={vaCents} setCents={setVaCents} />
            <MoneyField label="VR (R$)" cents={vrCents} setCents={setVrCents} />
            <MoneyField label="Valor face fallback (R$)" cents={faceCents} setCents={setFaceCents} />
            <Field label="% de venda" value={salePctText} onChangeText={setSalePctText} placeholder="Ex.: 15" keyboardType="numeric" />
            <Field label="Data" value={dateText} onChangeText={setDateText} placeholder="DD/MM/AAAA" keyboardType="numbers-and-punctuation" />
            <Field label="Hora" value={timeText} onChangeText={setTimeText} placeholder="HH:MM" keyboardType="numbers-and-punctuation" />
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginVertical: 10 }}>
              <Text style={{ color: UI.muted, fontWeight: "900" }}>Venda já paga?</Text>
              <Switch value={paid} onValueChange={setPaid} />
            </View>
            {paid && <MoneyField label="Valor pago/transferido ao cliente (R$)" cents={paidAmountCents} setCents={setPaidAmountCents} />}
            <Card style={{ marginTop: 6, backgroundColor: UI.panel2 }}>
              <Text style={{ color: UI.text, fontWeight: "900" }}>Prévia: Face {centsToMoney(totalFace)} • Pagar cliente {centsToMoney(preview.payout)}</Text>
              <Text style={{ color: UI.muted, marginTop: 4 }}>Retenção da bandeira: {pctToLabel(provider.retentionPct)} • Lucro previsto no recebível: {centsToMoney(Math.max(0, preview.afterProvider - preview.payout))}</Text>
            </Card>
          </ScrollView>
          <View style={{ flexDirection: "row", padding: 12, borderTopWidth: 1, borderTopColor: UI.border, marginHorizontal: -4 }}>
            <View style={{ flex: 1, paddingHorizontal: 4 }}><AppButton title="Cancelar" variant="secondary" onPress={onClose} disabled={saving} /></View>
            <View style={{ flex: 1, paddingHorizontal: 4 }}><AppButton title={saving || loading ? "Salvando..." : "Salvar alterações"} onPress={submit} disabled={saving || loading} /></View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ClientsScreen({ clients, sales, onCreateClient, onUpdateClient, loading }) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [cpf, setCpf] = useState("");
  const [pixType, setPixType] = useState("cpf");
  const [pixKey, setPixKey] = useState("");
  const [defaultProviderId, setDefaultProviderId] = useState("vrb");
  const [notes, setNotes] = useState("");
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingClient, setEditingClient] = useState(null);

  const aggregates = useMemo(() => {
    const map = new Map();
    clients.forEach((c) => map.set(c.id, { total: 0, pending: 0, paid: 0, count: 0 }));
    sales.forEach((s) => {
      if (!s.clientId || !map.has(s.clientId)) return;
      const n = saleNumbers(s);
      const row = map.get(s.clientId);
      row.total += n.gross;
      row.count += 1;
      if (s.paid) row.paid += s.paidAmountCents || n.payout;
      else row.pending += n.payout;
    });
    return map;
  }, [clients, sales]);

  const filtered = useMemo(() => {
    const q = normalizeText(query).toLowerCase();
    if (!q) return clients;
    return clients.filter((c) => [c.name, c.phone, displayClientPhone(c), c.cpf, displayClientCpf(c), c.pixKey, displayClientPix(c), providerById(c.defaultProviderId).name, c.notes].join(" ").toLowerCase().includes(q));
  }, [clients, query]);

  const submit = async () => {
    if (saving) return;
    const cleanName = normalizeText(name);
    if (!cleanName) return alertBox("Atenção", "Informe o nome do cliente.");
    setSaving(true);
    try {
      await onCreateClient({ name: cleanName, phone, cpf, pixType, pixKey, defaultProviderId, notes });
      setName("");
      setPhone("");
      setCpf("");
      setPixType("cpf");
      setPixKey("");
      setDefaultProviderId("vrb");
      setNotes("");
    } catch (error) {
      alertBox("Erro ao salvar cliente", error.message || "Verifique os dados.");
    } finally {
      setSaving(false);
    }
  };

  const copyPix = async (client) => {
    const pix = displayClientPix(client);
    if (!pix) return alertBox("Pix não cadastrado", "Este cliente ainda não possui chave Pix cadastrada.");
    try {
      const copied = await copyTextToClipboard(pix);
      if (copied) return alertBox("Pix copiado", `Chave Pix de ${client.name} copiada.`);
    } catch {}
    alertBox("Chave Pix", pix);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
      <Text style={{ color: UI.text, fontSize: 24, fontWeight: "900", marginBottom: 4 }}>Clientes</Text>
      <Text style={{ color: UI.muted, marginBottom: 14 }}>Clientes ficam persistidos no Supabase e podem ser reutilizados nas vendas.</Text>

      <ClientEditModal
        client={editingClient}
        visible={!!editingClient}
        onClose={() => setEditingClient(null)}
        onSave={onUpdateClient}
        loading={loading}
      />

      <Card style={{ marginBottom: 12 }}>
        <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16, marginBottom: 10 }}>Novo cliente</Text>
        <Field label="Nome" value={name} onChangeText={setName} placeholder="Nome do cliente" />
        <Field label="Telefone" value={phone} onChangeText={(text) => setPhone(formatPhoneBR(text))} placeholder="+55 (11) 99999-9999" keyboardType="phone-pad" maxLength={19} />
        <Field label="CPF" value={cpf} onChangeText={(text) => setCpf(formatCpfBR(text))} placeholder="000.000.000-00" keyboardType="numeric" maxLength={14} />
        <SelectField
          label="Tipo de chave PIX"
          value={pixType}
          onChange={(v) => setPixType(String(v))}
          options={[
            { label: "CPF", value: "cpf" },
            { label: "CNPJ", value: "cnpj" },
            { label: "Telefone", value: "phone" },
            { label: "E-mail", value: "email" },
            { label: "Aleatória", value: "random" },
          ]}
        />
        <Field label="Chave PIX" value={pixKey} onChangeText={(text) => setPixKey(formatPixKeyByType(pixType, text))} placeholder={pixPlaceholderByType(pixType)} keyboardType={pixKeyboardByType(pixType)} />
        <SelectField
          label="Provedor / bandeira padrão"
          value={defaultProviderId}
          onChange={(v) => setDefaultProviderId(String(v))}
          options={PROVIDERS.map((p) => ({ label: p.name, value: p.id, description: `Retenção padrão: ${pctToLabel(p.retentionPct)}` }))}
        />
        <Field label="Observações" value={notes} onChangeText={setNotes} placeholder="Opcional" multiline />
        <AppButton title={saving || loading ? "Salvando..." : "Salvar cliente"} onPress={submit} disabled={saving || loading} />
      </Card>

      <Field label="Buscar cliente" value={query} onChangeText={setQuery} placeholder="Nome, telefone, CPF ou PIX" />

      {filtered.length === 0 ? (
        <Card><Text style={{ color: UI.muted }}>Nenhum cliente encontrado.</Text></Card>
      ) : (
        filtered.map((c) => {
          const ag = aggregates.get(c.id) || { total: 0, pending: 0, paid: 0, count: 0 };
          return (
            <Card key={c.id} style={{ marginBottom: 8, opacity: c.active ? 1 : 0.58 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16 }}>{c.name}</Text>
                  {!!displayClientPhone(c) && <Text style={{ color: UI.muted, marginTop: 2 }}>Tel.: {displayClientPhone(c)}</Text>}
                  {!!displayClientCpf(c) && <Text style={{ color: UI.muted, marginTop: 2 }}>CPF: {displayClientCpf(c)}</Text>}
                  {!!displayClientPix(c) && <Text style={{ color: UI.dim, marginTop: 2 }}>PIX: {displayClientPix(c)}</Text>}
                  {!!c.defaultProviderId && <Text style={{ color: UI.dim, marginTop: 2 }}>Provedor padrão: {providerById(c.defaultProviderId).name}</Text>}
                </View>
                <Pill text={c.active ? "Ativo" : "Inativo"} tone={c.active ? "success" : "danger"} />
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 10 }}>
                <Text style={{ color: UI.text, fontWeight: "800", marginRight: 12 }}>Vendas: {ag.count}</Text>
                <Text style={{ color: UI.text, fontWeight: "800", marginRight: 12 }}>Total: {centsToMoney(ag.total)}</Text>
                <Text style={{ color: UI.warning, fontWeight: "800" }}>Pendente: {centsToMoney(ag.pending)}</Text>
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 10, marginHorizontal: -4 }}>
                <View style={{ width: "50%", padding: 4 }}>
                  <AppButton
                    title="Copiar Pix"
                    variant="secondary"
                    onPress={() => copyPix(c)}
                  />
                </View>
                <View style={{ width: "50%", padding: 4 }}>
                  <AppButton
                    title="Editar cliente"
                    variant="secondary"
                    onPress={() => setEditingClient(c)}
                  />
                </View>
                <View style={{ width: "50%", padding: 4 }}>
                  <AppButton
                    title={c.active ? "Desativar" : "Reativar"}
                    variant="secondary"
                    onPress={() => onUpdateClient(c.id, { active: !c.active })}
                  />
                </View>
              </View>
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

function SalesScreen({ sales, clients, machines, onUpdateSale, onMarkPaid, onDeleteSale, loading }) {
  const [status, setStatus] = useState("all");
  const [machineFilter, setMachineFilter] = useState("all");
  const [period, setPeriod] = useState(currentMonthKey());
  const [editingSale, setEditingSale] = useState(null);

  const periodOptions = useMemo(() => {
    const keys = new Set([currentMonthKey()]);
    sales.forEach((s) => keys.add(monthKey(s.dateISO)));
    return Array.from(keys)
      .sort((a, b) => b.localeCompare(a))
      .map((k) => {
        const [year, month] = k.split("-");
        return { label: `${MONTHS[Number(month) - 1]}/${year}`, value: k };
      });
  }, [sales]);

  const filtered = useMemo(() => {
    return sales.filter((s) => {
      if (period !== "all" && monthKey(s.dateISO) !== period) return false;
      if (status === "paid" && !s.paid) return false;
      if (status === "pending" && s.paid) return false;
      if (machineFilter !== "all" && String(s.machineId || s.machineName) !== String(machineFilter)) return false;
      return true;
    });
  }, [sales, status, machineFilter, period]);

  const totals = useMemo(() => {
    return filtered.reduce(
      (acc, s) => {
        const n = saleNumbers(s);
        acc.gross += n.gross;
        acc.payout += n.payout;
        acc.saleFee += n.saleFee;
        if (s.paid) acc.paid += s.paidAmountCents || n.payout;
        else acc.pending += n.payout;
        return acc;
      },
      { gross: 0, payout: 0, saleFee: 0, paid: 0, pending: 0 }
    );
  }, [filtered]);

  const exportCsv = () => {
    const csv = buildSalesCsv(filtered);
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `vr-vendas-${period}-${status}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    alertBox("CSV gerado", csv.slice(0, 1200));
  };

  const generateNote = async (sale) => {
    const client = clients.find((c) => c.id === sale.clientId) || null;
    const note = buildSaleNote(sale, client);
    try {
      const copied = await copyTextToClipboard(note);
      if (copied) return alertBox("Nota copiada", "A nota da venda foi copiada para a área de transferência.");
    } catch {}
    alertBox("Nota da venda", note);
  };

  const copySalePix = async (sale) => {
    const client = clients.find((c) => c.id === sale.clientId) || null;
    const pix = displayClientPix(client);
    if (!pix) return alertBox("Pix não cadastrado", "O cliente desta venda não possui chave Pix cadastrada.");
    try {
      const copied = await copyTextToClipboard(pix);
      if (copied) return alertBox("Pix copiado", `Chave Pix de ${client?.name || sale.clientName} copiada.`);
    } catch {}
    alertBox("Chave Pix", pix);
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
      <Text style={{ color: UI.text, fontSize: 24, fontWeight: "900", marginBottom: 4 }}>Vendas</Text>
      <Text style={{ color: UI.muted, marginBottom: 14 }}>Filtre por período, status e maquininha. Exporte para conferir fechamento.</Text>

      <SaleEditModal
        sale={editingSale}
        clients={clients}
        machines={machines}
        visible={!!editingSale}
        onClose={() => setEditingSale(null)}
        onSave={onUpdateSale}
        loading={loading}
      />

      <Card style={{ marginBottom: 12 }}>
        <SelectField
          label="Período"
          value={period}
          onChange={(v) => setPeriod(String(v))}
          options={[{ label: "Todos", value: "all" }, ...periodOptions]}
        />
        <SelectField
          label="Status"
          value={status}
          onChange={(v) => setStatus(String(v))}
          options={[
            { label: "Todos", value: "all" },
            { label: "Pendentes", value: "pending" },
            { label: "Pagas", value: "paid" },
          ]}
        />
        <SelectField
          label="Maquininha"
          value={machineFilter}
          onChange={(v) => setMachineFilter(String(v))}
          options={[
            { label: "Todas", value: "all" },
            ...machines.map((m) => ({ label: m.name, value: m.id, description: m.ownerName ? `Responsável: ${m.ownerName}` : "" })),
          ]}
        />
        <AppButton title="Exportar CSV" variant="secondary" onPress={exportCsv} />
      </Card>

      <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4, marginBottom: 12 }}>
        <View style={{ width: "50%", padding: 4 }}><Card title="Vendas" value={String(filtered.length)} /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Face" value={centsToMoney(totals.gross)} /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Pendente" value={centsToMoney(totals.pending)} /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Pago" value={centsToMoney(totals.paid)} /></View>
      </View>

      {filtered.length === 0 ? (
        <Card><Text style={{ color: UI.muted }}>Nenhuma venda encontrada para este filtro.</Text></Card>
      ) : (
        filtered.map((s) => {
          const n = saleNumbers(s);
          return (
            <Card key={s.id} style={{ marginBottom: 8 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16 }}>{s.clientName}</Text>
                  <Text style={{ color: UI.muted, marginTop: 2 }}>{new Date(s.dateISO).toLocaleString("pt-BR")}</Text>
                  <Text style={{ color: UI.dim, marginTop: 2 }}>{s.machineName} {s.machineOwner ? `• ${s.machineOwner}` : ""}</Text>
                  <Text style={{ color: UI.dim, marginTop: 2 }}>{providerById(s.providerId).name}</Text>
                </View>
                <Pill text={s.paid ? "Pago" : "Pendente"} tone={s.paid ? "success" : "warning"} />
              </View>
              <View style={{ marginTop: 10 }}>
                <Text style={{ color: UI.text, fontWeight: "900" }}>Face: {centsToMoney(n.gross)}</Text>
                <Text style={{ color: UI.muted, marginTop: 2 }}>Taxa venda: {pctToLabel(s.salePct)} • {centsToMoney(n.saleFee)}</Text>
                <Text style={{ color: UI.text, marginTop: 2, fontWeight: "900" }}>A pagar: {centsToMoney(n.payout)}</Text>
                {s.paidAtISO && <Text style={{ color: UI.success, marginTop: 2 }}>Pago em {new Date(s.paidAtISO).toLocaleString("pt-BR")}</Text>}
              </View>
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 12, marginHorizontal: -4 }}>
                <View style={{ width: "50%", padding: 4 }}>
                  <AppButton title="Gerar nota" variant="secondary" onPress={() => generateNote(s)} />
                </View>
                <View style={{ width: "50%", padding: 4 }}>
                  <AppButton title="Copiar Pix" variant="secondary" onPress={() => copySalePix(s)} />
                </View>
                <View style={{ width: "50%", padding: 4 }}>
                  <AppButton title="Editar" variant="secondary" onPress={() => setEditingSale(s)} />
                </View>
                {!s.paid && (
                  <View style={{ width: "50%", padding: 4 }}>
                    <AppButton title="Marcar pago" onPress={() => onMarkPaid(s)} />
                  </View>
                )}
                <View style={{ width: s.paid ? "100%" : "50%", padding: 4 }}>
                  <AppButton title="Excluir" variant="danger" onPress={() => onDeleteSale(s)} />
                </View>
              </View>
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

function CalendarReceivablesScreen({ sales, machines, onMarkPaid }) {
  const today = useMemo(() => new Date(), []);
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1);
  const [selectedDay, setSelectedDay] = useState(null);
  const [pendingOnly, setPendingOnly] = useState(false);
  const [machineFilter, setMachineFilter] = useState("all");

  const enriched = useMemo(() => sales.map(enrichReceivable), [sales]);

  const yearOptions = useMemo(() => {
    const years = new Set([today.getFullYear() - 1, today.getFullYear(), today.getFullYear() + 1]);
    enriched.forEach((s) => years.add(s.dueY));
    return Array.from(years).sort((a, b) => b - a).map((y) => ({ label: String(y), value: String(y) }));
  }, [enriched, today]);

  const monthOptions = useMemo(() => MONTHS.map((m, idx) => ({ label: m, value: String(idx + 1) })), []);

  const monthReceivables = useMemo(() => {
    return enriched
      .filter((s) => {
        if (s.dueY !== selectedYear || s.dueM !== selectedMonth) return false;
        if (pendingOnly && s.paid) return false;
        if (machineFilter !== "all" && String(s.machineId || s.machineName) !== String(machineFilter)) return false;
        return true;
      })
      .sort((a, b) => new Date(a.dueDateISO).getTime() - new Date(b.dueDateISO).getTime());
  }, [enriched, machineFilter, pendingOnly, selectedMonth, selectedYear]);

  const totals = useMemo(() => {
    return monthReceivables.reduce(
      (acc, s) => {
        acc.count += 1;
        acc.face += s.faceCents || 0;
        acc.receive += s.receiveCents || 0;
        acc.transferClient += s.transferClientCents || 0;
        acc.profit += s.profitCents || 0;
        if (s.paid) acc.paid += s.receiveCents || 0;
        else acc.pending += s.receiveCents || 0;
        return acc;
      },
      { count: 0, face: 0, receive: 0, transferClient: 0, profit: 0, paid: 0, pending: 0 }
    );
  }, [monthReceivables]);

  const byDay = useMemo(() => {
    const map = new Map();
    monthReceivables.forEach((s) => {
      const day = s.dueD;
      if (!map.has(day)) map.set(day, { count: 0, receive: 0, profit: 0, pending: 0, items: [] });
      const row = map.get(day);
      row.count += 1;
      row.receive += s.receiveCents || 0;
      row.profit += s.profitCents || 0;
      if (!s.paid) row.pending += s.receiveCents || 0;
      row.items.push(s);
    });
    return map;
  }, [monthReceivables]);

  const selectedItems = useMemo(() => {
    if (!selectedDay) return monthReceivables;
    return monthReceivables.filter((s) => s.dueD === selectedDay);
  }, [monthReceivables, selectedDay]);

  const selectedTotals = useMemo(() => {
    return selectedItems.reduce(
      (acc, s) => {
        acc.face += s.faceCents || 0;
        acc.receive += s.receiveCents || 0;
        acc.transferClient += s.transferClientCents || 0;
        acc.profit += s.profitCents || 0;
        return acc;
      },
      { face: 0, receive: 0, transferClient: 0, profit: 0 }
    );
  }, [selectedItems]);

  const weeks = useMemo(() => buildCalendarWeeks(selectedYear, selectedMonth), [selectedMonth, selectedYear]);
  const header = `${MONTHS[selectedMonth - 1]} / ${selectedYear}`;

  const goMonth = (delta) => {
    const d = new Date(selectedYear, selectedMonth - 1 + delta, 1);
    setSelectedYear(d.getFullYear());
    setSelectedMonth(d.getMonth() + 1);
    setSelectedDay(null);
  };

  const goToday = () => {
    const d = new Date();
    setSelectedYear(d.getFullYear());
    setSelectedMonth(d.getMonth() + 1);
    setSelectedDay(d.getDate());
  };

  const exportCsv = () => {
    const csv = buildReceivablesCsv(selectedItems);
    if (Platform.OS === "web" && typeof document !== "undefined") {
      const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `recebiveis-${selectedYear}-${pad2(selectedMonth)}${selectedDay ? `-${pad2(selectedDay)}` : ""}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    alertBox("CSV gerado", csv.slice(0, 1200));
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
      <Text style={{ color: UI.text, fontSize: 24, fontWeight: "900", marginBottom: 4 }}>Calendário de Recebíveis</Text>
      <Text style={{ color: UI.muted, marginBottom: 14 }}>
        Controle quando o dinheiro retorna, quanto entra líquido e quanto fica de lucro no VR-VENDAS.
      </Text>

      <Card style={{ marginBottom: 12 }}>
        <Text style={{ color: UI.text, fontSize: 20, fontWeight: "900" }}>{header}</Text>
        <Text style={{ color: UI.dim, marginTop: 8, lineHeight: 18 }}>
          Regra: Caju e Flash recebem em D+1 no próximo dia útil. Demais provedores seguem D+15 no próximo dia útil. Vou receber = Face - retenção do provedor.
        </Text>

        <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4, marginTop: 12 }}>
          <View style={{ width: "50%", padding: 4 }}>
            <AppButton title="◀ Mês" variant="secondary" onPress={() => goMonth(-1)} />
          </View>
          <View style={{ width: "50%", padding: 4 }}>
            <AppButton title="Mês ▶" variant="secondary" onPress={() => goMonth(1)} />
          </View>
        </View>

        <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4, marginTop: 2 }}>
          <View style={{ width: "50%", padding: 4 }}>
            <SelectField label="Mês" value={String(selectedMonth)} onChange={(v) => { setSelectedMonth(Number(v)); setSelectedDay(null); }} options={monthOptions} />
          </View>
          <View style={{ width: "50%", padding: 4 }}>
            <SelectField label="Ano" value={String(selectedYear)} onChange={(v) => { setSelectedYear(Number(v)); setSelectedDay(null); }} options={yearOptions} />
          </View>
        </View>

        <SelectField
          label="Maquininha"
          value={machineFilter}
          onChange={(v) => { setMachineFilter(String(v)); setSelectedDay(null); }}
          options={[
            { label: "Todas", value: "all" },
            ...machines.map((m) => ({ label: m.name, value: m.id, description: m.ownerName ? `Responsável: ${m.ownerName}` : "" })),
          ]}
        />

        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 2 }}>
          <AppButton title="Hoje" variant="secondary" onPress={goToday} style={{ minWidth: 96 }} />
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={{ color: UI.muted, fontWeight: "800", marginRight: 8 }}>Somente pendentes</Text>
            <Switch value={pendingOnly} onValueChange={(v) => { setPendingOnly(v); setSelectedDay(null); }} />
          </View>
        </View>
      </Card>

      <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4, marginBottom: 12 }}>
        <View style={{ width: "50%", padding: 4 }}><Card title="Vendi (Face)" value={centsToMoney(totals.face)} subtitle={`${totals.count} recebível(is)`} /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Vou receber" value={centsToMoney(totals.receive)} subtitle={`Pendente: ${centsToMoney(totals.pending)}`} /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Transferido ao cliente" value={centsToMoney(totals.transferClient)} /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Lucro" value={centsToMoney(totals.profit)} /></View>
      </View>

      <Card style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 8 }}>
          {["SEG", "TER", "QUA", "QUI", "SEX", "SÁB", "DOM"].map((d) => (
            <Text key={d} style={{ flex: 1, textAlign: "center", color: UI.dim, fontWeight: "900", fontSize: 11 }}>{d}</Text>
          ))}
        </View>
        {weeks.map((week, wi) => (
          <View key={`week-${wi}`} style={{ flexDirection: "row" }}>
            {week.map((cell) => {
              if (cell.kind === "empty") return <View key={cell.key} style={{ flex: 1, aspectRatio: 1, margin: 3 }} />;
              const dayInfo = byDay.get(cell.day);
              const active = selectedDay === cell.day;
              const hasItems = !!dayInfo?.count;
              return (
                <Pressable
                  key={cell.key}
                  onPress={() => setSelectedDay((prev) => (prev === cell.day ? null : cell.day))}
                  style={({ pressed }) => ({
                    flex: 1,
                    aspectRatio: 1,
                    margin: 3,
                    borderRadius: 12,
                    borderWidth: cell.isToday ? 2 : 1,
                    borderColor: active ? UI.info : cell.isToday ? UI.warning : hasItems ? UI.info : UI.border,
                    backgroundColor: active ? "#1e293b" : UI.bg2,
                    opacity: pressed ? 0.75 : 1,
                    padding: 6,
                    justifyContent: "space-between",
                  })}
                >
                  <Text style={{ color: UI.text, fontWeight: "900", fontSize: 12 }}>{cell.day}</Text>
                  {hasItems ? (
                    <View>
                      <Text style={{ color: UI.info, fontWeight: "900", fontSize: 10 }} numberOfLines={1}>{centsToMoney(dayInfo.receive)}</Text>
                      <Text style={{ color: UI.muted, fontSize: 9 }} numberOfLines={1}>{dayInfo.count} item(ns)</Text>
                    </View>
                  ) : (
                    <Text style={{ color: UI.dim, fontSize: 9 }}>—</Text>
                  )}
                </Pressable>
              );
            })}
          </View>
        ))}
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: UI.text, fontSize: 18, fontWeight: "900" }}>
              {selectedDay ? `Recebíveis de ${pad2(selectedDay)}/${pad2(selectedMonth)}` : "Recebíveis do mês"}
            </Text>
            <Text style={{ color: UI.dim, marginTop: 4 }}>
              Vou receber: {centsToMoney(selectedTotals.receive)} • Lucro: {centsToMoney(selectedTotals.profit)}
            </Text>
          </View>
          <AppButton title="CSV" variant="secondary" onPress={exportCsv} style={{ minHeight: 38, minWidth: 72 }} />
        </View>
      </Card>

      {selectedItems.length === 0 ? (
        <Card><Text style={{ color: UI.muted }}>Nenhum recebível encontrado para este filtro.</Text></Card>
      ) : (
        selectedItems.map((s) => {
          const tone = s.paid ? "success" : s.daysRemaining <= 0 ? "danger" : s.daysRemaining <= 3 ? "warning" : "info";
          return (
            <Card key={s.id} style={{ marginBottom: 8 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16 }}>{s.clientName}</Text>
                  <Text style={{ color: UI.muted, marginTop: 2 }}>
                    Venda: {new Date(s.dateISO).toLocaleDateString("pt-BR")} • Recebo: {new Date(s.dueDateISO).toLocaleDateString("pt-BR")}
                  </Text>
                  <Text style={{ color: UI.dim, marginTop: 2 }}>{providerById(s.providerId).name} • {s.machineName}</Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Pill text={s.paid ? "Pago" : `Faltam ${s.daysRemaining}d`} tone={tone} />
                </View>
              </View>

              <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4, marginTop: 10 }}>
                <View style={{ width: "50%", padding: 4 }}>
                  <View style={{ backgroundColor: UI.bg2, borderWidth: 1, borderColor: UI.border, borderRadius: 12, padding: 10 }}>
                    <Text style={{ color: UI.muted, fontSize: 12 }}>Vou receber</Text>
                    <Text style={{ color: UI.text, fontWeight: "900", marginTop: 2 }}>{centsToMoney(s.receiveCents)}</Text>
                    <Text style={{ color: UI.dim, fontSize: 12, marginTop: 4 }}>Face: {centsToMoney(s.faceCents)}</Text>
                  </View>
                </View>
                <View style={{ width: "50%", padding: 4 }}>
                  <View style={{ backgroundColor: UI.bg2, borderWidth: 1, borderColor: UI.border, borderRadius: 12, padding: 10 }}>
                    <Text style={{ color: UI.muted, fontSize: 12 }}>Lucro</Text>
                    <Text style={{ color: UI.success, fontWeight: "900", marginTop: 2 }}>{centsToMoney(s.profitCents)}</Text>
                    <Text style={{ color: UI.dim, fontSize: 12, marginTop: 4 }}>Cliente: {centsToMoney(s.transferClientCents)}</Text>
                  </View>
                </View>
              </View>

              {!s.paid && (
                <View style={{ marginTop: 10 }}>
                  <AppButton title="Marcar venda como paga" onPress={() => onMarkPaid(s)} />
                </View>
              )}
            </Card>
          );
        })
      )}
    </ScrollView>
  );
}

function SummaryScreen({ sales, machines }) {
  const now = new Date();
  const [periodMode, setPeriodMode] = useState("month");
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);

  const yearOptions = useMemo(() => yearsFromSales(sales).map((y) => ({ label: String(y), value: y })), [sales]);
  const monthOptions = useMemo(() => MONTHS.map((m, index) => ({ label: m, value: index + 1 })), []);
  const periodModeOptions = useMemo(
    () => [
      { label: "Mês específico", value: "month", description: "Filtra por mês e ano" },
      { label: "Ano inteiro", value: "year", description: "Soma todos os meses do ano" },
      { label: "Todos os anos", value: "all", description: "Soma todo o histórico" },
    ],
    []
  );

  useEffect(() => {
    if (yearOptions.length && !yearOptions.some((opt) => Number(opt.value) === Number(selectedYear))) {
      setSelectedYear(Number(yearOptions[0].value));
    }
  }, [selectedYear, yearOptions]);

  const filtered = useMemo(
    () => filterSalesByPeriod(sales, periodMode, selectedYear, selectedMonth),
    [periodMode, sales, selectedMonth, selectedYear]
  );

  const byMachine = useMemo(() => aggregateSalesByMachine(filtered, machines), [filtered, machines]);
  const total = useMemo(() => aggregateSalesMetrics(filtered), [filtered]);
  const label = periodLabel(periodMode, selectedYear, selectedMonth);

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
      <Text style={{ color: UI.text, fontSize: 24, fontWeight: "900", marginBottom: 4 }}>Resumo</Text>
      <Text style={{ color: UI.muted, marginBottom: 14 }}>Fechamento por mês, por ano ou de todo o histórico.</Text>

      <Card style={{ marginBottom: 12 }}>
        <SelectField label="Período" value={periodMode} onChange={(v) => setPeriodMode(String(v))} options={periodModeOptions} />
        {periodMode !== "all" && <SelectField label="Ano" value={selectedYear} onChange={(v) => setSelectedYear(Number(v))} options={yearOptions} />}
        {periodMode === "month" && <SelectField label="Mês" value={selectedMonth} onChange={(v) => setSelectedMonth(Number(v))} options={monthOptions} />}
        <Text style={{ color: UI.info, fontWeight: "900", marginTop: 2 }}>Visualizando: {label}</Text>
      </Card>

      <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4, marginBottom: 12 }}>
        <View style={{ width: "50%", padding: 4 }}><Card title="Qtd. vendas" value={String(total.count)} subtitle={`${total.paidCount} pagas • ${total.pendingCount} pendentes`} /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Face total" value={centsToMoney(total.gross)} /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Vou receber" value={centsToMoney(total.receive)} subtitle="Face menos retenção da bandeira" /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Pagar clientes" value={centsToMoney(total.payout)} subtitle={`Pendente: ${centsToMoney(total.pendingPayout)}`} /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Lucro total" value={centsToMoney(total.profit)} subtitle={`Pendente: ${centsToMoney(total.pendingProfit)}`} /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Retenção provedor" value={centsToMoney(total.retentionFee)} /></View>
      </View>

      <Text style={{ color: UI.text, fontSize: 18, fontWeight: "900", marginBottom: 8 }}>Por maquininha</Text>
      {byMachine.length === 0 ? (
        <Card><Text style={{ color: UI.muted }}>Nenhuma venda no período selecionado.</Text></Card>
      ) : (
        byMachine.map((row) => (
          <Card key={row.machine.id} style={{ marginBottom: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16 }}>{row.machine.name}</Text>
                {!!row.machine.ownerName && <Text style={{ color: UI.muted, marginTop: 2 }}>Responsável: {row.machine.ownerName}</Text>}
              </View>
              <Pill text={`${row.metrics.count} venda(s)`} tone={row.metrics.pendingPayout > 0 ? "warning" : "success"} />
            </View>
            <View style={{ marginTop: 10 }}>
              <Text style={{ color: UI.text, fontWeight: "800" }}>Face: {centsToMoney(row.metrics.gross)}</Text>
              <Text style={{ color: UI.muted, marginTop: 2 }}>Vou receber: {centsToMoney(row.metrics.receive)}</Text>
              <Text style={{ color: UI.muted, marginTop: 2 }}>Retenção provedor: {centsToMoney(row.metrics.retentionFee)}</Text>
              <Text style={{ color: UI.text, marginTop: 2, fontWeight: "900" }}>Pagar clientes: {centsToMoney(row.metrics.payout)}</Text>
              <Text style={{ color: UI.success, marginTop: 2, fontWeight: "900" }}>Lucro: {centsToMoney(row.metrics.profit)}</Text>
              <Text style={{ color: UI.warning, marginTop: 2 }}>Lucro pendente: {centsToMoney(row.metrics.pendingProfit)}</Text>
            </View>
          </Card>
        ))
      )}
    </ScrollView>
  );
}

function MachineEditModal({ machine, visible, onClose, onSave, loading }) {
  const [name, setName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [notes, setNotes] = useState("");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!machine) return;
    setName(machine.name || "");
    setOwnerName(machine.ownerName || "");
    setNotes(machine.notes || "");
    setActive(machine.active !== false);
  }, [machine]);

  const submit = async () => {
    if (!machine || saving) return;
    const cleanName = normalizeText(name);
    if (!cleanName) return alertBox("Atenção", "Informe o nome da maquininha.");
    setSaving(true);
    try {
      await onSave(machine.id, {
        name: cleanName,
        ownerName: normalizeText(ownerName),
        notes: normalizeText(notes),
        active,
      });
      onClose();
    } catch (error) {
      alertBox("Erro ao atualizar maquininha", error.message || "Verifique os dados.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible && !!machine} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.62)", justifyContent: "center", padding: 14 }}>
        <View style={{ maxHeight: "92%", backgroundColor: UI.panel, borderRadius: 18, borderWidth: 1, borderColor: UI.border, overflow: "hidden" }}>
          <View style={{ padding: 14, borderBottomWidth: 1, borderBottomColor: UI.border }}>
            <Text style={{ color: UI.text, fontSize: 18, fontWeight: "900" }}>Editar maquininha</Text>
            <Text style={{ color: UI.muted, marginTop: 2 }}>Altere nome, responsável e observações.</Text>
          </View>
          <ScrollView contentContainerStyle={{ padding: 14 }}>
            <Field label="Nome da máquina" value={name} onChangeText={setName} placeholder="Ex.: Máquina do Math" />
            <Field label="Responsável" value={ownerName} onChangeText={setOwnerName} placeholder="Ex.: Math" />
            <Field label="Observações" value={notes} onChangeText={setNotes} placeholder="Opcional" multiline />
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginVertical: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: UI.text, fontWeight: "900" }}>Maquininha ativa</Text>
                <Text style={{ color: UI.dim, marginTop: 2 }}>Máquinas inativas não aparecem como opção principal em novas vendas.</Text>
              </View>
              <Switch value={active} onValueChange={setActive} />
            </View>
            <Card style={{ marginTop: 8, backgroundColor: UI.panel2 }}>
              <Text style={{ color: UI.text, fontWeight: "900" }}>Próxima etapa já prevista</Text>
              <Text style={{ color: UI.muted, marginTop: 4 }}>
                Depois podemos incluir CPF/CNPJ, banco, agência, conta, chave PIX e observações bancárias nesta mesma tela.
              </Text>
            </Card>
          </ScrollView>
          <View style={{ flexDirection: "row", padding: 12, borderTopWidth: 1, borderTopColor: UI.border, marginHorizontal: -4 }}>
            <View style={{ flex: 1, paddingHorizontal: 4 }}><AppButton title="Cancelar" variant="secondary" onPress={onClose} disabled={saving} /></View>
            <View style={{ flex: 1, paddingHorizontal: 4 }}><AppButton title={saving || loading ? "Salvando..." : "Salvar alterações"} onPress={submit} disabled={saving || loading} /></View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function MachinesScreen({ machines, sales, onCreateMachine, onUpdateMachine, loading }) {
  const now = new Date();
  const [name, setName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [editingMachine, setEditingMachine] = useState(null);
  const [periodMode, setPeriodMode] = useState("all");
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth() + 1);

  const yearOptions = useMemo(() => yearsFromSales(sales).map((y) => ({ label: String(y), value: y })), [sales]);
  const monthOptions = useMemo(() => MONTHS.map((m, index) => ({ label: m, value: index + 1 })), []);
  const periodModeOptions = useMemo(
    () => [
      { label: "Todos os anos", value: "all", description: "Lucro de todo o histórico" },
      { label: "Ano inteiro", value: "year", description: "Lucro do ano selecionado" },
      { label: "Mês específico", value: "month", description: "Lucro de um mês específico" },
    ],
    []
  );

  useEffect(() => {
    if (yearOptions.length && !yearOptions.some((opt) => Number(opt.value) === Number(selectedYear))) {
      setSelectedYear(Number(yearOptions[0].value));
    }
  }, [selectedYear, yearOptions]);

  const filteredSales = useMemo(
    () => filterSalesByPeriod(sales, periodMode, selectedYear, selectedMonth),
    [periodMode, sales, selectedMonth, selectedYear]
  );
  const machineRows = useMemo(() => aggregateSalesByMachine(filteredSales, machines), [filteredSales, machines]);
  const total = useMemo(() => aggregateSalesMetrics(filteredSales), [filteredSales]);
  const label = periodLabel(periodMode, selectedYear, selectedMonth);

  const submit = async () => {
    if (saving) return;
    const cleanName = normalizeText(name);
    if (!cleanName) return alertBox("Atenção", "Informe o nome da maquininha.");
    setSaving(true);
    try {
      await onCreateMachine({ name: cleanName, ownerName, notes });
      setName("");
      setOwnerName("");
      setNotes("");
    } catch (error) {
      alertBox("Erro ao salvar maquininha", error.message || "Verifique os dados.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: 14, paddingBottom: 40 }}>
      <Text style={{ color: UI.text, fontSize: 24, fontWeight: "900", marginBottom: 4 }}>Maquininhas</Text>
      <Text style={{ color: UI.muted, marginBottom: 14 }}>Edite máquinas e acompanhe lucro por máquina para agilizar transferências.</Text>

      <Card style={{ marginBottom: 12 }}>
        <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16, marginBottom: 10 }}>Filtro do lucro</Text>
        <SelectField label="Período" value={periodMode} onChange={(v) => setPeriodMode(String(v))} options={periodModeOptions} />
        {periodMode !== "all" && <SelectField label="Ano" value={selectedYear} onChange={(v) => setSelectedYear(Number(v))} options={yearOptions} />}
        {periodMode === "month" && <SelectField label="Mês" value={selectedMonth} onChange={(v) => setSelectedMonth(Number(v))} options={monthOptions} />}
        <Text style={{ color: UI.info, fontWeight: "900", marginTop: 2 }}>Visualizando: {label}</Text>
      </Card>

      <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4, marginBottom: 12 }}>
        <View style={{ width: "50%", padding: 4 }}><Card title="Lucro total" value={centsToMoney(total.profit)} subtitle={`${total.count} operação(ões)`} /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Pagar clientes" value={centsToMoney(total.payout)} subtitle={`Pendente: ${centsToMoney(total.pendingPayout)}`} /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Vou receber" value={centsToMoney(total.receive)} subtitle="Após retenção" /></View>
        <View style={{ width: "50%", padding: 4 }}><Card title="Lucro pendente" value={centsToMoney(total.pendingProfit)} subtitle="Em vendas ainda não pagas" /></View>
      </View>

      <Card style={{ marginBottom: 12 }}>
        <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16, marginBottom: 10 }}>Nova maquininha</Text>
        <Field label="Nome" value={name} onChangeText={setName} placeholder="Ex.: Máquina do Math" />
        <Field label="Responsável" value={ownerName} onChangeText={setOwnerName} placeholder="Ex.: Math" />
        <Field label="Observações" value={notes} onChangeText={setNotes} placeholder="Opcional" multiline />
        <AppButton title={saving || loading ? "Salvando..." : "Salvar maquininha"} onPress={submit} disabled={saving || loading} />
      </Card>

      <Text style={{ color: UI.text, fontSize: 18, fontWeight: "900", marginBottom: 8 }}>Resultado por máquina</Text>
      {machineRows.length === 0 ? (
        <Card><Text style={{ color: UI.muted }}>Nenhuma maquininha ou operação encontrada.</Text></Card>
      ) : (
        machineRows.map((row) => (
          <Card key={row.machine.id} style={{ marginBottom: 8, opacity: row.machine.active ? 1 : 0.62 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16 }}>{row.machine.name}</Text>
                {!!row.machine.ownerName && <Text style={{ color: UI.muted, marginTop: 2 }}>Responsável: {row.machine.ownerName}</Text>}
                {!!row.machine.notes && <Text style={{ color: UI.dim, marginTop: 2 }}>{row.machine.notes}</Text>}
              </View>
              <Pill text={row.machine.active ? "Ativa" : "Inativa"} tone={row.machine.active ? "success" : "danger"} />
            </View>

            <View style={{ marginTop: 10, backgroundColor: UI.panel2, borderRadius: 12, padding: 10, borderWidth: 1, borderColor: UI.border }}>
              <Text style={{ color: UI.success, fontWeight: "900", fontSize: 17 }}>Lucro da máquina: {centsToMoney(row.metrics.profit)}</Text>
              <Text style={{ color: UI.muted, marginTop: 4 }}>Operações: {row.metrics.count} • Face: {centsToMoney(row.metrics.gross)}</Text>
              <Text style={{ color: UI.muted, marginTop: 2 }}>Vou receber: {centsToMoney(row.metrics.receive)} • Retenção: {centsToMoney(row.metrics.retentionFee)}</Text>
              <Text style={{ color: UI.text, marginTop: 2, fontWeight: "900" }}>Transferir aos clientes: {centsToMoney(row.metrics.payout)}</Text>
              <Text style={{ color: UI.warning, marginTop: 2 }}>Transferência pendente: {centsToMoney(row.metrics.pendingPayout)} • Lucro pendente: {centsToMoney(row.metrics.pendingProfit)}</Text>
            </View>

            <View style={{ flexDirection: "row", marginTop: 10, marginHorizontal: -4 }}>
              <View style={{ flex: 1, paddingHorizontal: 4 }}>
                <AppButton title="Editar" variant="secondary" onPress={() => setEditingMachine(row.machine)} />
              </View>
              <View style={{ flex: 1, paddingHorizontal: 4 }}>
                <AppButton
                  title={row.machine.active ? "Desativar" : "Reativar"}
                  variant={row.machine.active ? "warning" : "secondary"}
                  onPress={() => onUpdateMachine(row.machine.id, { active: !row.machine.active })}
                />
              </View>
            </View>
          </Card>
        ))
      )}

      <MachineEditModal
        machine={editingMachine}
        visible={!!editingMachine}
        onClose={() => setEditingMachine(null)}
        onSave={onUpdateMachine}
        loading={loading}
      />
    </ScrollView>
  );
}

function confirmBox(title, message) {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: "Cancelar", style: "cancel", onPress: () => resolve(false) },
      { text: "Confirmar", style: "destructive", onPress: () => resolve(true) },
    ]);
  });
}

export default function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [session, setSession] = useState(null);
  const [tab, setTab] = useState("sale");
  const [clients, setClients] = useState([]);
  const [machines, setMachines] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [toast, setToast] = useState({ message: "", type: "info" });
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(() => isPasswordRecoveryUrl());

  const user = session?.user || null;

  const showToast = useCallback((message, type = "info") => {
    setToast({ message, type });
    setTimeout(() => setToast({ message: "", type: "info" }), 2400);
  }, []);

  const finishPasswordRecovery = useCallback(() => {
    clearPasswordRecoveryUrl();
    setPasswordRecoveryMode(false);
    showToast("Senha atualizada com sucesso.", "success");
  }, [showToast]);

  useEffect(() => {
    let mounted = true;
    let subscription;
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        if (mounted) {
          setSession(data?.session || null);
          if (isPasswordRecoveryUrl()) setPasswordRecoveryMode(true);
        }
        const { data: listener } = supabase.auth.onAuthStateChange((event, newSession) => {
          setSession(newSession || null);
          if (event === "PASSWORD_RECOVERY") setPasswordRecoveryMode(true);
        });
        subscription = listener?.subscription;
      } finally {
        if (mounted) setAuthChecked(true);
      }
    })();
    return () => {
      mounted = false;
      subscription?.unsubscribe?.();
    };
  }, []);

  const sortSales = useCallback((arr) => [...arr].sort((a, b) => new Date(b.dateISO).getTime() - new Date(a.dateISO).getTime()), []);
  const sortClients = useCallback((arr) => [...arr].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")), []);
  const sortMachines = useCallback((arr) => [...arr].sort((a, b) => a.name.localeCompare(b.name, "pt-BR")), []);

  const saveClientsLocal = useCallback(
    async (items) => {
      const sorted = sortClients(items);
      setClients(sorted);
      if (user?.id) await cacheSet(`clients:${user.id}`, sorted);
    },
    [sortClients, user?.id]
  );

  const saveMachinesLocal = useCallback(
    async (items) => {
      const sorted = sortMachines(items);
      setMachines(sorted);
      if (user?.id) await cacheSet(`machines:${user.id}`, sorted);
    },
    [sortMachines, user?.id]
  );

  const saveSalesLocal = useCallback(
    async (items) => {
      const sorted = sortSales(items);
      setSales(sorted);
      if (user?.id) await cacheSet(`sales:${user.id}`, sorted);
    },
    [sortSales, user?.id]
  );

  const loadFromCache = useCallback(async () => {
    if (!user?.id) return;
    const [cachedClients, cachedMachines, cachedSales] = await Promise.all([
      cacheGet(`clients:${user.id}`),
      cacheGet(`machines:${user.id}`),
      cacheGet(`sales:${user.id}`),
    ]);
    if (cachedClients) setClients(cachedClients);
    if (cachedMachines) setMachines(cachedMachines);
    if (cachedSales) setSales(cachedSales);
  }, [user?.id]);

  const seedDefaultMachines = useCallback(async () => {
    if (!user?.id) return [];
    const rows = DEFAULT_MACHINES.map((m) => ({
      id: newId(),
      created_by: user.id,
      owner_id: user.id,
      name: m.name,
      owner_name: m.ownerName,
      active: true,
    }));
    const { data, error } = await supabase.from(TABLES.machines).insert(rows).select("*");
    if (error) throw error;
    return (data || []).map(mapMachine);
  }, [user?.id]);

  const refreshAll = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setSyncError("");
    await loadFromCache();

    try {
      await supabase.from(TABLES.profiles).upsert([{ id: user.id, role: "user" }], { onConflict: "id" });
    } catch {}

    try {
      const [clientsRes, machinesRes, salesRes] = await Promise.all([
        supabase.from(TABLES.clients).select("*").order("name", { ascending: true }),
        supabase.from(TABLES.machines).select("*").order("name", { ascending: true }),
        supabase.from(TABLES.sales).select("*").order("date_at", { ascending: false }),
      ]);

      if (clientsRes.error) throw clientsRes.error;
      if (machinesRes.error) throw machinesRes.error;
      if (salesRes.error) throw salesRes.error;

      const remoteClients = (clientsRes.data || []).map(mapClient);
      let remoteMachines = (machinesRes.data || []).map(mapMachine);
      if (remoteMachines.length === 0) remoteMachines = await seedDefaultMachines();
      const remoteSales = (salesRes.data || []).map(mapSale);

      await saveClientsLocal(remoteClients);
      await saveMachinesLocal(remoteMachines);
      await saveSalesLocal(remoteSales);
    } catch (error) {
      const msg = error?.message || String(error);
      setSyncError(msg);
      if (/relation .* does not exist|column .* does not exist|schema cache/i.test(msg)) {
        setSyncError(`${msg}. Rode o arquivo supabase/migrations/001_vr_vendas_schema.sql no SQL Editor do Supabase.`);
      }
    } finally {
      setLoading(false);
    }
  }, [loadFromCache, saveClientsLocal, saveMachinesLocal, saveSalesLocal, seedDefaultMachines, user?.id]);

  useEffect(() => {
    if (!user?.id) {
      setClients([]);
      setMachines([]);
      setSales([]);
      return;
    }
    refreshAll();
  }, [refreshAll, user?.id]);

  const createClient = useCallback(
    async ({ name, phone, cpf, pixType = "cpf", pixKey = "", defaultProviderId = "vrb", notes = "" }) => {
      if (!user?.id) throw new Error("Usuário não autenticado.");
      const cleanName = normalizeText(name);
      const cleanPhone = normalizePhoneBR(phone);
      const cleanCpf = normalizeCpf(cpf);

      if (!cleanName) throw new Error("Informe o nome do cliente.");
      if (cleanPhone && clients.some((c) => normalizePhoneBR(c.phone) === cleanPhone && c.active !== false)) {
        throw new Error("Já existe um cliente ativo com este telefone.");
      }
      if (cleanCpf && clients.some((c) => normalizeCpf(c.cpf) === cleanCpf && c.active !== false)) {
        throw new Error("Já existe um cliente ativo com este CPF.");
      }

      const row = {
        id: newId(),
        created_by: user.id,
        owner_id: user.id,
        name: cleanName,
        phone: cleanPhone,
        cpf: cleanCpf,
        pix_type: pixType || "cpf",
        pix_key: normalizePixKeyByType(pixType, pixKey || (pixType === "cpf" ? cleanCpf : pixType === "phone" ? cleanPhone : "")),
        default_provider_id: defaultProviderId || "vrb",
        notes: normalizeText(notes),
        active: true,
      };

      const { data, error } = await supabase.from(TABLES.clients).insert([row]).select("*").single();
      if (error) throw error;
      const mapped = mapClient(data);
      await saveClientsLocal([mapped, ...clients]);
      showToast("Cliente salvo com sucesso.", "success");
      return mapped;
    },
    [clients, saveClientsLocal, showToast, user?.id]
  );

  const updateClient = useCallback(
    async (id, changes) => {
      if (!user?.id) throw new Error("Usuário não autenticado.");
      const dbChanges = {};
      if (Object.prototype.hasOwnProperty.call(changes, "active")) dbChanges.active = changes.active;
      if (Object.prototype.hasOwnProperty.call(changes, "name")) dbChanges.name = normalizeText(changes.name);
      if (Object.prototype.hasOwnProperty.call(changes, "phone")) dbChanges.phone = normalizePhoneBR(changes.phone);
      if (Object.prototype.hasOwnProperty.call(changes, "cpf")) dbChanges.cpf = normalizeCpf(changes.cpf);
      if (Object.prototype.hasOwnProperty.call(changes, "pixType")) dbChanges.pix_type = changes.pixType || "cpf";
      if (Object.prototype.hasOwnProperty.call(changes, "pixKey")) {
        const currentClient = clients.find((c) => c.id === id) || {};
        const finalPixType = changes.pixType || dbChanges.pix_type || currentClient.pixType || "cpf";
        const cleanPhoneForPix = Object.prototype.hasOwnProperty.call(changes, "phone") ? dbChanges.phone : currentClient.phone;
        const cleanCpfForPix = Object.prototype.hasOwnProperty.call(changes, "cpf") ? dbChanges.cpf : currentClient.cpf;
        dbChanges.pix_key = normalizePixKeyByType(finalPixType, changes.pixKey || (finalPixType === "cpf" ? cleanCpfForPix : finalPixType === "phone" ? cleanPhoneForPix : ""));
      }
      if (Object.prototype.hasOwnProperty.call(changes, "defaultProviderId")) dbChanges.default_provider_id = changes.defaultProviderId || "vrb";
      if (Object.prototype.hasOwnProperty.call(changes, "notes")) dbChanges.notes = normalizeText(changes.notes);

      const { data, error } = await supabase.from(TABLES.clients).update(dbChanges).eq("id", id).select("*").single();
      if (error) throw error;
      const mapped = mapClient(data);
      await saveClientsLocal(clients.map((c) => (c.id === id ? mapped : c)));
      showToast("Cliente atualizado.", "success");
    },
    [clients, saveClientsLocal, showToast, user?.id]
  );

  const createMachine = useCallback(
    async ({ name, ownerName, notes = "" }) => {
      if (!user?.id) throw new Error("Usuário não autenticado.");
      const row = {
        id: newId(),
        created_by: user.id,
        owner_id: user.id,
        name: normalizeText(name),
        owner_name: normalizeText(ownerName),
        notes: normalizeText(notes),
        active: true,
      };
      if (!row.name) throw new Error("Informe o nome da maquininha.");
      const { data, error } = await supabase.from(TABLES.machines).insert([row]).select("*").single();
      if (error) throw error;
      const mapped = mapMachine(data);
      await saveMachinesLocal([mapped, ...machines]);
      showToast("Maquininha salva com sucesso.", "success");
      return mapped;
    },
    [machines, saveMachinesLocal, showToast, user?.id]
  );

  const updateMachine = useCallback(
    async (id, changes) => {
      if (!user?.id) throw new Error("Usuário não autenticado.");
      const dbChanges = {};
      if (Object.prototype.hasOwnProperty.call(changes, "active")) dbChanges.active = changes.active;
      if (Object.prototype.hasOwnProperty.call(changes, "name")) dbChanges.name = normalizeText(changes.name);
      if (Object.prototype.hasOwnProperty.call(changes, "ownerName")) dbChanges.owner_name = normalizeText(changes.ownerName);
      if (Object.prototype.hasOwnProperty.call(changes, "notes")) dbChanges.notes = normalizeText(changes.notes);
      const { data, error } = await supabase.from(TABLES.machines).update(dbChanges).eq("id", id).select("*").single();
      if (error) throw error;
      const mapped = mapMachine(data);
      await saveMachinesLocal(machines.map((m) => (m.id === id ? mapped : m)));
      showToast("Maquininha atualizada.", "success");
    },
    [machines, saveMachinesLocal, showToast, user?.id]
  );

  const createSale = useCallback(
    async ({ dateISO, client, machine, providerId, vaCents, vrCents, faceCents, salePct, retentionPct }) => {
      if (!user?.id) throw new Error("Usuário não autenticado.");
      if (!client?.id) throw new Error("Cliente obrigatório.");
      if (!machine?.name) throw new Error("Maquininha obrigatória.");

      const row = {
        id: newId(),
        created_by: user.id,
        owner_id: user.id,
        date_at: dateISO,
        client_id: isUuid(client.id) ? client.id : null,
        client_name: client.name,
        client_name_snapshot: client.name,
        machine_id: isUuid(machine.id) ? machine.id : null,
        machine_name_snapshot: machine.name,
        machine_owner_snapshot: machine.ownerName || "",
        provider_id: providerId,
        va_cents: Number(vaCents) || 0,
        vr_cents: Number(vrCents) || 0,
        face_cents: Number(faceCents) || 0,
        sale_pct: Number(salePct) || 0,
        retention_pct: Number(retentionPct) || 0,
        paid: false,
      };

      const { data, error } = await supabase.from(TABLES.sales).insert([row]).select("*").single();
      if (error) throw error;
      const mapped = mapSale(data);
      await saveSalesLocal([mapped, ...sales]);
      showToast("Venda salva com sucesso.", "success");
      return mapped;
    },
    [sales, saveSalesLocal, showToast, user?.id]
  );

  const updateSale = useCallback(
    async (id, changes) => {
      if (!user?.id) throw new Error("Usuário não autenticado.");
      const dbChanges = {};

      if (Object.prototype.hasOwnProperty.call(changes, "dateISO")) dbChanges.date_at = changes.dateISO;
      if (Object.prototype.hasOwnProperty.call(changes, "providerId")) dbChanges.provider_id = changes.providerId;
      if (Object.prototype.hasOwnProperty.call(changes, "vaCents")) dbChanges.va_cents = Number(changes.vaCents) || 0;
      if (Object.prototype.hasOwnProperty.call(changes, "vrCents")) dbChanges.vr_cents = Number(changes.vrCents) || 0;
      if (Object.prototype.hasOwnProperty.call(changes, "faceCents")) dbChanges.face_cents = Number(changes.faceCents) || 0;
      if (Object.prototype.hasOwnProperty.call(changes, "salePct")) dbChanges.sale_pct = Number(changes.salePct) || 0;
      if (Object.prototype.hasOwnProperty.call(changes, "retentionPct")) dbChanges.retention_pct = Number(changes.retentionPct) || 0;

      if (changes.client) {
        dbChanges.client_id = isUuid(changes.client.id) ? changes.client.id : null;
        dbChanges.client_name = normalizeText(changes.client.name) || "Cliente não informado";
        dbChanges.client_name_snapshot = normalizeText(changes.client.name) || "Cliente não informado";
      }

      if (changes.machine) {
        dbChanges.machine_id = isUuid(changes.machine.id) ? changes.machine.id : null;
        dbChanges.machine_name_snapshot = normalizeText(changes.machine.name) || "Sem maquininha";
        dbChanges.machine_owner_snapshot = normalizeText(changes.machine.ownerName);
      }

      if (Object.prototype.hasOwnProperty.call(changes, "paid")) {
        dbChanges.paid = changes.paid === true;
        if (changes.paid === true) {
          dbChanges.paid_at = new Date().toISOString();
          dbChanges.paid_amount_cents = Number(changes.paidAmountCents) || 0;
          dbChanges.paid_method = "manual";
        } else {
          dbChanges.paid_at = null;
          dbChanges.paid_amount_cents = null;
          dbChanges.paid_method = null;
          dbChanges.paid_notes = null;
        }
      }

      const { data, error } = await supabase.from(TABLES.sales).update(dbChanges).eq("id", id).select("*").single();
      if (error) throw error;
      const mapped = mapSale(data);
      await saveSalesLocal(sales.map((s) => (s.id === id ? mapped : s)));
      showToast("Venda atualizada.", "success");
      return mapped;
    },
    [sales, saveSalesLocal, showToast, user?.id]
  );

  const markPaid = useCallback(
    async (sale) => {
      const ok = await confirmBox("Marcar como pago", `Confirmar pagamento para ${sale.clientName}?`);
      if (!ok) return;
      const payout = saleNumbers(sale).payout;
      const changes = {
        paid: true,
        paid_at: new Date().toISOString(),
        paid_amount_cents: payout,
        paid_method: "manual",
      };
      const { data, error } = await supabase.from(TABLES.sales).update(changes).eq("id", sale.id).select("*").single();
      if (error) return alertBox("Erro", error.message);
      const mapped = mapSale(data);
      await saveSalesLocal(sales.map((s) => (s.id === sale.id ? mapped : s)));
      showToast("Venda marcada como paga.", "success");
    },
    [sales, saveSalesLocal, showToast]
  );

  const deleteSale = useCallback(
    async (sale) => {
      const ok = await confirmBox("Excluir venda", `Excluir a venda de ${sale.clientName}? Esta ação remove apenas a venda.`);
      if (!ok) return;
      const { error } = await supabase.from(TABLES.sales).delete().eq("id", sale.id);
      if (error) return alertBox("Erro", error.message);
      await saveSalesLocal(sales.filter((s) => s.id !== sale.id));
      showToast("Venda excluída.", "success");
    },
    [sales, saveSalesLocal, showToast]
  );

  const logout = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setClients([]);
    setMachines([]);
    setSales([]);
  }, []);

  const pending = useMemo(() => {
    return sales.reduce(
      (acc, s) => {
        if (!s.paid) {
          acc.count += 1;
          acc.amount += saleNumbers(s).payout;
        }
        return acc;
      },
      { count: 0, amount: 0 }
    );
  }, [sales]);

  const currentTab = useMemo(() => {
    if (tab === "clients") {
      return <ClientsScreen clients={clients} sales={sales} onCreateClient={createClient} onUpdateClient={updateClient} loading={loading} />;
    }
    if (tab === "sales") {
      return <SalesScreen sales={sales} clients={clients} machines={machines} onUpdateSale={updateSale} onMarkPaid={markPaid} onDeleteSale={deleteSale} loading={loading} />;
    }
    if (tab === "calendar") {
      return <CalendarReceivablesScreen sales={sales} machines={machines} onMarkPaid={markPaid} />;
    }
    if (tab === "summary") {
      return <SummaryScreen sales={sales} machines={machines} />;
    }
    if (tab === "machines") {
      return <MachinesScreen machines={machines} sales={sales} onCreateMachine={createMachine} onUpdateMachine={updateMachine} loading={loading} />;
    }
    if (tab === "account") {
      return <AccountScreen user={user} onLogout={logout} onPasswordChanged={() => showToast("Senha alterada com sucesso.", "success")} />;
    }
    return (
      <SaleScreen
        clients={clients}
        machines={machines}
        sales={sales}
        onCreateClient={createClient}
        onCreateSale={createSale}
        setTab={setTab}
        loading={loading}
      />
    );
  }, [clients, createClient, createMachine, createSale, deleteSale, loading, logout, machines, markPaid, sales, showToast, tab, updateClient, updateMachine, updateSale, user]);

  if (!authChecked) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: UI.bg, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color={UI.info} />
        <Text style={{ color: UI.muted, marginTop: 10 }}>Carregando...</Text>
      </SafeAreaView>
    );
  }

  if (passwordRecoveryMode && user) return <PasswordRecoveryScreen onDone={finishPasswordRecovery} />;

  if (!user) return <AuthScreen />;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: UI.bg }}>
      <Toast toast={toast} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <View style={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10, backgroundColor: UI.panelAlt, borderBottomWidth: 1, borderBottomColor: UI.border }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: UI.text, fontSize: 18, fontWeight: "900" }}>VR Vendas</Text>
              <Text style={{ color: UI.dim, marginTop: 2 }} numberOfLines={1}>{user.email}</Text>
            </View>
            <View style={{ flexDirection: "row" }}>
              <AppButton title={loading ? "..." : "Atualizar"} variant="secondary" onPress={refreshAll} disabled={loading} style={{ marginRight: 8, minHeight: 38 }} />
              <AppButton title="Sair" variant="danger" onPress={logout} style={{ minHeight: 38 }} />
            </View>
          </View>

          <View style={{ marginTop: 10, backgroundColor: "#2a1405", borderColor: UI.warning, borderWidth: 1, borderRadius: 14, padding: 10, flexDirection: "row", justifyContent: "space-between" }}>
            <Text style={{ color: "#fde68a", fontWeight: "900" }}>Pendentes: {pending.count}</Text>
            <Text style={{ color: "#fff", fontWeight: "900" }}>{centsToMoney(pending.amount)}</Text>
          </View>

          {!!syncError && (
            <View style={{ marginTop: 10, backgroundColor: "#3b0a0a", borderColor: UI.danger, borderWidth: 1, borderRadius: 14, padding: 10 }}>
              <Text style={{ color: "#fecaca", fontWeight: "800" }}>Atenção: {syncError}</Text>
            </View>
          )}
        </View>

        <View style={{ flexDirection: "row", backgroundColor: UI.panelAlt, borderBottomWidth: 1, borderBottomColor: UI.border, padding: 8 }}>
          {TABS.map((item) => {
            const active = tab === item.key;
            return (
              <TouchableOpacity
                key={item.key}
                onPress={() => setTab(item.key)}
                style={{
                  flex: 1,
                  minHeight: 52,
                  marginHorizontal: 3,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: active ? UI.borderSoft : UI.border,
                  backgroundColor: active ? "#1e293b" : UI.bg2,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ color: active ? "#fff" : UI.muted, fontWeight: "900" }}>{item.icon}</Text>
                <Text style={{ color: active ? "#fff" : UI.text, fontWeight: active ? "900" : "700", fontSize: 11, marginTop: 2 }} numberOfLines={1}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {loading && sales.length === 0 && clients.length === 0 ? (
          <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
            <ActivityIndicator color={UI.info} />
            <Text style={{ color: UI.muted, marginTop: 10 }}>Buscando dados no Supabase...</Text>
          </View>
        ) : (
          currentTab
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
