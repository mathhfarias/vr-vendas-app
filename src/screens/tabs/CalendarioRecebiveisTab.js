// src/screens/tabs/CalendarioRecebiveisTab.js
import React, { useMemo, useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { APP_COLORS as C, MONTHS, PROVIDERS } from "../../constants/appConstants";
import Select from "../../components/ui/Select";
import { centsToMoneyStr, providerName } from "../../utils/formatters";

import { buildHolidaySetSP, dueDateDPlus15Business, daysLeft } from "../../utils/holidaysBR";

const providerRetention = (id) =>
  PROVIDERS.find((p) => p.id === id)?.retentionPct ?? 0.036005;

function MetricCard({ title, value, tone = "info" }) {
  const toneMap = {
    info: { bg: "#0b2942", border: C.info, pill: C.info },
    warn: { bg: "#3b2600", border: C.warning, pill: C.warning },
    success: { bg: "#052e1b", border: C.success, pill: C.success },
    danger: { bg: "#3b0a0a", border: C.danger, pill: C.danger },
  };

  const p = toneMap[tone] || toneMap.info;

  return (
    <View
      style={{
        flex: 1,
        minWidth: 160,
        backgroundColor: p.bg,
        borderColor: p.border,
        borderWidth: 1,
        borderRadius: 14,
        padding: 12,
        position: "relative",
        overflow: "hidden",
      }}
    >
      <View
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 6,
          backgroundColor: p.pill,
        }}
      />
      <Text style={{ color: C.textMuted, fontSize: 12, marginLeft: 6 }}>{title}</Text>
      <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 6, marginLeft: 6 }}>
        {String(value)}
      </Text>
    </View>
  );
}

function DayHeader({ dateLabel, count }) {
  return (
    <View
      style={{
        marginTop: 14,
        backgroundColor: C.bg2,
        borderWidth: 1,
        borderColor: C.border,
        borderRadius: 14,
        paddingVertical: 10,
        paddingHorizontal: 12,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 10,
      }}
    >
      <Text style={{ color: "#fff", fontWeight: "900" }}>{dateLabel}</Text>
      <View
        style={{
          backgroundColor: "#1e293b",
          borderWidth: 1,
          borderColor: C.border,
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
        }}
      >
        <Text style={{ color: C.text, fontWeight: "800", fontSize: 12 }}>{count} item(ns)</Text>
      </View>
    </View>
  );
}

export default function CalendarioRecebiveisTab({ salesApi }) {
  const sales = salesApi?.sales || [];

  const now = new Date();
  const [calMonth, setCalMonth] = useState(now.getMonth() + 1);
  const [calYear, setCalYear] = useState(now.getFullYear());

  const holidaySetSP = useMemo(() => buildHolidaySetSP(calYear), [calYear]);

  const availableYears = useMemo(() => {
    const ys = new Set();
    sales.forEach((s) => {
      const d = new Date(s.dateISO);
      if (!isNaN(d.getTime())) ys.add(d.getFullYear());
    });
    ys.add(now.getFullYear());
    ys.add(now.getFullYear() + 1);
    return Array.from(ys).sort((a, b) => b - a);
  }, [sales]);

  const receivables = useMemo(() => {
    return (sales || []).map((s) => {
      const dueDate = dueDateDPlus15Business(s.dateISO, holidaySetSP);

      const faceCents = s.faceCents || 0;
      const retentionCents = Math.round(faceCents * providerRetention(s.providerId));
      const feeCents = Math.round(faceCents * (s.salePct || 0));

      const receiveCents = Math.max(0, faceCents - retentionCents);
      const transferClientCents = Math.max(0, faceCents - feeCents);
      const profitCents = Math.max(0, feeCents - retentionCents);

      return {
        ...s,
        dueDateISO: dueDate.toISOString(),
        dueY: dueDate.getFullYear(),
        dueM: dueDate.getMonth() + 1,
        dueD: dueDate.getDate(),
        daysRemaining: daysLeft(dueDate),
        faceCents,
        receiveCents,
        transferClientCents,
        profitCents,
      };
    });
  }, [sales, holidaySetSP]);

  const filtered = useMemo(() => {
    return receivables
      .filter((r) => r.dueY === calYear && r.dueM === calMonth)
      .sort((a, b) => new Date(a.dueDateISO).getTime() - new Date(b.dueDateISO).getTime());
  }, [receivables, calYear, calMonth]);

  const totals = useMemo(() => {
    let soldFaceCents = 0;
    let receiveCents = 0;
    let transferClientCents = 0;
    let profitCents = 0;

    filtered.forEach((r) => {
      soldFaceCents += r.faceCents || 0;
      receiveCents += r.receiveCents || 0;
      transferClientCents += r.transferClientCents || 0;
      profitCents += r.profitCents || 0;
    });

    return { soldFaceCents, receiveCents, transferClientCents, profitCents };
  }, [filtered]);

  const groups = useMemo(() => {
    const map = new Map();
    for (const r of filtered) {
      const d = new Date(r.dueDateISO);
      const key = d.toLocaleDateString("pt-BR");
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    }
    return Array.from(map.entries()).map(([dateLabel, items]) => ({ dateLabel, items }));
  }, [filtered]);

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
      <Text style={{ color: "#fff", fontSize: 22, fontWeight: "900", marginBottom: 6, textAlign: "left" }}>
        Calendário de Recebíveis
      </Text>

      <Text style={{ color: C.textDim, fontSize: 12, marginBottom: 14, textAlign: "left" }}>
        D+15 corridos; se cair em fim de semana/feriado (SP) → próximo dia útil.
      </Text>

      {/* Filtros */}
      <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
        <Select
          label="Mês (recebimento)"
          value={calMonth}
          onChange={(v) => setCalMonth(Number(v))}
          options={MONTHS.map((m, i) => ({ label: m, value: i + 1 }))}
        />
        <Select
          label="Ano (recebimento)"
          value={calYear}
          onChange={(v) => setCalYear(Number(v))}
          options={availableYears.map((y) => ({ label: String(y), value: y }))}
        />
      </View>

      {/* Resumo mensal (cards coloridos) */}
      <View style={{ marginTop: 14 }}>
        <Text style={{ color: C.text, fontWeight: "900", marginBottom: 10 }}>
          Resumo — {MONTHS[calMonth - 1]} / {calYear}
        </Text>

        <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
          <MetricCard title="Vendi (Face)" value={centsToMoneyStr(totals.soldFaceCents)} tone="info" />
          <MetricCard title="Vou receber" value={centsToMoneyStr(totals.receiveCents)} tone="success" />
          <MetricCard title="Transferido ao cliente" value={centsToMoneyStr(totals.transferClientCents)} tone="warn" />
          <MetricCard title="Lucro" value={centsToMoneyStr(totals.profitCents)} tone="info" />
        </View>
      </View>

      {/* Lista diária */}
      <View style={{ marginTop: 18 }}>
        <Text style={{ color: C.text, fontWeight: "900" }}>Por dia</Text>

        {groups.length === 0 ? (
          <Text style={{ color: C.textMuted, textAlign: "center", marginTop: 18 }}>
            Nenhum recebível previsto para este mês.
          </Text>
        ) : (
          groups.map((grp) => (
            <View key={grp.dateLabel}>
              <DayHeader dateLabel={grp.dateLabel} count={grp.items.length} />

              {grp.items.map((r) => {
                const saleDate = new Date(r.dateISO);
                const dueDate = new Date(r.dueDateISO);

                const urgencyTone =
                  r.daysRemaining <= 2 ? "danger" : r.daysRemaining <= 7 ? "warn" : "success";

                return (
                  <View
                    key={r.id}
                    style={{
                      marginTop: 10,
                      backgroundColor: C.panel,
                      borderWidth: 1,
                      borderColor: C.border,
                      borderRadius: 14,
                      padding: 12,
                    }}
                  >
                    <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
                      <Text style={{ color: C.text, fontWeight: "900", flex: 1, textAlign: "left" }}>
                        {(r.clientName ? r.clientName + " • " : "") + providerName(r.providerId)}
                      </Text>

                      <View
                        style={{
                          borderWidth: 1,
                          borderColor: C.border,
                          borderRadius: 999,
                          paddingHorizontal: 10,
                          paddingVertical: 6,
                          backgroundColor: "#0f172a",
                        }}
                      >
                        <Text style={{ color: C.textMuted, fontWeight: "800", fontSize: 12 }}>
                          faltam {r.daysRemaining}d
                        </Text>
                      </View>
                    </View>

                    <Text style={{ color: C.textMuted, marginTop: 6, textAlign: "left" }}>
                      Venda: {saleDate.toLocaleDateString("pt-BR")} • Recebo: {dueDate.toLocaleDateString("pt-BR")}
                    </Text>

                    <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap", marginTop: 12 }}>
                      <MetricCard title="Vou receber" value={centsToMoneyStr(r.receiveCents)} tone={urgencyTone} />
                      <MetricCard title="Transferir" value={centsToMoneyStr(r.transferClientCents)} tone="warn" />
                      <MetricCard title="Lucro" value={centsToMoneyStr(r.profitCents)} tone="info" />
                    </View>

                    <Text style={{ color: C.textDim, fontSize: 12, marginTop: 10, textAlign: "left" }}>
                      % venda: {((r.salePct || 0) * 100).toFixed(2)}% • retenção: {(providerRetention(r.providerId) * 100).toFixed(4)}%
                      {r.paid ? " • (Venda marcada como paga)" : ""}
                    </Text>
                  </View>
                );
              })}
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}