// Constantes legadas mantidas para compatibilidade com telas antigas.
// A tela principal nova fica em src/app.js.
export const APP_COLORS = {
  bg: "#0B1220",
  bg2: "#0f172a",
  panel: "#121a2a",
  panel2: "#0e1626",
  panelAlt: "#0b1220",
  border: "#1f2a44",
  borderSoft: "#334155",
  text: "#dbe7ff",
  textMuted: "#9fb3c8",
  textSoft: "#9fb3c8",
  textDim: "#6f8299",
  primary: "#2563eb",
  success: "#16a34a",
  warning: "#f59e0b",
  danger: "#dc2626",
  info: "#38bdf8",
  greenText: "#7ee787",
};

export const UI = APP_COLORS;
export const COLORS = APP_COLORS;

export const CLIENTS_TABLE = "clients";
export const SALES_TABLE = "sales";
export const PROFILE_TABLE = "profiles";
export const MACHINES_TABLE = "machines";
export const STORAGE_CLIENTS_CACHE_PREFIX = "vr-vendas:v1:clients:";
export const STORAGE_SALES_CACHE_PREFIX = "vr-vendas:v1:sales:";

export const MONTHS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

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

export const providerRetention = (id) => PROVIDERS.find((p) => p.id === id)?.retentionPct ?? PROVIDERS[0].retentionPct;
export const providerName = (id) => PROVIDERS.find((p) => p.id === id)?.name ?? id;

export const TABS = [
  { key: "sale", icon: "➕", shortLabel: "Venda", label: "Cadastrar venda" },
  { key: "clients", icon: "👥", shortLabel: "Clientes", label: "Clientes" },
  { key: "sales", icon: "🧾", shortLabel: "Vendas", label: "Vendas" },
  { key: "calendar", icon: "📅", shortLabel: "Recebíveis", label: "Calendário de Recebíveis" },
  { key: "summary", icon: "📊", shortLabel: "Resumo", label: "Resumo" },
  { key: "machines", icon: "💳", shortLabel: "Máquinas", label: "Maquininhas" },
];
