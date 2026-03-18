// src/screens/tabs/ClientesTab.js
import React from "react";
import { ScrollView, Text, View } from "react-native";

import { APP_COLORS, PROVIDERS } from "../../constants/appConstants";
import Select from "../../components/ui/Select";
import Card from "../../components/ui/Card";
import { LabeledInput, CpfInput, PhoneInput, PixKeyInput } from "../../components/ui/Inputs";
import { PrimaryButton, SecondaryButton, DangerButton } from "../../components/ui/Buttons";

import { providerName } from "../../utils/formatters";

const COLORS = APP_COLORS;

const kb = (kind) => {
  if (Platform.OS === "web") return "default";
  if (kind === "phone") return "phone-pad";
  if (kind === "numeric") return "numeric";
  if (kind === "email") return "email-address";
  return "default";
};

export default function ClientesTab({
  clients,
  cliName,
  setCliName,
  cliPhone,
  setCliPhone,
  cliCpf,
  setCliCpf,
  cliPixType,
  setCliPixType,
  cliPixKey,
  setCliPixKey,
  cliProviderId,
  setCliProviderId,
  onAddClient,
  onSyncNow,
  onEditClient,
  onDeleteClient,
}) {
  return (
    <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="always">
      <Text style={{ color: "#fff", fontSize: 22, fontWeight: "700", marginBottom: 8 }}>
        Clientes (Supabase + Async)
      </Text>

      <Text style={{ color: COLORS.textDim, fontSize: 12, marginBottom: 10 }}>
        Clientes sincronizam no Supabase por usuário (created_by) e ficam em cache no Async para abrir rápido/offline.
      </Text>

      <View style={{ flexDirection: "row", gap: 12 }}>
        <SecondaryButton title="Sincronizar agora" onPress={onSyncNow} />
      </View>

      <LabeledInput
        label="Nome completo"
        value={cliName}
        onChangeText={setCliName}
        placeholder="ex.: Maria Silva"
        keyboardType={kb()}
        autoCapitalize="words"
      />

      <PhoneInput label="Telefone" value={cliPhone} onChange={setCliPhone} />
      <CpfInput label="CPF" value={cliCpf} onChange={setCliCpf} />

      <Select
        label="Tipo de chave PIX"
        value={cliPixType}
        onChange={(v) => setCliPixType(String(v))}
        options={[
          { label: "CPF", value: "cpf" },
          { label: "CNPJ", value: "cnpj" },
          { label: "Telefone", value: "phone" },
          { label: "E-mail", value: "email" },
          { label: "Chave aleatória", value: "random" },
        ]}
      />

      <PixKeyInput label="Chave PIX" pixType={cliPixType} value={cliPixKey} onChange={setCliPixKey} />

      <Select
        label="Provedor padrão"
        value={cliProviderId}
        onChange={(v) => setCliProviderId(String(v))}
        options={PROVIDERS.map((p) => ({ label: p.name, value: p.id }))}
      />

      <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
        <PrimaryButton title="Adicionar cliente" onPress={onAddClient} />
      </View>

      <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700", marginTop: 20 }}>
        Lista de clientes
      </Text>

      {clients.map((c) => (
        <View
          key={c.id}
          style={{
            marginTop: 10,
            backgroundColor: COLORS.panel,
            padding: 12,
            borderRadius: 12,
            borderColor: COLORS.border,
            borderWidth: 1,
          }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
            <Text style={{ color: COLORS.text, fontWeight: "700", flex: 1 }}>{c.name}</Text>

            {c.pendingSync ? (
              <View style={{ paddingVertical: 4, paddingHorizontal: 8, borderRadius: 999, backgroundColor: "#7c2d12", borderWidth: 1, borderColor: COLORS.warning }}>
                <Text style={{ color: "#fff", fontWeight: "800", fontSize: 12 }}>OFFLINE</Text>
              </View>
            ) : null}
          </View>

          <Text style={{ color: COLORS.textMuted }}>
            {providerName(c.defaultProviderId)} • Tel: {c.phone || "—"} • CPF: {c.cpf || "—"}
          </Text>
          <Text style={{ color: COLORS.textMuted }}>
            PIX ({c.pixType?.toUpperCase()}): {c.pixKey || "—"}
          </Text>

          <View style={{ flexDirection: "row", gap: 12, marginTop: 8, flexWrap: "wrap" }}>
            <Card title="Total vendido" value={((c.totalSoldCents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} />
            <Card title="A pagar (total)" value={((c.toPayCents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} />
          </View>

          <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
            <SecondaryButton title="Editar" onPress={() => onEditClient(c)} />
            <DangerButton title="Excluir" onPress={() => onDeleteClient(c)} />
          </View>
        </View>
      ))}
    </ScrollView>
  );
}