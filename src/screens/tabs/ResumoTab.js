// src/screens/tabs/ResumoTab.js
import React from "react";
import { ScrollView, Text, View } from "react-native";

import { APP_COLORS, MONTHS, PROVIDERS } from "../../constants/appConstants";
import Select from "../../components/ui/Select";
import Card from "../../components/ui/Card";
import BarsChart from "../../components/ui/BarsChart";
import { currencyBR } from "../../utils/formatters";

export default function ResumoTab({
  currentMonth,
  currentYear,
  providerFilterResumo,
  setProviderFilterResumo,
  soldBaseResumo,
  setSoldBaseResumo,
  totalsResumo,
  transferredResumo,
  seriesYearProfitResumo,
}) {
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={{ color: "#fff", fontSize: 22, fontWeight: "700", marginBottom: 8 }}>
        Resumo — {MONTHS[currentMonth - 1]} / {currentYear}
      </Text>

      <Select
        label="Filtrar por provedor"
        value={providerFilterResumo}
        onChange={(v) => setProviderFilterResumo(String(v))}
        options={[{ label: "Todos", value: "all" }, ...PROVIDERS.map((p) => ({ label: p.name, value: p.id }))]}
      />

      <View style={{ marginTop: 10 }}>
        <Select
          label='Base do "Vendido no mês"'
          value={soldBaseResumo}
          onChange={(v) => setSoldBaseResumo(String(v))}
          options={[
            { label: "Valor face (volume)", value: "face" },
            { label: "Taxa cobrada (% venda)", value: "fee" },
          ]}
        />
      </View>

      <View style={{ flexDirection: "row", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
        <Card title="Vendido no mês" value={currencyBR(totalsResumo.vendido)} />
        <Card title="Lucro no mês" value={currencyBR(totalsResumo.totalProfit)} />
        <Card title="Transferido no mês" value={currencyBR(transferredResumo)} />
      </View>

      <Text style={{ color: COLORS.dim, fontSize: 12, marginTop: 8 }}>
        (Face: {currencyBR(totalsResumo.totalFace)} · Cobrado: {currencyBR(totalsResumo.totalFee)})
      </Text>

      <BarsChart
        data={seriesYearProfitResumo}
        title={`Lucro por mês • ${currentYear}${providerFilterResumo !== "all" ? " — " + providerName(providerFilterResumo) : ""}`}
      />
    </ScrollView>
  );
}