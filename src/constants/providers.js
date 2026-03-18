export const PROVIDERS = [
  { id: "alelo", name: "Alelo", retentionPct: 0.036005 },
  { id: "ticket", name: "Ticket", retentionPct: 0.036005 },
  { id: "vrb", name: "VR Benefícios", retentionPct: 0.036005 },
  { id: "pluxee", name: "Pluxee", retentionPct: 0.036005 },
  { id: "up", name: "Up Brasil", retentionPct: 0.036005 },
  { id: "caju", name: "Caju", retentionPct: 0.05 },
  { id: "flash", name: "Flash", retentionPct: 0.05 },
  { id: "swile", name: "Swile", retentionPct: 0.036005 },
];

export const providerName = (id) => PROVIDERS.find((p) => p.id === id)?.name ?? id;

export const providerRetention = (id) =>
  PROVIDERS.find((p) => p.id === id)?.retentionPct ?? 0.036005;