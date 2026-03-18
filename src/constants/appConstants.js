<<<<<<< HEAD
// src/constants/appConstants.js

export const APP_COLORS = {
  bg: "#0B1220",
  bg2: "#0f172a",
  panel: "#121a2a",
  panel2: "#0e1626",
=======
export const UI = {
  bg: "#0B1220",
  bg2: "#0f172a",
  panel: "#121a2a",
>>>>>>> fb749456ed18be615664b4760916e182600e9f14
  panelAlt: "#0b1220",
  border: "#1f2a44",
  borderSoft: "#28334d",
  text: "#dbe7ff",
  textMuted: "#9fb3c8",
  textDim: "#6f8299",
  primary: "#2563eb",
  success: "#16a34a",
  warning: "#f59e0b",
  danger: "#dc2626",
  info: "#38bdf8",
  greenText: "#7ee787",
};

// alias: quem usa UI não quebra
export const UI = APP_COLORS;

export const MONTHS = [
  "JAN",
  "FEV",
  "MAR",
  "ABR",
  "MAI",
  "JUN",
  "JUL",
  "AGO",
  "SET",
  "OUT",
  "NOV",
  "DEZ",
];

/** PROVIDERS (retenção fixa 3,6005%) */
export const PROVIDERS = [
  { id: "alelo", name: "Alelo", retentionPct: 0.036005 },
  { id: "ticket", name: "Ticket", retentionPct: 0.036005 },
  { id: "vrb", name: "VR Benefícios", retentionPct: 0.036005 },
  { id: "pluxee", name: "Pluxee", retentionPct: 0.036005 },
  { id: "up", name: "Up Brasil", retentionPct: 0.036005 },
  { id: "caju", name: "Caju", retentionPct: 0.036005 },
  { id: "flash", name: "Flash", retentionPct: 0.036005 },
  { id: "swile", name: "Swile", retentionPct: 0.036005 },
];

/**
 * TABS (cara de app)
 * - shortLabel = para a barrinha de abas
 * - label = para o MenuModal
 */
export const TABS = [
  { key: "cadastro", icon: "➕", shortLabel: "Cadastrar", label: "Vendas\n(Cadastrar)" },
  { key: "resumo", icon: "📊", shortLabel: "Resumo", label: "Resumo" },
  { key: "cal_recebiveis", icon: "📅", shortLabel: "Recebíveis", label: "Calendário\nRecebíveis" },
  { key: "vendas", icon: "🧾", shortLabel: "Exportar", label: "Vendas &\nExportar" },
  { key: "clientes", icon: "👥", shortLabel: "Clientes", label: "Clientes" },
];
