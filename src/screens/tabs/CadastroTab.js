// src/screens/tabs/CadastroTab.js
import React from "react";
import { ScrollView, Switch, Text, TouchableOpacity, View } from "react-native";

import { APP_COLORS, MONTHS, PROVIDERS } from "../../constants/appConstants";
import Select from "../../components/ui/Select";
import { LabeledInput, MoneyInput } from "../../components/ui/Inputs";
import Card from "../../components/ui/Card";

export default function CadastroTab({
  clients,
  sales,
  role,
  clientId,
  setClientId,
  providerId,
  setProviderId,
  vaCents,
  setVaCents,
  vrCents,
  setVrCents,
  faceCents,
  setFaceCents,
  salePctStr,
  setSalePctStr,
  dayOptions,
  monthOptions,
  yearOptions,
  hourOptions,
  minuteOptions,
  selDay,
  setSelDay,
  selMonth,
  setSelMonth,
  selYear,
  setSelYear,
  selHour,
  setSelHour,
  selMinute,
  setSelMinute,
  useNowTime,
  setUseNowTime,
  onAddSale,
  setTab,
}) {
  const clientsOptions = [{ label: "Sem cliente", value: "none" }, ...clients.map((c) => ({ label: c.name, value: c.id }))];

  return (
    <ScrollView contentContainerStyle={{ padding: 16 }}>
      <Text style={{ color: "#fff", fontSize: 22, fontWeight: "700", marginBottom: 8 }}>Cadastrar venda</Text>

      <Select label="Cliente" value={clientId} onChange={(v) => setClientId(String(v))} options={clientsOptions} />

      <View style={{ marginTop: 10 }}>
        <Select
          label="Provedor"
          value={providerId}
          onChange={(v) => setProviderId(String(v))}
          options={PROVIDERS.map((p) => ({
            label: `${p.name} (${(p.retentionPct * 100).toFixed(1)}% ret.)`,
            value: p.id,
          }))}
        />
      </View>

      <MoneyInput label="VA (R$)" valueCents={vaCents} onChangeCents={setVaCents} />
      <MoneyInput label="VR (R$)" valueCents={vrCents} onChangeCents={setVrCents} />
      <MoneyInput label="Valor (Face) — fallback" valueCents={faceCents} onChangeCents={setFaceCents} />
      <Text style={{ color: COLORS.dim, fontSize: 12, marginTop: 4 }}>
        O sistema usará <Text style={{ fontWeight: "700" }}>VA+VR</Text> se algum deles for maior que zero; caso contrário,
        usará o Valor (Face).
      </Text>

      <LabeledInput
        label="% de venda"
        value={salePctStr}
        onChangeText={setSalePctStr}
        keyboardType={kb("numeric")}
        placeholder="ex.: 15"
        right="%"
      />

      <Text style={{ color: COLORS.muted, marginTop: 12, marginBottom: 6 }}>Data e hora da venda</Text>
      <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
        <Select label="Dia" value={selDay} onChange={(v) => setSelDay(Number(v))} options={dayOptions} style={{ minWidth: 110 }} />
        <Select label="Mês" value={selMonth} onChange={(v) => setSelMonth(Number(v))} options={monthOptions} style={{ minWidth: 140 }} />
        <Select label="Ano" value={selYear} onChange={(v) => setSelYear(Number(v))} options={yearOptions} style={{ minWidth: 130 }} />
        <Select
          label="Hora"
          value={selHour}
          onChange={(v) => setSelHour(Number(v))}
          options={hourOptions}
          style={{ minWidth: 110 }}
          disabled={useNowTime}
        />
        <Select
          label="Min"
          value={selMinute}
          onChange={(v) => setSelMinute(Number(v))}
          options={minuteOptions}
          style={{ minWidth: 110 }}
          disabled={useNowTime}
        />
      </View>

      <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
        <Switch value={useNowTime} onValueChange={setUseNowTime} />
        <Text style={{ color: COLORS.text, marginLeft: 8, fontWeight: "600" }}>Usar hora atual automaticamente</Text>
      </View>

      <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
        <PrimaryButton title="Adicionar venda" onPress={onAddSale} />
      </View>

      <View style={{ marginTop: 18 }}>
        <Text style={{ color: "#fff", fontSize: 16, fontWeight: "800", marginBottom: 8 }}>Histórico recente</Text>

        {sales.length === 0 ? (
          <Text style={{ color: COLORS.muted }}>Ainda não há vendas cadastradas.</Text>
        ) : (
          sales.slice(0, 12).map((s) => {
            const d = new Date(s.dateISO);
            const face = (s.faceCents || 0) / 100;
            const fee = face * (s.salePct || 0);
            const payout = face - fee;

            return (
              <View
                key={s.id}
                style={{
                  backgroundColor: COLORS.surface,
                  borderWidth: 1,
                  borderColor: COLORS.border,
                  borderRadius: 12,
                  padding: 10,
                  marginBottom: 8,
                }}
              >
                <Text style={{ color: COLORS.text, fontWeight: "800" }}>
                  {d.toLocaleDateString("pt-BR")} {d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                </Text>

                {role === "admin" && <Text style={{ color: COLORS.dim, fontSize: 12 }}>CreatedBy: {s.createdBy || "—"}</Text>}

                <Text style={{ color: COLORS.muted }}>
                  {s.clientName ? `${s.clientName} • ` : ""}
                  {providerName(s.providerId)}
                </Text>
                <Text style={{ color: COLORS.muted }}>
                  Face: {currencyBR(face)} • Pagar: {currencyBR(payout)}
                </Text>

                {s.paid ? (
                  <Text style={{ color: "#7ee787", fontWeight: "800", marginTop: 2 }}>Pago ✅</Text>
                ) : (
                  <Text style={{ color: "#fbbf24", fontWeight: "800", marginTop: 2 }}>Pendente ⏳</Text>
                )}
              </View>
            );
          })
        )}

        <TouchableOpacity
          onPress={() => setTab("vendas")}
          style={{
            marginTop: 10,
            paddingVertical: 10,
            borderRadius: 10,
            alignItems: "center",
            backgroundColor: COLORS.surface2,
            borderWidth: 1,
            borderColor: COLORS.border,
          }}
        >
          <Text style={{ color: COLORS.text, fontWeight: "800" }}>Ver todas em “Vendas & Exportar”</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}