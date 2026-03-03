// src/utils/calculations.js
export function recalcClientAggregates(clientsArr, salesArr) {
  const byId = new Map();

  (clientsArr || []).forEach((c) => {
    byId.set(c.id, {
      ...c,
      totalSoldCents: 0,
      toPayCents: 0,
      transferredCents: 0,
    });
  });

  (salesArr || []).forEach((s) => {
    if (!s?.clientId) return;
    const c = byId.get(s.clientId);
    if (!c) return;

    const faceCents = s.faceCents || 0;
    const face = faceCents / 100;
    const feeCents = Math.round(face * (s.salePct || 0) * 100);
    const payoutCents = Math.max(0, faceCents - feeCents);

    c.totalSoldCents += faceCents;
    if (s.paid) c.transferredCents += s.paidAmountCents || 0;
    else c.toPayCents += payoutCents;

    byId.set(c.id, c);
  });

  return Array.from(byId.values());
}

export function mapRowToSale(r) {
  return {
    id: r.id,
    createdBy: r.created_by,
    dateISO: r.date_at,
    clientId: r.client_id || null,
    clientName: r.client_name || "",
    providerId: r.provider_id,
    faceCents: r.face_cents,
    vaCents: r.va_cents || 0,
    vrCents: r.vr_cents || 0,
    salePct: Number(r.sale_pct),
    retentionPct: Number(r.retention_pct),
    paid: !!r.paid,
    paidAtISO: r.paid_at || null,
    paidAmountCents: r.paid_amount_cents ?? null,
    paidMethod: r.paid_method ?? null,
    paidNotes: r.paid_notes ?? null,
  };
}

export function mapRowToClient(r, fallbackProviderId) {
  return {
    id: r.id,
    createdBy: r.created_by,
    name: r.name || "",
    phone: r.phone || "",
    cpf: r.cpf || "",
    pixType: r.pix_type || "cpf",
    pixKey: r.pix_key || "",
    defaultProviderId: r.default_provider_id || fallbackProviderId,
    createdAt: r.created_at || new Date().toISOString(),
    totalSoldCents: 0,
    toPayCents: 0,
    transferredCents: 0,
    pendingSync: false,
  };
}