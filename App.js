// app.js
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Modal,
  AppState,
} from "react-native";

import AsyncStorage from "@react-native-async-storage/async-storage";
import * as FileSystem from "expo-file-system";
import { createClient } from "@supabase/supabase-js";

/** =========================
 *  SUPABASE
 *  ========================= */
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

const supabase = createClient(SUPABASE_URL || "", SUPABASE_ANON_KEY || "");

// Tabelas (ajuste aqui se no seu projeto tiver nomes diferentes)
const SALES_TABLE = "sales";
const CLIENTS_TABLE = "clients";
const PROFILE_TABLE = "profile";

/** =========================
 *  Constantes do App
 *  ========================= */
const PROVIDERS = [
  { id: "alelo", name: "Alelo", retentionPct: 0.069 },
  { id: "ticket", name: "Ticket", retentionPct: 0.05 },
  { id: "vrb", name: "VR Benefícios", retentionPct: 0.05 },
  { id: "pluxee", name: "Pluxee", retentionPct: 0.055 },
  { id: "up", name: "Up Brasil", retentionPct: 0.055 },
  { id: "caju", name: "Caju", retentionPct: 0.038 },
  { id: "flash", name: "Flash", retentionPct: 0.038 },
  { id: "swile", name: "Swile", retentionPct: 0.038 },
];

const MONTHS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

// Caches locais (Async + Supabase juntos)
const STORAGE_CLIENTS_CACHE_PREFIX = "@vr_clients_cache_v1_user_";
const STORAGE_SALES_CACHE_PREFIX = "@vr_sales_cache_v1_user_";

/** =========================
 *  Utils
 *  ========================= */
const currencyBR = (v) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(isNaN(v) ? 0 : v);

const providerName = (id) => PROVIDERS.find((p) => p.id === id)?.name ?? id;
const pad2 = (n) => String(n).padStart(2, "0");
const daysInMonth = (y, m1to12) => new Date(y, m1to12, 0).getDate();
const normalizeEmail = (s) => String(s || "").trim().toLowerCase();

// UUID seguro (web e mobile)
const genId = () => {
  try {
    if (typeof crypto !== "undefined" && crypto?.randomUUID) return crypto.randomUUID();
  } catch {}
  // fallback
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
};

/** ---- Máscara de dinheiro ---- */
function moneyToCents(str) {
  if (typeof str !== "string") return 0;
  const onlyDigits = str.replace(/\D/g, "");
  if (!onlyDigits) return 0;
  const cents = parseInt(onlyDigits, 10);
  return isNaN(cents) ? 0 : cents;
}
function centsToMoneyStr(cents) {
  const v = (cents || 0) / 100;
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
function MoneyInput({ label, valueCents, onChangeCents, placeholder = "R$ 0,00" }) {
  const [text, setText] = useState(centsToMoneyStr(valueCents));
  useEffect(() => setText(centsToMoneyStr(valueCents)), [valueCents]);

  const handleChange = (t) => {
    const cents = moneyToCents(t);
    onChangeCents(cents);
    setText(t);
  };

  return (
    <View style={{ marginTop: 10 }}>
      <Text style={{ color: "#9fb3c8", marginBottom: 6 }}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#121a2a",
          borderWidth: 1,
          borderColor: "#1f2a44",
          borderRadius: 10,
          paddingHorizontal: 10,
        }}
      >
        <TextInput
          value={text}
          onChangeText={handleChange}
          placeholder={placeholder}
          placeholderTextColor="#5f6f86"
          keyboardType={Platform.OS === "web" ? "default" : "numeric"}
          blurOnSubmit={false}
          onSubmitEditing={() => {}}
          autoCorrect={false}
          autoCapitalize="none"
          onKeyPress={(e) => e.stopPropagation?.()}
          enterKeyHint="next"
          style={{ color: "#fff", flex: 1, paddingVertical: 10 }}
        />
      </View>
    </View>
  );
}

/** ---- Máscara CPF ---- */
const maskCPF = (digits) => {
  const only = String(digits || "").replace(/\D/g, "").slice(0, 11);
  const a = only.slice(0, 3);
  const b = only.slice(3, 6);
  const c = only.slice(6, 9);
  const d = only.slice(9, 11);
  let out = "";
  if (a) out += a;
  if (b) out += (out ? "." : "") + b;
  if (c) out += (out ? "." : "") + c;
  if (d) out += (out ? "-" : "") + d;
  return out;
};
function CpfInput({ label, value, onChange }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={{ color: "#9fb3c8", marginBottom: 6 }}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#121a2a",
          borderWidth: 1,
          borderColor: "#1f2a44",
          borderRadius: 10,
          paddingHorizontal: 10,
        }}
      >
        <TextInput
          value={value ?? ""}
          onChangeText={(t) => onChange(maskCPF(t))}
          placeholder="000.000.000-00"
          placeholderTextColor="#5f6f86"
          blurOnSubmit={false}
          onSubmitEditing={() => {}}
          autoCorrect={false}
          autoCapitalize="none"
          keyboardType={Platform.OS === "web" ? "default" : "numeric"}
          onKeyPress={(e) => e.stopPropagation?.()}
          enterKeyHint="next"
          style={{ color: "#fff", flex: 1, paddingVertical: 10 }}
        />
      </View>
    </View>
  );
}

/** ---- Máscara de Telefone (+55 (DD) 99999-9999) ---- */
const maskPhoneBR = (input) => {
  let only = String(input || "").replace(/\D/g, "");
  if (only.startsWith("55")) only = only.slice(2);
  only = only.slice(0, 11);

  const ddd = only.slice(0, 2);
  const local = only.slice(2);

  let formatted = "+55";
  formatted += " (";
  if (ddd.length > 0) {
    formatted += ddd;
    if (ddd.length === 2) formatted += ") ";
  }
  if (local.length > 0) {
    if (local.length <= 5) formatted += local;
    else formatted += `${local.slice(0, 5)}-${local.slice(5)}`;
  }
  return formatted;
};
function PhoneInput({ label, value, onChange }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={{ color: "#9fb3c8", marginBottom: 6 }}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#121a2a",
          borderWidth: 1,
          borderColor: "#1f2a44",
          borderRadius: 10,
          paddingHorizontal: 10,
        }}
      >
        <TextInput
          value={value ?? ""}
          onChangeText={(t) => onChange(maskPhoneBR(t))}
          placeholder="+55 (11) 91234-5678"
          placeholderTextColor="#5f6f86"
          blurOnSubmit={false}
          onSubmitEditing={() => {}}
          autoCorrect={false}
          autoCapitalize="none"
          keyboardType={Platform.OS === "web" ? "default" : "phone-pad"}
          onKeyPress={(e) => e.stopPropagation?.()}
          enterKeyHint="next"
          style={{ color: "#fff", flex: 1, paddingVertical: 10 }}
        />
      </View>
    </View>
  );
}

/** ---- PIX: máscara por tipo ---- */
const maskCNPJ = (digits) => {
  const only = String(digits || "").replace(/\D/g, "").slice(0, 14);
  const a = only.slice(0, 2);
  const b = only.slice(2, 5);
  const c = only.slice(5, 8);
  const d = only.slice(8, 12);
  const e = only.slice(12, 14);
  let out = "";
  if (a) out += a;
  if (b) out += (out ? "." : "") + b;
  if (c) out += (out ? "." : "") + c;
  if (d) out += (out ? "/" : "") + d;
  if (e) out += (out ? "-" : "") + e;
  return out;
};
const maskUUID = (input) => {
  const only = String(input || "").toLowerCase().replace(/[^0-9a-f]/g, "").slice(0, 32);
  const p1 = only.slice(0, 8);
  const p2 = only.slice(8, 12);
  const p3 = only.slice(12, 16);
  const p4 = only.slice(16, 20);
  const p5 = only.slice(20, 32);
  let out = p1;
  if (p2) out += "-" + p2;
  if (p3) out += "-" + p3;
  if (p4) out += "-" + p4;
  if (p5) out += "-" + p5;
  return out;
};
const maskPixKeyByType = (pixType, value) => {
  const t = String(pixType || "cpf");
  if (t === "cpf") return maskCPF(value);
  if (t === "cnpj") return maskCNPJ(value);
  if (t === "phone") return maskPhoneBR(value);
  if (t === "email") return normalizeEmail(value);
  if (t === "random") return maskUUID(value);
  return String(value || "");
};
const pixPlaceholder = (pixType) => {
  switch (pixType) {
    case "cpf":
      return "000.000.000-00";
    case "cnpj":
      return "00.000.000/0000-00";
    case "phone":
      return "+55 (11) 91234-5678";
    case "email":
      return "email@dominio.com";
    case "random":
      return "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx";
    default:
      return "Chave PIX";
  }
};
const pixKeyboard = (pixType) => {
  if (Platform.OS === "web") return "default";
  if (pixType === "phone") return "phone-pad";
  if (pixType === "email") return "email-address";
  if (pixType === "cpf" || pixType === "cnpj") return "numeric";
  return "default";
};
function PixKeyInput({ label, pixType, value, onChange }) {
  useEffect(() => {
    onChange(maskPixKeyByType(pixType, value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pixType]);

  return (
    <View style={{ marginTop: 10 }}>
      <Text style={{ color: "#9fb3c8", marginBottom: 6 }}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#121a2a",
          borderWidth: 1,
          borderColor: "#1f2a44",
          borderRadius: 10,
          paddingHorizontal: 10,
        }}
      >
        <TextInput
          value={value ?? ""}
          onChangeText={(t) => onChange(maskPixKeyByType(pixType, t))}
          placeholder={pixPlaceholder(pixType)}
          placeholderTextColor="#5f6f86"
          blurOnSubmit={false}
          onSubmitEditing={() => {}}
          autoCorrect={false}
          autoCapitalize="none"
          keyboardType={pixKeyboard(pixType)}
          onKeyPress={(e) => e.stopPropagation?.()}
          enterKeyHint="next"
          style={{ color: "#fff", flex: 1, paddingVertical: 10 }}
        />
      </View>
    </View>
  );
}

/** ---- Porcentagem ---- */
const pctStrToFloat = (s) => {
  const n = parseFloat(String(s).replace(",", ".").trim());
  return isNaN(n) ? 0 : n / 100;
};

/** ---- UI helpers ---- */
function Card({ title, value }) {
  return (
    <View
      style={{
        flex: 1,
        minWidth: 150,
        backgroundColor: "#121a2a",
        padding: 12,
        borderRadius: 12,
        borderColor: "#1f2a44",
        borderWidth: 1,
      }}
    >
      <Text style={{ color: "#9fb3c8", fontSize: 12 }}>{title}</Text>
      <Text style={{ color: "#fff", fontSize: 18, fontWeight: "800", marginTop: 4 }}>{value}</Text>
    </View>
  );
}
function PrimaryButton({ title, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{ flex: 1, backgroundColor: "#2563eb", padding: 12, borderRadius: 10, alignItems: "center" }}
    >
      <Text style={{ color: "#fff", fontWeight: "700" }}>{title}</Text>
    </TouchableOpacity>
  );
}
function SecondaryButton({ title, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        flex: 1,
        backgroundColor: "#0f172a",
        padding: 12,
        borderRadius: 10,
        alignItems: "center",
        borderWidth: 1,
        borderColor: "#1f2a44",
      }}
    >
      <Text style={{ color: "#dbe7ff", fontWeight: "700" }}>{title}</Text>
    </TouchableOpacity>
  );
}
function DangerButton({ title, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{ flex: 1, backgroundColor: "#dc2626", padding: 12, borderRadius: 10, alignItems: "center" }}
    >
      <Text style={{ color: "#fff", fontWeight: "700" }}>{title}</Text>
    </TouchableOpacity>
  );
}
const kb = (kind) => {
  if (Platform.OS === "web") return "default";
  if (kind === "phone") return "phone-pad";
  if (kind === "numeric") return "numeric";
  return "default";
};
function LabeledInput({ label, value, onChangeText, keyboardType, placeholder, right, autoCapitalize = "none", secure }) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={{ color: "#9fb3c8", marginBottom: 6 }}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: "#121a2a",
          borderWidth: 1,
          borderColor: "#1f2a44",
          borderRadius: 10,
          paddingHorizontal: 10,
        }}
      >
        <TextInput
          value={value ?? ""}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#5f6f86"
          blurOnSubmit={false}
          onSubmitEditing={() => {}}
          autoCorrect={false}
          autoCapitalize={autoCapitalize}
          keyboardType={Platform.OS === "web" ? "default" : keyboardType ?? "default"}
          secureTextEntry={!!secure}
          onKeyPress={(e) => e.stopPropagation?.()}
          enterKeyHint="next"
          style={{ color: "#fff", flex: 1, paddingVertical: 10 }}
        />
        {right ? <Text style={{ color: "#9fb3c8" }}>{right}</Text> : null}
      </View>
    </View>
  );
}

/** =========================
 *  Select (Modal)
 *  ========================= */
function Select({ label, value, onChange, options, placeholder = "Selecione...", style, disabled }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value)?.label ?? placeholder;
  const baseStyle = {
    backgroundColor: disabled ? "#0c1322" : "#0f172a",
    borderWidth: 1,
    borderColor: "#1f2a44",
    borderRadius: 10,
    padding: 12,
    opacity: disabled ? 0.6 : 1,
  };
  return (
    <View style={[{ flex: 1 }, style]}>
      <Text style={{ color: "#9fb3c8", paddingHorizontal: 8, paddingBottom: 6 }}>{label}</Text>
      <Pressable onPress={() => !disabled && setOpen(true)} style={baseStyle}>
        <Text style={{ color: "#fff" }}>{selected}</Text>
      </Pressable>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", padding: 20, justifyContent: "center" }}
        >
          <View
            style={{
              maxHeight: "70%",
              backgroundColor: "#0b1220",
              borderRadius: 16,
              borderWidth: 1,
              borderColor: "#28334d",
              paddingVertical: 8,
            }}
          >
            <Text style={{ color: "#9fb3c8", fontWeight: "700", paddingHorizontal: 14, paddingVertical: 8 }}>
              {label}
            </Text>
            <ScrollView>
              {options.map((opt) => (
                <Pressable
                  key={String(opt.value)}
                  onPress={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  style={({ pressed }) => ({
                    paddingHorizontal: 14,
                    paddingVertical: 12,
                    backgroundColor: pressed ? "#121a2a" : "transparent",
                  })}
                >
                  <Text style={{ color: "#dbe7ff", fontWeight: opt.value === value ? "700" : "400" }}>
                    {opt.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
            <View style={{ height: 8 }} />
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

/** =========================
 *  Gráfico de barras (lucro por mês)
 *  ========================= */
function BarsChart({ data, title }) {
  const max = Math.max(1, ...data);
  const [boxW, setBoxW] = useState(0);
  const [hover, setHover] = useState({ i: -1, x: 0, y: 0 });

  const chartHeight = 200;
  const padH = 16,
    padV = 12;

  const innerW = Math.max(0, boxW - padH * 2);
  const cellW = innerW > 0 ? innerW / data.length : 0;
  const barW = Math.max(16, Math.min(40, cellW * 0.55));

  const showHover = (i, barH) => {
    const x = padH + i * cellW + cellW / 2;
    const y = padV + (chartHeight - barH);
    setHover({ i, x, y });
  };
  const hideHover = () => setHover({ i: -1, x: 0, y: 0 });

  return (
    <View style={{ marginTop: 16 }}>
      <Text style={{ color: "#dbe7ff", fontWeight: "700", marginBottom: 8 }}>{title}</Text>

      <View
        onLayout={(e) => setBoxW(e.nativeEvent.layout.width)}
        style={{
          position: "relative",
          width: "100%",
          borderWidth: 1,
          borderColor: "#1f2a44",
          backgroundColor: "#0f172a",
          borderRadius: 12,
          paddingHorizontal: padH,
          paddingTop: padV,
          paddingBottom: padV,
          overflow: "visible",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "flex-end", height: chartHeight }}>
          {data.map((v, i) => {
            const barH = Math.round((v / max) * (chartHeight - 18));
            return (
              <View key={i} style={{ width: cellW, alignItems: "center" }}>
                <Pressable
                  onHoverIn={() => showHover(i, barH)}
                  onHoverOut={hideHover}
                  onPressIn={() => showHover(i, barH)}
                  onPressOut={hideHover}
                  style={{
                    width: barW,
                    height: barH,
                    backgroundColor: "#2563eb",
                    borderTopLeftRadius: 6,
                    borderTopRightRadius: 6,
                  }}
                />
              </View>
            );
          })}
        </View>

        <View style={{ flexDirection: "row", marginTop: 8 }}>
          {MONTHS.map((m, i) => (
            <View key={m} style={{ width: cellW, alignItems: "center" }}>
              <Text style={{ color: "#9fb3c8", fontSize: 12 }}>{m}</Text>
            </View>
          ))}
        </View>

        {hover.i >= 0 && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: Math.max(8, Math.min(boxW - 140, hover.x - 70)),
              top: Math.max(8, hover.y - 44),
              backgroundColor: "#0b1220",
              borderColor: "#1f2a44",
              borderWidth: 1,
              borderRadius: 8,
              paddingVertical: 6,
              paddingHorizontal: 10,
            }}
          >
            <Text style={{ color: "#dbe7ff", fontWeight: "700", fontSize: 12 }}>{MONTHS[hover.i]}</Text>
            <Text style={{ color: "#7ee787", fontWeight: "700" }}>{currencyBR(data[hover.i])}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

/** =========================
 *  Status pill
 *  ========================= */
function StatusPill({ paid, paidAtISO }) {
  const label = paid ? `Pago em ${new Date(paidAtISO).toLocaleDateString("pt-BR")}` : "Pendente";
  return (
    <View
      style={{
        paddingVertical: 4,
        paddingHorizontal: 8,
        borderRadius: 999,
        backgroundColor: paid ? "#065f46" : "#7c2d12",
        borderWidth: 1,
        borderColor: paid ? "#10b981" : "#f59e0b",
      }}
    >
      <Text style={{ color: "#fff", fontWeight: "700", fontSize: 12 }}>{label}</Text>
    </View>
  );
}

/** =========================
 *  Recalc de agregados do cliente
 *  ========================= */
function recalcClientAggregates(clientsArr, salesArr) {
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

/** =========================
 *  AUTH SCREEN (EMAIL/SENHA - SUPABASE)
 *  ========================= */
function AuthScreen({ onLogged }) {
  const [mode, setMode] = useState("login"); // login | signup
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [loading, setLoading] = useState(false);

  const doLogin = async () => {
    const e = normalizeEmail(email);
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      return Alert.alert("Configuração faltando", "Defina EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY.");
    }
    if (!e) return Alert.alert("Atenção", "Informe o e-mail.");
    if (!pass) return Alert.alert("Atenção", "Informe a senha.");

    setLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email: e, password: pass });
    setLoading(false);

    if (error) return Alert.alert("Erro", error.message);
    if (data?.session) onLogged();
  };

  const doSignup = async () => {
    const e = normalizeEmail(email);
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      return Alert.alert("Configuração faltando", "Defina EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY.");
    }
    if (!e) return Alert.alert("Atenção", "Informe o e-mail.");
    if (!pass || pass.length < 6) return Alert.alert("Atenção", "Senha deve ter ao menos 6 caracteres.");
    if (pass !== pass2) return Alert.alert("Atenção", "As senhas não conferem.");

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({ email: e, password: pass });
    setLoading(false);

    if (error) return Alert.alert("Erro", error.message);

    // cria profile default (se política permitir)
    try {
      const uid = data?.user?.id;
      if (uid) {
        await supabase.from(PROFILE_TABLE).insert([{ id: uid, role: "user" }]);
      }
    } catch {}

    Alert.alert("Ok", "Conta criada! Se o Supabase exigir confirmação por e-mail, confirme e depois faça login.");
    setMode("login");
    setPass("");
    setPass2("");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0B1220" }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 18 }}>
          <View
            style={{
              backgroundColor: "#0f172a",
              borderWidth: 1,
              borderColor: "#1f2a44",
              borderRadius: 18,
              padding: 16,
            }}
          >
            <Text style={{ color: "#fff", fontSize: 22, fontWeight: "800" }}>VR Vendas</Text>
            <Text style={{ color: "#9fb3c8", marginTop: 4 }}>
              {mode === "login" ? "Entre com e-mail e senha" : "Crie sua conta"}
            </Text>

            <LabeledInput
              label="E-mail"
              value={email}
              onChangeText={setEmail}
              placeholder="seuemail@dominio.com"
              keyboardType={Platform.OS === "web" ? "default" : "email-address"}
              autoCapitalize="none"
            />

            <LabeledInput
              label="Senha"
              value={pass}
              onChangeText={setPass}
              placeholder="••••••••"
              keyboardType={kb()}
              autoCapitalize="none"
              secure
            />

            {mode === "signup" && (
              <LabeledInput
                label="Confirmar senha"
                value={pass2}
                onChangeText={setPass2}
                placeholder="••••••••"
                keyboardType={kb()}
                autoCapitalize="none"
                secure
              />
            )}

            <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
              {mode === "login" ? (
                <PrimaryButton title={loading ? "Entrando..." : "Entrar"} onPress={doLogin} />
              ) : (
                <PrimaryButton title={loading ? "Criando..." : "Criar conta"} onPress={doSignup} />
              )}
            </View>

            <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
              <SecondaryButton
                title={mode === "login" ? "Criar conta" : "Já tenho conta"}
                onPress={() => {
                  setMode((m) => (m === "login" ? "signup" : "login"));
                  setPass("");
                  setPass2("");
                }}
              />
            </View>

            <Text style={{ color: "#6f8299", fontSize: 12, marginTop: 12 }}>
              Dica: se ficar “sem dados”, verifique as env vars do Supabase no deploy.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** =========================
 *  App
 *  ========================= */
export default function App() {
  const nowRef = useRef(new Date());
  const now = nowRef.current;

  /** ===== sessão/usuário ===== */
  const [authChecked, setAuthChecked] = useState(false);
  const [session, setSession] = useState(null);
  const user = session?.user || null;

  /** ===== role ===== */
  const [role, setRole] = useState("user"); // user | admin

  /** ===== Abas ===== */
  const [tab, setTab] = useState("cadastro");

  /** ===== vendas / clientes ===== */
  const [sales, setSales] = useState([]);
  const [clients, setClients] = useState([]);

  /** ===== formulário de venda ===== */
  const [clientId, setClientId] = useState("none");
  const [providerId, setProviderId] = useState(PROVIDERS[0].id);
  const [faceCents, setFaceCents] = useState(10000);
  const [vaCents, setVaCents] = useState(0);
  const [vrCents, setVrCents] = useState(0);
  const [salePctStr, setSalePctStr] = useState("15");

  /** ===== data/hora da venda ===== */
  const [selYear, setSelYear] = useState(now.getFullYear());
  const [selMonth, setSelMonth] = useState(now.getMonth() + 1);
  const [selDay, setSelDay] = useState(now.getDate());
  const [selHour, setSelHour] = useState(now.getHours());
  const [selMinute, setSelMinute] = useState(Math.floor(now.getMinutes() / 5) * 5);
  const [useNowTime, setUseNowTime] = useState(true);

  /** ===== filtros de vendas ===== */
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [soldBaseVendas, setSoldBaseVendas] = useState("face");
  const [providerFilterVendas, setProviderFilterVendas] = useState("all");

  /** ===== resumo ===== */
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const [providerFilterResumo, setProviderFilterResumo] = useState("all");
  const [soldBaseResumo, setSoldBaseResumo] = useState("face");

  /** ===== edição / pagamento ===== */
  const [editSale, setEditSale] = useState(null);
  const [markPaidSale, setMarkPaidSale] = useState(null);
  const [paidAmountCents, setPaidAmountCents] = useState(0);
  const [paidMethod, setPaidMethod] = useState("pix");
  const [paidNotes, setPaidNotes] = useState("");

  /** ===== excluir cliente ===== */
  const [confirmDeleteClient, setConfirmDeleteClient] = useState(null);

  /** ===== editar cliente ===== */
  const [editClient, setEditClient] = useState(null);
  const [editCliName, setEditCliName] = useState("");
  const [editCliPhone, setEditCliPhone] = useState("");
  const [editCliCpf, setEditCliCpf] = useState("");
  const [editCliPixType, setEditCliPixType] = useState("cpf");
  const [editCliPixKey, setEditCliPixKey] = useState("");
  const [editCliProviderId, setEditCliProviderId] = useState(PROVIDERS[0].id);

  /** ===== clientes – form ===== */
  const [cliName, setCliName] = useState("");
  const [cliPhone, setCliPhone] = useState("");
  const [cliCpf, setCliCpf] = useState("");
  const [cliPixType, setCliPixType] = useState("cpf");
  const [cliPixKey, setCliPixKey] = useState("");
  const [cliProviderId, setCliProviderId] = useState(PROVIDERS[0].id);

  /** =========================
   *  AUTH SESSION
   *  ========================= */
  useEffect(() => {
    let sub;
    (async () => {
      const { data } = await supabase.auth.getSession();
      setSession(data?.session ?? null);

      const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
        setSession(newSession);
      });
      sub = listener?.subscription;

      setAuthChecked(true);
    })();

    return () => sub?.unsubscribe?.();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setSession(null);
    setRole("user");
    setSales([]);
    setClients([]);
    setClientId("none");
    setProviderId(PROVIDERS[0].id);
  };

  /** =========================
   *  ROLE (profile)
   *  ========================= */
  const fetchRole = async () => {
    try {
      if (!user?.id) return setRole("user");

      const { data, error } = await supabase.from(PROFILE_TABLE).select("role").eq("id", user.id).single();

      if (error || !data?.role) {
        try {
          await supabase.from(PROFILE_TABLE).insert([{ id: user.id, role: "user" }]);
        } catch {}
        setRole("user");
        return;
      }
      setRole(data.role === "admin" ? "admin" : "user");
    } catch {
      setRole("user");
    }
  };

  /** =========================
   *  SALES (Supabase)
   *  ========================= */
  const mapRowToSale = (r) => ({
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
  });

  const salesCacheKey = user?.id ? `${STORAGE_SALES_CACHE_PREFIX}${user.id}` : null;

  const loadSalesFromSupabase = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from(SALES_TABLE)
        .select("*")
        .order("date_at", { ascending: false });

      if (error) {
        Alert.alert("Erro", "Não consegui carregar as vendas do Supabase.");
        return;
      }

      const mapped = (data || []).map(mapRowToSale);
      setSales(mapped);

      // Recalcula agregados dos clientes com base nas vendas carregadas
      setClients((prev) => recalcClientAggregates(prev, mapped));

      // cache
      try {
        if (salesCacheKey) await AsyncStorage.setItem(salesCacheKey, JSON.stringify(mapped));
      } catch {}
    } catch {
      // offline: fica no cache
    }
  };

  /** =========================
   *  CLIENTS (Supabase + Async cache)
   *  ========================= */
  const clientsCacheKey = user?.id ? `${STORAGE_CLIENTS_CACHE_PREFIX}${user.id}` : null;

  const mapRowToClient = (r) => ({
    id: r.id,
    createdBy: r.created_by,
    name: r.name || "",
    phone: r.phone || "",
    cpf: r.cpf || "",
    pixType: r.pix_type || "cpf",
    pixKey: r.pix_key || "",
    defaultProviderId: r.default_provider_id || PROVIDERS[0].id,
    createdAt: r.created_at || new Date().toISOString(),
    // agregados (recalculados)
    totalSoldCents: 0,
    toPayCents: 0,
    transferredCents: 0,
    // sync flag local (não vai pro supabase)
    pendingSync: false,
  });

  const persistClientsCache = async (arr) => {
    setClients(arr);
    try {
      if (clientsCacheKey) await AsyncStorage.setItem(clientsCacheKey, JSON.stringify(arr));
    } catch {}
  };

  const restoreClientsCache = async () => {
    try {
      if (!clientsCacheKey) return;
      const raw = await AsyncStorage.getItem(clientsCacheKey);
      const loaded = raw ? JSON.parse(raw) : [];
      const recalced = recalcClientAggregates(loaded, sales);
      setClients(recalced);
    } catch {}
  };

  const upsertClientSupabase = async (client) => {
    if (!user?.id) return;

    const row = {
      id: client.id,
      created_by: user.id,
      name: client.name,
      phone: client.phone || "",
      cpf: client.cpf || "",
      pix_type: client.pixType || "cpf",
      pix_key: client.pixKey || "",
      default_provider_id: client.defaultProviderId || PROVIDERS[0].id,
      created_at: client.createdAt || new Date().toISOString(),
    };

    // upsert com onConflict "id"
    const { error } = await supabase.from(CLIENTS_TABLE).upsert([row], { onConflict: "id" });
    if (error) throw error;
  };

  const loadClientsFromSupabase = async () => {
    if (!user?.id) return;

    try {
      const { data, error } = await supabase
        .from(CLIENTS_TABLE)
        .select("*")
        .order("created_at", { ascending: false });

      if (error) {
        // se falhar, não trava
        return;
      }

      const remote = (data || []).map(mapRowToClient);

      // merge remoto + local cache (mantendo remoto como fonte principal)
      let local = [];
      try {
        const raw = clientsCacheKey ? await AsyncStorage.getItem(clientsCacheKey) : null;
        local = raw ? JSON.parse(raw) : [];
      } catch {}

      const remoteMap = new Map(remote.map((c) => [c.id, c]));
      const localMap = new Map((local || []).map((c) => [c.id, c]));

      // itens locais que não existem no remoto -> tenta subir
      for (const [id, lc] of localMap.entries()) {
        if (!remoteMap.has(id)) {
          try {
            await upsertClientSupabase(lc);
            remoteMap.set(id, { ...lc, pendingSync: false });
          } catch {
            // mantém local como pendente
            remoteMap.set(id, { ...lc, pendingSync: true });
          }
        } else {
          // se tinha pending local, tenta sincronizar por cima (opcional)
          if (lc?.pendingSync) {
            try {
              await upsertClientSupabase(lc);
              remoteMap.set(id, { ...remoteMap.get(id), pendingSync: false });
            } catch {
              remoteMap.set(id, { ...remoteMap.get(id), pendingSync: true });
            }
          }
        }
      }

      const merged = Array.from(remoteMap.values());
      const recalced = recalcClientAggregates(merged, sales);
      await persistClientsCache(recalced);
    } catch {
      // offline ok
    }
  };

  const forceSyncClients = async () => {
    if (!user?.id) return;
    const base = [...clients];
    let changed = false;

    for (const c of base) {
      if (c?.pendingSync) {
        try {
          await upsertClientSupabase(c);
          c.pendingSync = false;
          changed = true;
        } catch {}
      }
    }
    if (changed) await persistClientsCache(recalcClientAggregates(base, sales));
    await loadClientsFromSupabase();
    Alert.alert("Ok", "Sincronização de clientes concluída.");
  };

  /** =========================
   *  Auto-refresh: ao voltar pro app / a cada 20s
   *  ========================= */
  useEffect(() => {
    if (!user?.id) return;

    let mounted = true;

    const restoreCache = async () => {
      try {
        if (!salesCacheKey) return;
        const raw = await AsyncStorage.getItem(salesCacheKey);
        if (raw && mounted) setSales(JSON.parse(raw));
      } catch {}
    };

    restoreCache();
    restoreClientsCache();
    loadSalesFromSupabase();
    loadClientsFromSupabase();

    const appStateSub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        loadSalesFromSupabase();
        loadClientsFromSupabase();
      }
    });

    const interval = setInterval(() => {
      loadSalesFromSupabase();
      loadClientsFromSupabase();
    }, 20000);

    return () => {
      mounted = false;
      appStateSub?.remove?.();
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  /** Quando logar: busca role + carrega caches + carrega supabase */
  useEffect(() => {
    if (!user?.id) return;

    (async () => {
      await fetchRole();
      await restoreClientsCache();
      await loadSalesFromSupabase();
      await loadClientsFromSupabase();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  /** ===== Helpers de selects ===== */
  const availableYears = useMemo(() => {
    const yearsSet = new Set();
    sales.forEach((s) => yearsSet.add(new Date(s.dateISO).getFullYear()));
    yearsSet.add(now.getFullYear());
    return Array.from(yearsSet).sort((a, b) => b - a);
  }, [sales, now]);

  const maxDays = useMemo(() => daysInMonth(selYear, selMonth), [selYear, selMonth]);
  useEffect(() => setSelDay((d) => Math.min(d, maxDays)), [maxDays]);

  const dayOptions = useMemo(
    () => Array.from({ length: maxDays }, (_, i) => ({ label: pad2(i + 1), value: i + 1 })),
    [maxDays]
  );
  const monthOptions = useMemo(() => Array.from({ length: 12 }, (_, i) => ({ label: MONTHS[i], value: i + 1 })), []);
  const yearOptions = useMemo(() => {
    const years = new Set(availableYears);
    years.add(now.getFullYear() - 1);
    years.add(now.getFullYear());
    years.add(now.getFullYear() + 1);
    return Array.from(years)
      .sort((a, b) => b - a)
      .map((y) => ({ label: String(y), value: y }));
  }, [availableYears, now]);

  const hourOptions = useMemo(() => Array.from({ length: 24 }, (_, h) => ({ label: pad2(h), value: h })), []);
  const minuteOptions = useMemo(
    () => Array.from({ length: 12 }, (_, i) => i * 5).map((m) => ({ label: pad2(m), value: m })),
    []
  );

  /** ===== Clientes ===== */
  const clientsOptions = useMemo(
    () => [{ label: "Sem cliente", value: "none" }, ...clients.map((c) => ({ label: c.name, value: c.id }))],
    [clients]
  );
  const getClientById = (id) => clients.find((c) => c.id === id);

  /** Ajusta provedor ao escolher cliente */
  useEffect(() => {
    if (clientId && clientId !== "none") {
      const c = getClientById(clientId);
      if (c?.defaultProviderId) setProviderId(c.defaultProviderId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  /** ===== ADD CLIENTE (Supabase + cache) ===== */
  const handleAddClient = async () => {
    const name = (cliName || "").trim();
    if (!name) return Alert.alert("Atenção", "Informe o nome do cliente.");
    if (!user?.id) return;

    const newClient = {
      id: genId(),
      createdBy: user.id,
      name,
      phone: (cliPhone || "").trim(),
      cpf: (cliCpf || "").trim(),
      pixType: cliPixType,
      pixKey: (cliPixKey || "").trim(),
      defaultProviderId: cliProviderId,
      createdAt: new Date().toISOString(),
      totalSoldCents: 0,
      toPayCents: 0,
      transferredCents: 0,
      pendingSync: false,
    };

    // primeiro: atualiza local (pra ficar instantâneo)
    const baseLocal = [newClient, ...clients];
    await persistClientsCache(recalcClientAggregates(baseLocal, sales));

    // tenta subir no supabase
    try {
      await upsertClientSupabase(newClient);
    } catch {
      // marca pendente
      const flagged = [ { ...newClient, pendingSync: true }, ...clients ];
      await persistClientsCache(recalcClientAggregates(flagged, sales));
      Alert.alert("Atenção", "Cliente salvo localmente (offline). Assim que conectar, sincroniza.");
    }

    setCliName("");
    setCliPhone("");
    setCliCpf("");
    setCliPixType("cpf");
    setCliPixKey("");
    setCliProviderId(PROVIDERS[0].id);

    Alert.alert("Pronto", "Cliente cadastrado!");
    await loadClientsFromSupabase();
  };

  /** ===== ADD VENDA (Supabase) ===== */
  const derivedFaceCents = (vaCents || 0) + (vrCents || 0);
  const faceCentsToUse = derivedFaceCents > 0 ? derivedFaceCents : faceCents || 0;

  const handleAddSale = async () => {
    if (!user?.id) return;

    const face = faceCentsToUse / 100;
    const salePct = pctStrToFloat(salePctStr);

    if (face <= 0) return Alert.alert("Ops", "Informe um valor válido (preencha VA/VR ou Valor Face).");
    if (salePct <= 0 || salePct > 1) return Alert.alert("Ops", "Informe um % de venda entre 0 e 100.");

    const retention = PROVIDERS.find((p) => p.id === providerId)?.retentionPct || 0;
    if (salePct < retention) {
      return Alert.alert(
        "Atenção",
        `O % de venda (${(salePct * 100).toFixed(2)}%) não pode ser menor que a retenção do provedor (${(
          retention * 100
        ).toFixed(2)}%).`
      );
    }

    const nowAtSave = new Date();
    const hour = useNowTime ? nowAtSave.getHours() : selHour;
    const minute = useNowTime ? nowAtSave.getMinutes() : selMinute;

    const d = new Date(selYear, selMonth - 1, selDay, hour, minute, 0);
    if (isNaN(d.getTime())) return Alert.alert("Ops", "Data/hora inválidas.");

    const cli = clientId !== "none" ? getClientById(clientId) : null;

    const insertRow = {
      created_by: user.id,
      date_at: d.toISOString(),

      client_id: clientId !== "none" ? String(clientId) : null,
      client_name: cli?.name ?? "",

      provider_id: providerId,

      face_cents: faceCentsToUse,
      va_cents: vaCents || 0,
      vr_cents: vrCents || 0,

      sale_pct: salePct,
      retention_pct: retention,

      paid: false,
    };

    const { error } = await supabase.from(SALES_TABLE).insert([insertRow]);
    if (error) return Alert.alert("Erro ao salvar", error.message);

    setVaCents(0);
    setVrCents(0);
    setFaceCents(10000);

    await loadSalesFromSupabase();
    Alert.alert("Ok", "Venda registrada!");
  };

  /** ===== Exportar CSV ===== */
  const handleExportCSV = async () => {
    if (sales.length === 0) return Alert.alert("Nada para exportar", "Registre ao menos uma venda.");

    const header = [
      "ID",
      role === "admin" ? "CreatedBy" : null,
      "Data",
      "Cliente",
      "Provedor",
      "VA (R$)",
      "VR (R$)",
      "Valor Face (R$)",
      "% Venda",
      "% Retenção",
      "Taxa Cobrança (R$)",
      "Lucro (R$)",
      "Pago?",
      "Pago em",
      "Valor Pago (R$)",
      "Método",
      "Observações",
    ].filter(Boolean);

    const rows = sales.map((s) => {
      const d = new Date(s.dateISO);
      const face = (s.faceCents || 0) / 100;
      const va = (s.vaCents || 0) / 100;
      const vr = (s.vrCents || 0) / 100;
      const fee = face * s.salePct;
      const profit = face * (s.salePct - s.retentionPct);
      const dataTxt = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()} ${pad2(d.getHours())}:${pad2(
        d.getMinutes()
      )}`;

      const base = [
        s.id,
        role === "admin" ? (s.createdBy || "") : null,
        dataTxt,
        s.clientName || "",
        providerName(s.providerId),
        va.toFixed(2).replace(".", ","),
        vr.toFixed(2).replace(".", ","),
        face.toFixed(2).replace(".", ","),
        (s.salePct * 100).toFixed(2).replace(".", ",") + "%",
        (s.retentionPct * 100).toFixed(2).replace(".", ",") + "%",
        fee.toFixed(2).replace(".", ","),
        profit.toFixed(2).replace(".", ","),
        s.paid ? "Sim" : "Não",
        s.paidAtISO ? new Date(s.paidAtISO).toLocaleDateString("pt-BR") : "",
        s.paidAmountCents != null ? ((s.paidAmountCents || 0) / 100).toFixed(2).replace(".", ",") : "",
        s.paidMethod ? String(s.paidMethod).toUpperCase() : "",
        s.paidNotes || "",
      ].filter((x) => x !== null);

      return base.join(";");
    });

    const csv = [header.join(";"), ...rows].join("\n");
    const fileName = `vendas-${year}-${pad2(month)}.csv`;

    if (Platform.OS === "web") {
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return;
    }

    const uri = FileSystem.documentDirectory + fileName;
    await FileSystem.writeAsStringAsync(uri, csv);
    try {
      const Sharing = await import("expo-sharing");
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri);
      else Alert.alert("Exportado", `Arquivo salvo em: ${uri}`);
    } catch {
      Alert.alert("Exportado", `Arquivo salvo em: ${uri}\n(Dica: instale 'expo-sharing' para compartilhar)`);
    }
  };

  /** ===== Filtros & Totais ===== */
  const monthSalesVendas = useMemo(() => {
    return sales.filter((s) => {
      const d = new Date(s.dateISO);
      const okMY = d.getMonth() + 1 === month && d.getFullYear() === year;
      const okProvider = providerFilterVendas === "all" ? true : s.providerId === providerFilterVendas;
      return okMY && okProvider;
    });
  }, [sales, month, year, providerFilterVendas]);

  const totalsVendas = useMemo(() => {
    let totalFace = 0,
      totalFee = 0,
      totalProfit = 0;

    monthSalesVendas.forEach((s) => {
      const face = (s.faceCents || 0) / 100;
      totalFace += face;
      totalFee += face * s.salePct;
      totalProfit += face * (s.salePct - s.retentionPct);
    });

    const vendido = soldBaseVendas === "face" ? totalFace : totalFee;
    return { vendido, totalFace, totalFee, totalProfit };
  }, [monthSalesVendas, soldBaseVendas]);

  const transferredVendas = useMemo(() => {
    let tot = 0;
    sales.forEach((s) => {
      if (s.paid && s.paidAtISO) {
        const d = new Date(s.paidAtISO);
        if (d.getMonth() + 1 === month && d.getFullYear() === year) tot += (s.paidAmountCents || 0) / 100;
      }
    });
    return tot;
  }, [sales, month, year]);

  const monthSalesResumo = useMemo(() => {
    return sales.filter((s) => {
      const d = new Date(s.dateISO);
      const okMY = d.getMonth() + 1 === currentMonth && d.getFullYear() === currentYear;
      const okProv = providerFilterResumo === "all" ? true : s.providerId === providerFilterResumo;
      return okMY && okProv;
    });
  }, [sales, currentMonth, currentYear, providerFilterResumo]);

  const totalsResumo = useMemo(() => {
    let totalFace = 0,
      totalFee = 0,
      totalProfit = 0;
    monthSalesResumo.forEach((s) => {
      const face = (s.faceCents || 0) / 100;
      totalFace += face;
      totalFee += face * s.salePct;
      totalProfit += face * (s.salePct - s.retentionPct);
    });
    const vendido = soldBaseResumo === "face" ? totalFace : totalFee;
    return { vendido, totalFace, totalFee, totalProfit };
  }, [monthSalesResumo, soldBaseResumo]);

  const transferredResumo = useMemo(() => {
    let tot = 0;
    sales.forEach((s) => {
      if (s.paid && s.paidAtISO) {
        const d = new Date(s.paidAtISO);
        if (d.getMonth() + 1 === currentMonth && d.getFullYear() === currentYear) tot += (s.paidAmountCents || 0) / 100;
      }
    });
    return tot;
  }, [sales, currentMonth, currentYear]);

  const seriesYearProfitResumo = useMemo(() => {
    const arr = Array(12).fill(0);
    sales.forEach((s) => {
      const d = new Date(s.dateISO);
      if (d.getFullYear() !== currentYear) return;
      if (providerFilterResumo !== "all" && s.providerId !== providerFilterResumo) return;

      const face = (s.faceCents || 0) / 100;
      arr[d.getMonth()] += face * (s.salePct - s.retentionPct);
    });
    return arr;
  }, [sales, currentYear, providerFilterResumo]);

  /** ===== Nota (texto) ===== */
  const shareNota = async (s) => {
    const d = new Date(s.dateISO);
    const face = (s.faceCents || 0) / 100;
    const va = (s.vaCents || 0) / 100;
    const vr = (s.vrCents || 0) / 100;
    const fee = face * s.salePct;
    const payoff = face - fee;
    const profit = face * (s.salePct - s.retentionPct);
    const cliente = s.clientName || "—";
    const mes = MONTHS[d.getMonth()];
    const data = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;

    const linhasVA = va > 0 ? `VA: ${currencyBR(va)}\n` : "";
    const linhasVR = vr > 0 ? `VR: ${currencyBR(vr)}\n` : "";

    const txt = `*Venda – ${mes}/${d.getFullYear()}* ✨
*Cliente:* ${cliente}
*Data:* ${data}
${linhasVA}${linhasVR}Face (VA+VR): ${currencyBR(face)}
% cobrada: ${(s.salePct * 100).toFixed(2)}%
Taxa provedor (retenção): ${(s.retentionPct * 100).toFixed(2)}%
--------------------------------
Pagar ao cliente: ${currencyBR(payoff)}
Lucro: ${currencyBR(profit)}
Provedor: ${providerName(s.providerId)}${role === "admin" ? `\nCreatedBy: ${s.createdBy || ""}` : ""}`;

    if (Platform.OS === "web") {
      const blob = new Blob([txt], { type: "text/plain;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `nota-${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${s.id}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      return;
    }

    const uri = FileSystem.documentDirectory + `nota-${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${s.id}.txt`;
    await FileSystem.writeAsStringAsync(uri, txt);
    try {
      const Sharing = await import("expo-sharing");
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri);
      else Alert.alert("Gerado", `Arquivo salvo em: ${uri}`);
    } catch {
      Alert.alert("Gerado", `Arquivo salvo em: ${uri}\n(Dica: instale 'expo-sharing' para compartilhar)`);
    }
  };

  /** ===== Editar venda (Supabase) ===== */
  const openEdit = (s) => setEditSale({ ...s });
  const saveEdit = async () => {
    if (!editSale) return;

    const newFace = (editSale.vaCents || 0) + (editSale.vrCents || 0);
    const faceCentsFinal = newFace > 0 ? newFace : editSale.faceCents || 0;

    const upd = {
      provider_id: editSale.providerId,
      face_cents: faceCentsFinal,
      va_cents: editSale.vaCents || 0,
      vr_cents: editSale.vrCents || 0,
      sale_pct: editSale.salePct,
      retention_pct: PROVIDERS.find((p) => p.id === editSale.providerId)?.retentionPct || editSale.retentionPct,
    };

    const { error } = await supabase.from(SALES_TABLE).update(upd).eq("id", editSale.id);
    if (error) return Alert.alert("Erro", error.message);

    setEditSale(null);
    await loadSalesFromSupabase();
  };

  /** ===== Marcar pago (Supabase) ===== */
  const openMarkPaidModal = (s) => {
    setMarkPaidSale(s);

    const face = (s.faceCents || 0) / 100;
    const fee = face * s.salePct;
    const payout = Math.round((face - fee) * 100);

    setPaidAmountCents(payout);
    setPaidMethod("pix");
    setPaidNotes("");
  };

  const confirmPaid = async () => {
    if (!markPaidSale) return;

    const paidAt = new Date().toISOString();
    const upd = {
      paid: true,
      paid_at: paidAt,
      paid_amount_cents: paidAmountCents,
      paid_method: paidMethod,
      paid_notes: paidNotes,
    };

    const { error } = await supabase.from(SALES_TABLE).update(upd).eq("id", markPaidSale.id);
    if (error) return Alert.alert("Erro", error.message);

    setMarkPaidSale(null);
    await loadSalesFromSupabase();
  };

  const undoPaid = async (id) => {
    const upd = {
      paid: false,
      paid_at: null,
      paid_amount_cents: null,
      paid_method: null,
      paid_notes: null,
    };
    const { error } = await supabase.from(SALES_TABLE).update(upd).eq("id", id);
    if (error) return Alert.alert("Erro", error.message);

    await loadSalesFromSupabase();
  };

  /** ===== Excluir venda (Supabase) ===== */
  const handleDeleteSale = async (id) => {
    const { error } = await supabase.from(SALES_TABLE).delete().eq("id", id);
    if (error) return Alert.alert("Erro", error.message);

    await loadSalesFromSupabase();
  };

  /** ===== Excluir cliente (Supabase + cache) ===== */
  const openConfirmDeleteClient = (client) => setConfirmDeleteClient(client);
  const cancelDeleteClient = () => setConfirmDeleteClient(null);

  const doDeleteClient = async () => {
    const client = confirmDeleteClient;
    if (!client) return;

    const clientIdToDelete = client.id;

    // remove local
    const newClients = clients.filter((c) => c.id !== clientIdToDelete);
    if (clientId === clientIdToDelete) setClientId("none");
    await persistClientsCache(recalcClientAggregates(newClients, sales));

    // remove supabase (não apaga vendas)
    try {
      await supabase.from(CLIENTS_TABLE).delete().eq("id", clientIdToDelete);
    } catch {}

    setConfirmDeleteClient(null);
    await loadClientsFromSupabase();
  };

  /** ===== Editar cliente (Supabase + cache) ===== */
  const openEditClient = (c) => {
    setEditClient(c);
    setEditCliName(c.name || "");
    setEditCliPhone(c.phone || "");
    setEditCliCpf(c.cpf || "");
    setEditCliPixType(c.pixType || "cpf");
    setEditCliPixKey(c.pixKey || "");
    setEditCliProviderId(c.defaultProviderId || PROVIDERS[0].id);
  };
  const cancelEditClient = () => setEditClient(null);

  const saveEditClient = async () => {
    if (!editClient) return;

    const id = editClient.id;
    const name = (editCliName || "").trim();
    if (!name) return Alert.alert("Atenção", "Informe o nome do cliente.");

    const updatedClient = {
      ...editClient,
      name,
      phone: (editCliPhone || "").trim(),
      cpf: (editCliCpf || "").trim(),
      pixType: editCliPixType,
      pixKey: (editCliPixKey || "").trim(),
      defaultProviderId: editCliProviderId,
      pendingSync: false,
    };

    const updatedBase = clients.map((c) => (c.id === id ? updatedClient : c));
    await persistClientsCache(recalcClientAggregates(updatedBase, sales));

    // tenta subir
    try {
      await upsertClientSupabase(updatedClient);
    } catch {
      const flagged = updatedBase.map((c) => (c.id === id ? { ...c, pendingSync: true } : c));
      await persistClientsCache(recalcClientAggregates(flagged, sales));
      Alert.alert("Atenção", "Alteração salva localmente (offline). Ao conectar, sincroniza.");
    }

    if (clientId === id) setProviderId(editCliProviderId);
    setEditClient(null);
    await loadClientsFromSupabase();
  };

  /** ===== Vendas Tab ===== */
  function VendasTab() {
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
            <Text style={{ color: "#6f8299", fontSize: 12, marginTop: 8 }}>
              (Face: {currencyBR(totalsVendas.totalFace)} · Cobrado: {currencyBR(totalsVendas.totalFee)})
            </Text>

            <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
              <SecondaryButton title="Atualizar" onPress={loadSalesFromSupabase} />
              <SecondaryButton title={`Exportar CSV (${String(year)}-${pad2(month)})`} onPress={handleExportCSV} />
            </View>

            <Text style={{ color: "#fff", fontSize: 16, fontWeight: "700", marginTop: 16 }}>
              Vendas do mês selecionado
            </Text>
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
                backgroundColor: "#121a2a",
                padding: 12,
                borderRadius: 12,
                borderColor: "#1f2a44",
                borderWidth: 1,
              }}
            >
              <Text style={{ color: "#dbe7ff", fontWeight: "700" }}>
                {(s.clientName ? s.clientName + " • " : "") + providerName(s.providerId)} —{" "}
                {d.toLocaleDateString("pt-BR")} {time}
              </Text>

              {role === "admin" && (
                <Text style={{ color: "#6f8299", fontSize: 12, marginTop: 2 }}>CreatedBy: {s.createdBy || "—"}</Text>
              )}

              {va > 0 || vr > 0 ? (
                <Text style={{ color: "#9fb3c8" }}>
                  VA: {currencyBR(va)} · VR: {currencyBR(vr)} · Face: {currencyBR(face)}
                </Text>
              ) : (
                <Text style={{ color: "#9fb3c8" }}>Face: {currencyBR(face)}</Text>
              )}

              <Text style={{ color: "#9fb3c8" }}>
                Venda: {(s.salePct * 100).toFixed(2)}% · Retenção: {(s.retentionPct * 100).toFixed(2)}%
              </Text>

              <Text style={{ color: "#dbe7ff", marginTop: 4 }}>Pagar ao cliente: {currencyBR(payout)}</Text>

              {s.paid && (
                <Text style={{ color: "#9fb3c8", marginTop: 2 }}>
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
                      onPress={() => openMarkPaidModal(s)}
                      style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: "#16a34a", borderRadius: 8 }}
                    >
                      <Text style={{ color: "#fff", fontWeight: "700" }}>Marcar pago</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity
                      onPress={() => undoPaid(s.id)}
                      style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: "#f59e0b", borderRadius: 8 }}
                    >
                      <Text style={{ color: "#0b1220", fontWeight: "800" }}>Desfazer</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity
                    onPress={() => shareNota(s)}
                    style={{
                      paddingVertical: 6,
                      paddingHorizontal: 10,
                      backgroundColor: "#0f172a",
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: "#1f2a44",
                    }}
                  >
                    <Text style={{ color: "#dbe7ff", fontWeight: "700" }}>Gerar nota</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => openEdit(s)}
                    style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: "#2563eb", borderRadius: 8 }}
                  >
                    <Text style={{ color: "#fff", fontWeight: "700" }}>Editar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => handleDeleteSale(s.id)}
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
          <Text style={{ color: "#9fb3c8", textAlign: "center", marginTop: 24 }}>
            Nenhuma venda para o mês/ano selecionados.
          </Text>
        }
        contentContainerStyle={{ paddingBottom: 40 }}
      />
    );
  }

  /** ===== Se ainda não checou auth ===== */
  if (!authChecked) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: "#0B1220", justifyContent: "center", alignItems: "center" }}>
        <Text style={{ color: "#9fb3c8" }}>Carregando...</Text>
      </SafeAreaView>
    );
  }

  /** ===== Se não logado: Auth ===== */
  if (!user) {
    return <AuthScreen onLogged={() => {}} />;
  }

  /** ===== UI principal (logado) ===== */
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#0B1220" }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {/* Top bar + Logout */}
        <View
          style={{
            paddingHorizontal: 12,
            paddingVertical: 10,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottomWidth: 1,
            borderBottomColor: "#1f2a44",
            backgroundColor: "#0b1220",
          }}
        >
          <View>
            <Text style={{ color: "#dbe7ff", fontWeight: "800" }}>VR Vendas</Text>
            <Text style={{ color: "#6f8299", fontSize: 12 }}>
              {user.email || "—"} • {role === "admin" ? "ADMIN" : "USER"}
            </Text>
          </View>

          <View style={{ flexDirection: "row", gap: 10 }}>
            <TouchableOpacity
              onPress={() => {
                loadSalesFromSupabase();
                loadClientsFromSupabase();
              }}
              style={{
                paddingVertical: 6,
                paddingHorizontal: 10,
                backgroundColor: "#0f172a",
                borderRadius: 10,
                borderWidth: 1,
                borderColor: "#1f2a44",
              }}
            >
              <Text style={{ color: "#dbe7ff", fontWeight: "800" }}>Atualizar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleLogout}
              style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: "#dc2626", borderRadius: 10 }}
            >
              <Text style={{ color: "#fff", fontWeight: "800" }}>Sair</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Tabs (top - versão normal) */}
        <View
          style={{
            flexDirection: "row",
            padding: 8,
            gap: 8,
            backgroundColor: "#0b1220",
            borderBottomWidth: 1,
            borderBottomColor: "#1f2a44",
          }}
        >
          {[
            { key: "cadastro", label: "Vendas\n(Cadastrar)" },
            { key: "resumo", label: "Resumo" },
            { key: "vendas", label: "Vendas &\nExportar" },
            { key: "clientes", label: "Clientes" },
          ].map((t) => (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTab(t.key)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 10,
                alignItems: "center",
                backgroundColor: tab === t.key ? "#1e293b" : "#0f172a",
                borderWidth: 1,
                borderColor: "#1f2a44",
              }}
            >
              <Text style={{ color: "#dbe7ff", fontWeight: tab === t.key ? "800" : "600", textAlign: "center", fontSize: 12 }}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Conteúdo */}
        {tab === "cadastro" ? (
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
            <Text style={{ color: "#6f8299", fontSize: 12, marginTop: 4 }}>
              O sistema usará <Text style={{ fontWeight: "700" }}>VA+VR</Text> se algum deles for maior que zero; caso
              contrário, usará o Valor (Face).
            </Text>

            <LabeledInput
              label="% de venda"
              value={salePctStr}
              onChangeText={setSalePctStr}
              keyboardType={kb("numeric")}
              placeholder="ex.: 15"
              right="%"
            />

            <Text style={{ color: "#9fb3c8", marginTop: 12, marginBottom: 6 }}>Data e hora da venda</Text>
            <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
              <Select label="Dia" value={selDay} onChange={(v) => setSelDay(Number(v))} options={dayOptions} style={{ minWidth: 110 }} />
              <Select label="Mês" value={selMonth} onChange={(v) => setSelMonth(Number(v))} options={monthOptions} style={{ minWidth: 140 }} />
              <Select label="Ano" value={selYear} onChange={(v) => setSelYear(Number(v))} options={yearOptions} style={{ minWidth: 130 }} />
              <Select label="Hora" value={selHour} onChange={(v) => setSelHour(Number(v))} options={hourOptions} style={{ minWidth: 110 }} disabled={useNowTime} />
              <Select label="Min" value={selMinute} onChange={(v) => setSelMinute(Number(v))} options={minuteOptions} style={{ minWidth: 110 }} disabled={useNowTime} />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
              <Switch value={useNowTime} onValueChange={setUseNowTime} />
              <Text style={{ color: "#dbe7ff", marginLeft: 8, fontWeight: "600" }}>Usar hora atual automaticamente</Text>
            </View>

            <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
              <PrimaryButton title="Adicionar venda" onPress={handleAddSale} />
            </View>

            {/* HISTÓRICO RECENTE */}
            <View style={{ marginTop: 18 }}>
              <Text style={{ color: "#fff", fontSize: 16, fontWeight: "800", marginBottom: 8 }}>Histórico recente</Text>

              {sales.length === 0 ? (
                <Text style={{ color: "#9fb3c8" }}>Ainda não há vendas cadastradas.</Text>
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
                        backgroundColor: "#121a2a",
                        borderWidth: 1,
                        borderColor: "#1f2a44",
                        borderRadius: 12,
                        padding: 10,
                        marginBottom: 8,
                      }}
                    >
                      <Text style={{ color: "#dbe7ff", fontWeight: "800" }}>
                        {d.toLocaleDateString("pt-BR")}{" "}
                        {d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                      </Text>

                      {role === "admin" && (
                        <Text style={{ color: "#6f8299", fontSize: 12 }}>CreatedBy: {s.createdBy || "—"}</Text>
                      )}

                      <Text style={{ color: "#9fb3c8" }}>
                        {s.clientName ? `${s.clientName} • ` : ""}
                        {providerName(s.providerId)}
                      </Text>
                      <Text style={{ color: "#9fb3c8" }}>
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
                  backgroundColor: "#0f172a",
                  borderWidth: 1,
                  borderColor: "#1f2a44",
                }}
              >
                <Text style={{ color: "#dbe7ff", fontWeight: "800" }}>Ver todas em “Vendas & Exportar”</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        ) : tab === "resumo" ? (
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

            <Text style={{ color: "#6f8299", fontSize: 12, marginTop: 8 }}>
              (Face: {currencyBR(totalsResumo.totalFace)} · Cobrado: {currencyBR(totalsResumo.totalFee)})
            </Text>

            <BarsChart
              data={seriesYearProfitResumo}
              title={`Lucro por mês • ${currentYear}${
                providerFilterResumo !== "all" ? " — " + providerName(providerFilterResumo) : ""
              }`}
            />
          </ScrollView>
        ) : tab === "vendas" ? (
          <VendasTab />
        ) : (
          <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="always">
            <Text style={{ color: "#fff", fontSize: 22, fontWeight: "700", marginBottom: 8 }}>
              Clientes (Supabase + Async)
            </Text>

            <Text style={{ color: "#6f8299", fontSize: 12, marginBottom: 10 }}>
              Clientes sincronizam no Supabase por usuário (created_by) e ficam em cache no Async para abrir rápido/offline.
            </Text>

            <View style={{ flexDirection: "row", gap: 12 }}>
              <SecondaryButton title="Sincronizar agora" onPress={forceSyncClients} />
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
              <PrimaryButton title="Adicionar cliente" onPress={handleAddClient} />
            </View>

            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "700", marginTop: 20 }}>Lista de clientes</Text>

            {clients.map((c) => (
              <View
                key={c.id}
                style={{
                  marginTop: 10,
                  backgroundColor: "#121a2a",
                  padding: 12,
                  borderRadius: 12,
                  borderColor: "#1f2a44",
                  borderWidth: 1,
                }}
              >
                <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <Text style={{ color: "#dbe7ff", fontWeight: "700", flex: 1 }}>{c.name}</Text>
                  {c.pendingSync ? (
                    <View
                      style={{
                        paddingVertical: 4,
                        paddingHorizontal: 8,
                        borderRadius: 999,
                        backgroundColor: "#7c2d12",
                        borderWidth: 1,
                        borderColor: "#f59e0b",
                      }}
                    >
                      <Text style={{ color: "#fff", fontWeight: "800", fontSize: 12 }}>OFFLINE</Text>
                    </View>
                  ) : null}
                </View>

                <Text style={{ color: "#9fb3c8" }}>
                  {providerName(c.defaultProviderId)} • Tel: {c.phone || "—"} • CPF: {c.cpf || "—"}
                </Text>
                <Text style={{ color: "#9fb3c8" }}>
                  PIX ({c.pixType?.toUpperCase()}): {c.pixKey || "—"}
                </Text>

                <View style={{ flexDirection: "row", gap: 12, marginTop: 8, flexWrap: "wrap" }}>
                  <Card title="Total vendido" value={centsToMoneyStr(c.totalSoldCents)} />
                  <Card title="A pagar (total)" value={centsToMoneyStr(c.toPayCents)} />
                </View>

                <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
                  <SecondaryButton title="Editar" onPress={() => openEditClient(c)} />
                  <DangerButton title="Excluir" onPress={() => openConfirmDeleteClient(c)} />
                </View>
              </View>
            ))}
          </ScrollView>
        )}

        {/* Modal Editar Venda */}
        <Modal visible={!!editSale} transparent animationType="fade" onRequestClose={() => setEditSale(null)}>
          <Pressable
            onPress={() => setEditSale(null)}
            style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", padding: 20, justifyContent: "center" }}
          >
            <Pressable
              onPress={() => {}}
              style={{ backgroundColor: "#0b1220", borderWidth: 1, borderColor: "#28334d", borderRadius: 16, padding: 16 }}
            >
              <Text style={{ color: "#dbe7ff", fontWeight: "800", fontSize: 16, marginBottom: 8 }}>Editar venda</Text>

              {editSale && (
                <>
                  <MoneyInput
                    label="VA (R$)"
                    valueCents={editSale.vaCents || 0}
                    onChangeCents={(c) => setEditSale({ ...editSale, vaCents: c })}
                  />
                  <MoneyInput
                    label="VR (R$)"
                    valueCents={editSale.vrCents || 0}
                    onChangeCents={(c) => setEditSale({ ...editSale, vrCents: c })}
                  />
                  <MoneyInput
                    label="Valor (Face) — fallback"
                    valueCents={editSale.faceCents || 0}
                    onChangeCents={(c) => setEditSale({ ...editSale, faceCents: c })}
                  />

                  <View style={{ marginTop: 10 }}>
                    <Text style={{ color: "#9fb3c8", marginBottom: 6 }}>% de venda</Text>
                    <View
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        backgroundColor: "#121a2a",
                        borderWidth: 1,
                        borderColor: "#1f2a44",
                        borderRadius: 10,
                        paddingHorizontal: 10,
                      }}
                    >
                      <TextInput
                        value={String(Math.round(((editSale.salePct || 0) * 10000) / 100))}
                        onChangeText={(t) => setEditSale({ ...editSale, salePct: pctStrToFloat(t) })}
                        placeholder="ex.: 15"
                        placeholderTextColor="#5f6f86"
                        keyboardType={kb("numeric")}
                        blurOnSubmit={false}
                        onSubmitEditing={() => {}}
                        autoCorrect={false}
                        autoCapitalize="none"
                        onKeyPress={(e) => e.stopPropagation?.()}
                        enterKeyHint="done"
                        style={{ color: "#fff", flex: 1, paddingVertical: 10 }}
                      />
                      <Text style={{ color: "#9fb3c8" }}>%</Text>
                    </View>
                  </View>

                  <View style={{ marginTop: 12, flexDirection: "row", gap: 10 }}>
                    <PrimaryButton title="Salvar" onPress={saveEdit} />
                    <SecondaryButton title="Cancelar" onPress={() => setEditSale(null)} />
                  </View>
                </>
              )}
            </Pressable>
          </Pressable>
        </Modal>

        {/* Modal Marcar Pago */}
        <Modal visible={!!markPaidSale} transparent animationType="fade" onRequestClose={() => setMarkPaidSale(null)}>
          <Pressable
            onPress={() => setMarkPaidSale(null)}
            style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", padding: 20, justifyContent: "center" }}
          >
            <Pressable
              onPress={() => {}}
              style={{ backgroundColor: "#0b1220", borderWidth: 1, borderColor: "#28334d", borderRadius: 16, padding: 16 }}
            >
              <Text style={{ color: "#dbe7ff", fontWeight: "800", fontSize: 16, marginBottom: 8 }}>
                Marcar pagamento ao cliente
              </Text>

              <MoneyInput label="Valor pago" valueCents={paidAmountCents || 0} onChangeCents={setPaidAmountCents} />

              <Select
                label="Método"
                value={paidMethod}
                onChange={(v) => setPaidMethod(String(v))}
                options={[
                  { label: "PIX", value: "pix" },
                  { label: "Dinheiro", value: "dinheiro" },
                  { label: "TED/DOC", value: "ted" },
                ]}
              />

              <View style={{ marginTop: 10 }}>
                <Text style={{ color: "#9fb3c8", marginBottom: 6 }}>Observações</Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#121a2a",
                    borderWidth: 1,
                    borderColor: "#1f2a44",
                    borderRadius: 10,
                    paddingHorizontal: 10,
                  }}
                >
                  <TextInput
                    value={paidNotes}
                    onChangeText={setPaidNotes}
                    placeholder="ex.: comprovante enviado"
                    placeholderTextColor="#5f6f86"
                    keyboardType={kb()}
                    blurOnSubmit={false}
                    onSubmitEditing={() => {}}
                    autoCorrect={false}
                    autoCapitalize="none"
                    onKeyPress={(e) => e.stopPropagation?.()}
                    enterKeyHint="done"
                    style={{ color: "#fff", flex: 1, paddingVertical: 10 }}
                  />
                </View>
              </View>

              <View style={{ marginTop: 12, flexDirection: "row", gap: 10 }}>
                <PrimaryButton title="Confirmar" onPress={confirmPaid} />
                <SecondaryButton title="Cancelar" onPress={() => setMarkPaidSale(null)} />
              </View>
            </Pressable>
          </Pressable>
        </Modal>

        {/* Modal Confirmar Exclusão de Cliente */}
        <Modal visible={!!confirmDeleteClient} transparent animationType="fade" onRequestClose={cancelDeleteClient}>
          <Pressable
            onPress={cancelDeleteClient}
            style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", padding: 20, justifyContent: "center" }}
          >
            <Pressable
              onPress={() => {}}
              style={{ backgroundColor: "#0b1220", borderWidth: 1, borderColor: "#28334d", borderRadius: 16, padding: 16 }}
            >
              <Text style={{ color: "#dbe7ff", fontWeight: "800", fontSize: 16 }}>Excluir cliente</Text>
              <Text style={{ color: "#9fb3c8", marginTop: 8 }}>
                Tem certeza que deseja excluir{" "}
                <Text style={{ color: "#dbe7ff", fontWeight: "700" }}>{confirmDeleteClient?.name}</Text>? As vendas no
                Supabase não serão apagadas.
              </Text>

              <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
                <SecondaryButton title="Cancelar" onPress={cancelDeleteClient} />
                <DangerButton title="Excluir" onPress={doDeleteClient} />
              </View>
            </Pressable>
          </Pressable>
        </Modal>

        {/* Modal Editar Cliente */}
        <Modal visible={!!editClient} transparent animationType="fade" onRequestClose={cancelEditClient}>
          <Pressable
            onPress={cancelEditClient}
            style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", padding: 20, justifyContent: "center" }}
          >
            <Pressable
              onPress={() => {}}
              style={{
                backgroundColor: "#0b1220",
                borderWidth: 1,
                borderColor: "#28334d",
                borderRadius: 16,
                padding: 16,
                maxHeight: "85%",
              }}
            >
              <ScrollView>
                <Text style={{ color: "#dbe7ff", fontWeight: "800", fontSize: 16, marginBottom: 8 }}>Editar cliente</Text>

                <LabeledInput
                  label="Nome completo"
                  value={editCliName}
                  onChangeText={setEditCliName}
                  placeholder="ex.: Maria Silva"
                  keyboardType={kb()}
                  autoCapitalize="words"
                />

                <PhoneInput label="Telefone" value={editCliPhone} onChange={setEditCliPhone} />
                <CpfInput label="CPF" value={editCliCpf} onChange={setEditCliCpf} />

                <Select
                  label="Tipo de chave PIX"
                  value={editCliPixType}
                  onChange={(v) => setEditCliPixType(String(v))}
                  options={[
                    { label: "CPF", value: "cpf" },
                    { label: "CNPJ", value: "cnpj" },
                    { label: "Telefone", value: "phone" },
                    { label: "E-mail", value: "email" },
                    { label: "Chave aleatória", value: "random" },
                  ]}
                />

                <PixKeyInput
                  label="Chave PIX"
                  pixType={editCliPixType}
                  value={editCliPixKey}
                  onChange={setEditCliPixKey}
                />

                <Select
                  label="Provedor padrão"
                  value={editCliProviderId}
                  onChange={(v) => setEditCliProviderId(String(v))}
                  options={PROVIDERS.map((p) => ({ label: p.name, value: p.id }))}
                />

                <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
                  <PrimaryButton title="Salvar" onPress={saveEditClient} />
                  <SecondaryButton title="Cancelar" onPress={cancelEditClient} />
                </View>
              </ScrollView>
            </Pressable>
          </Pressable>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
