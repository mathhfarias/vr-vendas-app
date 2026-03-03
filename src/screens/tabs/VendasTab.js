// src/screens/tabs/VendasTab.js
import React from "react";
import { FlatList, Text, TouchableOpacity, View } from "react-native";

import { APP_COLORS, MONTHS, PROVIDERS } from "../../constants/appConstants";
import Select from "../../components/ui/Select";
import Card from "../../components/ui/Card";
import { currencyBR, providerName, pad2 } from "../../utils/formatters";

export default function VendasTab({
  role,
  month,
  setMonth,
  year,
  setYear,
  availableYears,
  providerFilterVendas,
  setProviderFilterVendas,
  soldBaseVendas,
  setSoldBaseVendas,
  totalsVendas,
  transferredVendas,
  monthSalesVendas,
  onRefresh,
  onExportCSV,
  onMarkPaid,
  onUndoPaid,
  onShareNota,
  onEditSale,
  onDeleteSale,
}) {
  return (
    <FlatList
      ListHeaderComponent={
        <View style={{ padding: 16 }}>
          <Text style={{ color: "#fff", fontSize: 22, fontWeight: "700", marginBottom: 8 }}>Vendas & Exportar</Text>

          <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
            <Select
              label="Mês"
              value={month}
              onChange={(v) => setMonth(Number(v))}
              options={Array.from({ length: 12 }, (_, i) => ({ label: MONTHS[i], value: i + 1 }))}
            />
            <Select
              label="Ano"
              value={year}
              onChange={(v) => setYear(Number(v))}
              options={availableYears.map((y) => ({ label: String(y), value: y }))}
            />
          </View>

          <View style={{ marginTop: 10 }}>
            <Select
              label="Filtrar por provedor"
              value={providerFilterVendas}
              onChange={(v) => setProviderFilterVendas(String(v))}
              options={[{ label: "Todos", value: "all" }, ...PROVIDERS.map((p) => ({ label: p.name, value: p.id }))]}
            />
          </View>

          <View style={{ marginTop: 10 }}>
            <Select
              label='Base do "Vendido no mês"'
              value={soldBaseVendas}
              onChange={(v) => setSoldBaseVendas(String(v))}
              options={[
                { label: "Valor face (volume)", value: "face" },
                { label: "Taxa cobrada (% venda)", value: "fee" },
              ]}
            />
          </View>

          <View style={{ flexDirection: "row", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
            <Card title="Vendido no mês" value={currencyBR(totalsVendas.vendido)} />
            <Card title="Lucro no mês" value={currencyBR(totalsVendas.totalProfit)} />
            <Card title="Transferido no mês" value={currencyBR(transferredVendas)} />
          </View>
          <Text style={{ color: COLORS.dim, fontSize: 12, marginTop: 8 }}>
            (Face: {currencyBR(totalsVendas.totalFace)} · Cobrado: {currencyBR(totalsVendas.totalFee)})
          </Text>

          <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
            <SecondaryButton title="Atualizar" onPress={onRefresh} />
            <SecondaryButton title={`Exportar CSV (${String(year)}-${pad2(month)})`} onPress={onExportCSV} />
          </View>

          <Text style={{ color: "#fff", fontSize: 16, fontWeight: "700", marginTop: 16 }}>Vendas do mês selecionado</Text>
        </View>
      }
      data={monthSalesVendas}
      keyExtractor={(item) => item.id}
      renderItem={({ item: s }) => {
        const d = new Date(s.dateISO);
        const face = (s.faceCents || 0) / 100;
        const va = (s.vaCents || 0) / 100;
        const vr = (s.vrCents || 0) / 100;
        const fee = face * s.salePct;
        const payout = face - fee;
        const profit = face * (s.salePct - s.retentionPct);
        const time = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

        return (
          <View
            style={{
              marginHorizontal: 16,
              marginBottom: 10,
              backgroundColor: COLORS.surface,
              padding: 12,
              borderRadius: 12,
              borderColor: COLORS.border,
              borderWidth: 1,
            }}
          >
            <Text style={{ color: COLORS.text, fontWeight: "700" }}>
              {(s.clientName ? s.clientName + " • " : "") + providerName(s.providerId)} — {d.toLocaleDateString("pt-BR")} {time}
            </Text>

            {role === "admin" && <Text style={{ color: COLORS.dim, fontSize: 12, marginTop: 2 }}>CreatedBy: {s.createdBy || "—"}</Text>}

            {va > 0 || vr > 0 ? (
              <Text style={{ color: COLORS.muted }}>
                VA: {currencyBR(va)} · VR: {currencyBR(vr)} · Face: {currencyBR(face)}
              </Text>
            ) : (
              <Text style={{ color: COLORS.muted }}>Face: {currencyBR(face)}</Text>
            )}

            <Text style={{ color: COLORS.muted }}>
              Venda: {(s.salePct * 100).toFixed(2)}% · Retenção: {(s.retentionPct * 100).toFixed(2)}%
            </Text>

            <Text style={{ color: COLORS.text, marginTop: 4 }}>Pagar ao cliente: {currencyBR(payout)}</Text>

            {s.paid && (
              <Text style={{ color: COLORS.muted, marginTop: 2 }}>
                Pago {s.paidAmountCents != null ? `(${currencyBR((s.paidAmountCents || 0) / 100)}) ` : ""}em{" "}
                {new Date(s.paidAtISO).toLocaleDateString("pt-BR")}
                {s.paidMethod ? ` • ${String(s.paidMethod).toUpperCase()}` : ""}
                {s.paidNotes ? ` — ${s.paidNotes}` : ""}
              </Text>
            )}

            <View style={{ marginTop: 6, flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
              <Text style={{ color: "#7ee787" }}>Lucro: {currencyBR(profit)}</Text>

              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                <StatusPill paid={s.paid} paidAtISO={s.paidAtISO} />

                {!s.paid ? (
                  <TouchableOpacity
                    onPress={() => onMarkPaid(s)}
                    style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: "#16a34a", borderRadius: 8 }}
                  >
                    <Text style={{ color: "#fff", fontWeight: "700" }}>Marcar pago</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    onPress={() => onUndoPaid(s.id)}
                    style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: "#f59e0b", borderRadius: 8 }}
                  >
                    <Text style={{ color: "#0b1220", fontWeight: "800" }}>Desfazer</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  onPress={() => onShareNota(s)}
                  style={{
                    paddingVertical: 6,
                    paddingHorizontal: 10,
                    backgroundColor: COLORS.surface2,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: COLORS.border,
                  }}
                >
                  <Text style={{ color: COLORS.text, fontWeight: "700" }}>Gerar nota</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => onEditSale(s)}
                  style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: "#2563eb", borderRadius: 8 }}
                >
                  <Text style={{ color: "#fff", fontWeight: "700" }}>Editar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={() => onDeleteSale(s.id)}
                  style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: "#dc2626", borderRadius: 8 }}
                >
                  <Text style={{ color: "#fff", fontWeight: "700" }}>Apagar</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        );
      }}
      ListEmptyComponent={
        <Text style={{ color: COLORS.muted, textAlign: "center", marginTop: 24 }}>Nenhuma venda para o mês/ano selecionados.</Text>
      }
      contentContainerStyle={{ paddingBottom: 40 }}
    />
  );
}