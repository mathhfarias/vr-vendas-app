// App.js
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

// Tabelas
const SALES_TABLE = "sales";
const CLIENTS_TABLE = "clients";
const PROFILE_TABLE = "profile";

/** =========================
 *  UI THEME
 *  ========================= */
const UI = {
  bg: "#0B1220",
  bg2: "#0f172a",
  panel: "#121a2a",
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

const MONTHS = ["JAN", "FEV", "MAR", "ABR", "MAI", "JUN", "JUL", "AGO", "SET", "OUT", "NOV", "DEZ"];

/** =========================
 *  PROVIDERS (all 0.036005)
 *  ========================= */
const PROVIDERS = [
  { id: "alelo", name: "Alelo", retentionPct: 0.036005 },
  { id: "ticket", name: "Ticket", retentionPct: 0.036005 },
  { id: "vrb", name: "VR Benefícios", retentionPct: 0.036005 },
  { id: "pluxee", name: "Pluxee", retentionPct: 0.036005 },
  { id: "up", name: "Up Brasil", retentionPct: 0.036005 },
  { id: "caju", name: "Caju", retentionPct: 0.036005 },
  { id: "flash", name: "Flash", retentionPct: 0.036005 },
  { id: "swile", name: "Swile", retentionPct: 0.036005 },
];

const providerName = (id) => PROVIDERS.find((p) => p.id === id)?.name ?? id;
const providerRetention = (id) => PROVIDERS.find((p) => p.id === id)?.retentionPct ?? 0.036005;

const STORAGE_CLIENTS_CACHE_PREFIX = "@vr_clients_cache_v1_user_";
const STORAGE_SALES_CACHE_PREFIX = "@vr_sales_cache_v1_user_";

/** =========================
 *  UTILS
 *  ========================= */
const pad2 = (n) => String(n).padStart(2, "0");
const normalizeEmail = (s) => String(s || "").trim().toLowerCase();
const daysInMonth = (y, m1to12) => new Date(y, m1to12, 0).getDate();
const currencyBR = (v) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(isNaN(v) ? 0 : v);

const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0);
const dateKey = (d) => {
  const x = startOfDay(new Date(d));
  return `${x.getFullYear()}-${pad2(x.getMonth() + 1)}-${pad2(x.getDate())}`;
};
const addDaysLocal = (date, days) => {
  const base = startOfDay(new Date(date));
  const out = new Date(base);
  out.setDate(out.getDate() + days);
  return out;
};
const isWeekend = (d) => {
  const day = new Date(d).getDay();
  return day === 0 || day === 6;
};
const daysLeft = (targetDate) => {
  const today = startOfDay(new Date());
  const target = startOfDay(new Date(targetDate));
  const diffMs = target.getTime() - today.getTime();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
};

/** =========================
 *  HOLIDAYS SP (capital + state + national + movables)
 *  ========================= */
function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day, 0, 0, 0);
}
function buildHolidaySetSP(year) {
  const set = new Set();

  // National fixed (incl. 20/11)
  [
    `${year}-01-01`,
    `${year}-04-21`,
    `${year}-05-01`,
    `${year}-09-07`,
    `${year}-10-12`,
    `${year}-11-02`,
    `${year}-11-15`,
    `${year}-11-20`,
    `${year}-12-25`,
  ].forEach((k) => set.add(k));

  // SP city: 25/01
  set.add(`${year}-01-25`);
  // SP state: 09/07
  set.add(`${year}-07-09`);

  // Movables used as non-business in SP ops
  const easter = easterSunday(year);
  set.add(dateKey(addDaysLocal(easter, -48))); // carnival mon
  set.add(dateKey(addDaysLocal(easter, -47))); // carnival tue
  set.add(dateKey(addDaysLocal(easter, -2))); // good friday
  set.add(dateKey(addDaysLocal(easter, 60))); // corpus christi

  return set;
}
function nextBusinessDay(date, holidaySet) {
  let d = startOfDay(new Date(date));
  while (isWeekend(d) || holidaySet.has(dateKey(d))) {
    d.setDate(d.getDate() + 1);
  }
  return d;
}
function dueDateDPlus15Business(dateISO, holidaySet) {
  const raw = addDaysLocal(new Date(dateISO), 15);
  return nextBusinessDay(raw, holidaySet);
}

/** =========================
 *  ID
 *  ========================= */
const genId = () => {
  try {
    if (typeof crypto !== "undefined" && crypto?.randomUUID) return crypto.randomUUID();
  } catch {}
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
};

/** =========================
 *  MONEY MASK
 *  ========================= */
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
      <Text style={{ color: UI.textMuted, marginBottom: 6, textAlign: "left" }}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: UI.panel,
          borderWidth: 1,
          borderColor: UI.border,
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
          onKeyPress={(e) => e.stopPropagation?.()}
          style={{ color: "#fff", flex: 1, paddingVertical: 10, textAlign: "left" }}
        />
      </View>
    </View>
  );
}

/** =========================
 *  CPF / PHONE / PIX masks
 *  ========================= */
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
      <Text style={{ color: UI.textMuted, marginBottom: 6, textAlign: "left" }}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: UI.panel,
          borderWidth: 1,
          borderColor: UI.border,
          borderRadius: 10,
          paddingHorizontal: 10,
        }}
      >
        <TextInput
          value={value ?? ""}
          onChangeText={(t) => onChange(maskCPF(t))}
          placeholder="000.000.000-00"
          placeholderTextColor="#5f6f86"
          keyboardType={Platform.OS === "web" ? "default" : "numeric"}
          onKeyPress={(e) => e.stopPropagation?.()}
          style={{ color: "#fff", flex: 1, paddingVertical: 10, textAlign: "left" }}
        />
      </View>
    </View>
  );
}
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
      <Text style={{ color: UI.textMuted, marginBottom: 6, textAlign: "left" }}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: UI.panel,
          borderWidth: 1,
          borderColor: UI.border,
          borderRadius: 10,
          paddingHorizontal: 10,
        }}
      >
        <TextInput
          value={value ?? ""}
          onChangeText={(t) => onChange(maskPhoneBR(t))}
          placeholder="+55 (11) 91234-5678"
          placeholderTextColor="#5f6f86"
          keyboardType={Platform.OS === "web" ? "default" : "phone-pad"}
          onKeyPress={(e) => e.stopPropagation?.()}
          style={{ color: "#fff", flex: 1, paddingVertical: 10, textAlign: "left" }}
        />
      </View>
    </View>
  );
}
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
      <Text style={{ color: UI.textMuted, marginBottom: 6, textAlign: "left" }}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: UI.panel,
          borderWidth: 1,
          borderColor: UI.border,
          borderRadius: 10,
          paddingHorizontal: 10,
        }}
      >
        <TextInput
          value={value ?? ""}
          onChangeText={(t) => onChange(maskPixKeyByType(pixType, t))}
          placeholder={pixPlaceholder(pixType)}
          placeholderTextColor="#5f6f86"
          keyboardType={pixKeyboard(pixType)}
          onKeyPress={(e) => e.stopPropagation?.()}
          style={{ color: "#fff", flex: 1, paddingVertical: 10, textAlign: "left" }}
        />
      </View>
    </View>
  );
}

/** =========================
 *  % util
 *  ========================= */
const pctStrToFloat = (s) => {
  const n = parseFloat(String(s).replace(",", ".").trim());
  return isNaN(n) ? 0 : n / 100;
};

/** =========================
 *  BASE BUTTONS (full-width)
 *  ========================= */
function PrimaryButton({ title, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{ flex: 1, backgroundColor: UI.primary, padding: 12, borderRadius: 10, alignItems: "center" }}
    >
      <Text style={{ color: "#fff", fontWeight: "800", textAlign: "center" }}>{title}</Text>
    </TouchableOpacity>
  );
}
function SecondaryButton({ title, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        flex: 1,
        backgroundColor: UI.bg2,
        padding: 12,
        borderRadius: 10,
        alignItems: "center",
        borderWidth: 1,
        borderColor: UI.border,
      }}
    >
      <Text style={{ color: UI.text, fontWeight: "800", textAlign: "center" }}>{title}</Text>
    </TouchableOpacity>
  );
}
function DangerButton({ title, onPress }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{ flex: 1, backgroundColor: UI.danger, padding: 12, borderRadius: 10, alignItems: "center" }}
    >
      <Text style={{ color: "#fff", fontWeight: "900", textAlign: "center" }}>{title}</Text>
    </TouchableOpacity>
  );
}

/** =========================
 *  MODAL HELPERS (compact)
 *  ========================= */
function ModalCard({ children, style }) {
  return (
    <View
      style={[
        {
          width: "92%",
          maxWidth: 520,
          alignSelf: "center",
          backgroundColor: UI.panelAlt,
          borderWidth: 1,
          borderColor: UI.borderSoft,
          borderRadius: 16,
          padding: 14,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
function CompactBtn({ title, onPress, variant = "secondary" }) {
  const bg = variant === "danger" ? UI.danger : variant === "primary" ? UI.primary : UI.bg2;
  const border = variant === "secondary" ? UI.border : "transparent";
  const txt = variant === "secondary" ? UI.text : "#fff";

  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        paddingVertical: 10,
        paddingHorizontal: 14,
        backgroundColor: bg,
        borderRadius: 10,
        borderWidth: variant === "secondary" ? 1 : 0,
        borderColor: border,
        minWidth: 110,
        alignItems: "center",
      }}
    >
      <Text style={{ color: txt, fontWeight: "900", textAlign: "center" }}>{title}</Text>
    </TouchableOpacity>
  );
}

/** =========================
 *  INPUT
 *  ========================= */
const kb = (kind) => {
  if (Platform.OS === "web") return "default";
  if (kind === "phone") return "phone-pad";
  if (kind === "numeric") return "numeric";
  if (kind === "email") return "email-address";
  return "default";
};
function LabeledInput({
  label,
  value,
  onChangeText,
  keyboardType,
  placeholder,
  rightNode,
  autoCapitalize = "none",
  secure,
}) {
  return (
    <View style={{ marginTop: 10 }}>
      <Text style={{ color: UI.textMuted, marginBottom: 6, textAlign: "left" }}>{label}</Text>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: UI.panel,
          borderWidth: 1,
          borderColor: UI.border,
          borderRadius: 10,
          paddingHorizontal: 10,
        }}
      >
        <TextInput
          value={value ?? ""}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#5f6f86"
          keyboardType={Platform.OS === "web" ? "default" : keyboardType ?? "default"}
          secureTextEntry={!!secure}
          onKeyPress={(e) => e.stopPropagation?.()}
          style={{ color: "#fff", flex: 1, paddingVertical: 10, textAlign: "left" }}
        />
        {rightNode ? <View style={{ paddingLeft: 8 }}>{rightNode}</View> : null}
      </View>
    </View>
  );
}

/** =========================
 *  TOAST
 *  ========================= */
function Toast({ visible, message, type = "info" }) {
  if (!visible || !message) return null;

  const palette =
    type === "success"
      ? { bg: "#052e1b", border: "#16a34a" }
      : type === "error"
      ? { bg: "#3b0a0a", border: "#dc2626" }
      : type === "warning"
      ? { bg: "#3b2600", border: "#f59e0b" }
      : { bg: "#0b2942", border: "#38bdf8" };

  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        top: 12,
        left: 12,
        right: 12,
        zIndex: 9999,
        backgroundColor: palette.bg,
        borderColor: palette.border,
        borderWidth: 1,
        borderRadius: 12,
        paddingVertical: 10,
        paddingHorizontal: 12,
      }}
    >
      <Text style={{ color: "#fff", fontWeight: "900", textAlign: "left" }}>{message}</Text>
    </View>
  );
}

/** =========================
 *  SELECT (Modal)
 *  ========================= */
function Select({ label, value, onChange, options, placeholder = "Selecione...", style, disabled }) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value)?.label ?? placeholder;
  const baseStyle = {
    backgroundColor: disabled ? "#0c1322" : UI.bg2,
    borderWidth: 1,
    borderColor: UI.border,
    borderRadius: 10,
    padding: 12,
    opacity: disabled ? 0.6 : 1,
  };
  return (
    <View style={[{ flex: 1 }, style]}>
      <Text style={{ color: UI.textMuted, paddingHorizontal: 8, paddingBottom: 6, textAlign: "left" }}>{label}</Text>
      <Pressable onPress={() => !disabled && setOpen(true)} style={baseStyle}>
        <Text style={{ color: "#fff", textAlign: "left" }}>{selected}</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          onPress={() => setOpen(false)}
          style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", padding: 20, justifyContent: "center" }}
        >
          <View
            style={{
              maxHeight: "70%",
              backgroundColor: UI.panelAlt,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: UI.borderSoft,
              paddingVertical: 8,
            }}
          >
            <Text style={{ color: UI.textMuted, fontWeight: "800", paddingHorizontal: 14, paddingVertical: 8, textAlign: "left" }}>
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
                    backgroundColor: pressed ? UI.panel : "transparent",
                  })}
                >
                  <Text style={{ color: UI.text, fontWeight: opt.value === value ? "800" : "400", textAlign: "left" }}>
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
 *  BARS CHART
 *  ========================= */
function BarsChart({ data, title }) {
  const max = Math.max(1, ...data);
  const [boxW, setBoxW] = useState(0);

  const chartHeight = 200;
  const padH = 16,
    padV = 12;

  const innerW = Math.max(0, boxW - padH * 2);
  const cellW = innerW > 0 ? innerW / data.length : 0;
  const barW = Math.max(16, Math.min(40, cellW * 0.55));

  return (
    <View style={{ marginTop: 16 }}>
      <Text style={{ color: UI.text, fontWeight: "800", marginBottom: 8, textAlign: "left" }}>{title}</Text>

      <View
        onLayout={(e) => setBoxW(e.nativeEvent.layout.width)}
        style={{
          width: "100%",
          borderWidth: 1,
          borderColor: UI.border,
          backgroundColor: UI.bg2,
          borderRadius: 12,
          paddingHorizontal: padH,
          paddingTop: padV,
          paddingBottom: padV,
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "flex-end", height: chartHeight }}>
          {data.map((v, i) => {
            const barH = Math.round((v / max) * (chartHeight - 18));
            return (
              <View key={i} style={{ width: cellW, alignItems: "center" }}>
                <View
                  style={{
                    width: barW,
                    height: barH,
                    backgroundColor: UI.primary,
                    borderTopLeftRadius: 6,
                    borderTopRightRadius: 6,
                  }}
                />
              </View>
            );
          })}
        </View>

        <View style={{ flexDirection: "row", marginTop: 8 }}>
          {MONTHS.map((m) => (
            <View key={m} style={{ width: cellW, alignItems: "center" }}>
              <Text style={{ color: UI.textMuted, fontSize: 12 }}>{m}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

/** =========================
 *  STATUS PILL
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
      <Text style={{ color: "#fff", fontWeight: "800", fontSize: 12, textAlign: "left" }}>{label}</Text>
    </View>
  );
}

/** =========================
 *  CLIENT AGGREGATES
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
    const feeCents = Math.round(faceCents * (s.salePct || 0));
    const payoutCents = Math.max(0, faceCents - feeCents);

    c.totalSoldCents += faceCents;

    if (s.paid) c.transferredCents += s.paidAmountCents || 0;
    else c.toPayCents += payoutCents;

    byId.set(c.id, c);
  });

  return Array.from(byId.values());
}

/** =========================
 *  AUTH SCREEN
 *  ========================= */
function AuthScreen({ onLogged }) {
  const [mode, setMode] = useState("login"); // login | signup
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [loading, setLoading] = useState(false);

  const [showPass, setShowPass] = useState(false);
  const [showPass2, setShowPass2] = useState(false);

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
    if (data?.session) onLogged?.();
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

    try {
      const uid = data?.user?.id;
      if (uid) await supabase.from(PROFILE_TABLE).insert([{ id: uid, role: "user" }]);
    } catch {}

    Alert.alert("Ok", "Conta criada! Se o Supabase exigir confirmação por e-mail, confirme e depois faça login.");
    setMode("login");
    setPass("");
    setPass2("");
    setShowPass(false);
    setShowPass2(false);
  };

  const doResetPassword = async () => {
    const e = normalizeEmail(email);
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      return Alert.alert("Configuração faltando", "Defina EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY.");
    }
    if (!e) return Alert.alert("Atenção", "Digite seu e-mail para recuperar a senha.");

    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(e);
    setLoading(false);

    if (error) return Alert.alert("Erro", error.message);
    Alert.alert("Enviado", "Se o e-mail existir, você receberá as instruções de recuperação.");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: UI.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 18 }}>
          <View style={{ backgroundColor: UI.bg2, borderWidth: 1, borderColor: UI.border, borderRadius: 18, padding: 16 }}>
            <Text style={{ color: "#fff", fontSize: 22, fontWeight: "900", textAlign: "left" }}>VR Vendas</Text>
            <Text style={{ color: UI.textMuted, marginTop: 4, textAlign: "left" }}>
              {mode === "login" ? "Entre com e-mail e senha" : "Crie sua conta"}
            </Text>

            <LabeledInput
              label="E-mail"
              value={email}
              onChangeText={setEmail}
              placeholder="seuemail@dominio.com"
              keyboardType={kb("email")}
            />

            <LabeledInput
              label="Senha"
              value={pass}
              onChangeText={setPass}
              placeholder="••••••••"
              secure={!showPass}
              rightNode={
                <TouchableOpacity onPress={() => setShowPass((v) => !v)} style={{ paddingVertical: 6, paddingHorizontal: 8 }}>
                  <Text style={{ color: UI.info, fontWeight: "900" }}>{showPass ? "Ocultar" : "Mostrar"}</Text>
                </TouchableOpacity>
              }
            />

            {mode === "signup" && (
              <LabeledInput
                label="Confirmar senha"
                value={pass2}
                onChangeText={setPass2}
                placeholder="••••••••"
                secure={!showPass2}
                rightNode={
                  <TouchableOpacity onPress={() => setShowPass2((v) => !v)} style={{ paddingVertical: 6, paddingHorizontal: 8 }}>
                    <Text style={{ color: UI.info, fontWeight: "900" }}>{showPass2 ? "Ocultar" : "Mostrar"}</Text>
                  </TouchableOpacity>
                }
              />
            )}

            <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
              {mode === "login" ? (
                <PrimaryButton title={loading ? "Entrando..." : "Entrar"} onPress={doLogin} />
              ) : (
                <PrimaryButton title={loading ? "Criando..." : "Criar conta"} onPress={doSignup} />
              )}
            </View>

            {mode === "login" && (
              <TouchableOpacity onPress={doResetPassword} style={{ marginTop: 10, alignSelf: "flex-start" }}>
                <Text style={{ color: UI.info, fontWeight: "900" }}>Esqueci minha senha</Text>
              </TouchableOpacity>
            )}

            <View style={{ flexDirection: "row", gap: 10, marginTop: 10 }}>
              <SecondaryButton
                title={mode === "login" ? "Criar conta" : "Já tenho conta"}
                onPress={() => {
                  setMode((m) => (m === "login" ? "signup" : "login"));
                  setPass("");
                  setPass2("");
                  setShowPass(false);
                  setShowPass2(false);
                }}
              />
            </View>

            <Text style={{ color: UI.textDim, fontSize: 12, marginTop: 12, textAlign: "left" }}>
              Dica: se ficar “sem dados”, verifique as env vars do Supabase no deploy.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** =========================
 *  APP
 *  ========================= */
export default function App() {
  const nowRef = useRef(new Date());
  const now = nowRef.current;

  /** auth */
  const [authChecked, setAuthChecked] = useState(false);
  const [session, setSession] = useState(null);
  const user = session?.user || null;

  /** role */
  const [role, setRole] = useState("user"); // user | admin

  /** tabs */
  const [tab, setTab] = useState("cadastro");
  const [menuOpen, setMenuOpen] = useState(false);

  /** data */
  const [sales, setSales] = useState([]);
  const [clients, setClients] = useState([]);

  /** toast */
  const [toast, setToast] = useState({ visible: false, message: "", type: "info" });
  const showToast = (message, type = "info", ms = 2200) => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast((t) => ({ ...t, visible: false })), ms);
  };

  /** sync state */
  const [syncState, setSyncState] = useState("online"); // online | offline
  const runWithSyncStatus = async (fn) => {
    try {
      const out = await fn();
      setSyncState("online");
      return out;
    } catch (e) {
      setSyncState("offline");
      throw e;
    }
  };

  /** sale form */
  const [clientId, setClientId] = useState("none");
  const [providerId, setProviderId] = useState(PROVIDERS[0].id);
  const [faceCents, setFaceCents] = useState(10000);
  const [vaCents, setVaCents] = useState(0);
  const [vrCents, setVrCents] = useState(0);
  const [salePctStr, setSalePctStr] = useState("15");

  /** sale datetime */
  const [selYear, setSelYear] = useState(now.getFullYear());
  const [selMonth, setSelMonth] = useState(now.getMonth() + 1);
  const [selDay, setSelDay] = useState(now.getDate());
  const [selHour, setSelHour] = useState(now.getHours());
  const [selMinute, setSelMinute] = useState(Math.floor(now.getMinutes() / 5) * 5);
  const [useNowTime, setUseNowTime] = useState(true);

  /** vendas filtros */
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [soldBaseVendas, setSoldBaseVendas] = useState("face");
  const [providerFilterVendas, setProviderFilterVendas] = useState("all");
  const [statusFilterVendas, setStatusFilterVendas] = useState("all");

  /** resumo */
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const [providerFilterResumo, setProviderFilterResumo] = useState("all");
  const [soldBaseResumo, setSoldBaseResumo] = useState("face");

  /** calendário recebíveis */
  const [calMonth, setCalMonth] = useState(now.getMonth() + 1);
  const [calYear, setCalYear] = useState(now.getFullYear());
  const holidaySetSP = useMemo(() => buildHolidaySetSP(calYear), [calYear]);

  /** edit/payment/delete */
  const [editSale, setEditSale] = useState(null);
  const [markPaidSale, setMarkPaidSale] = useState(null);
  const [paidAmountCents, setPaidAmountCents] = useState(0);
  const [paidMethod, setPaidMethod] = useState("pix");
  const [paidNotes, setPaidNotes] = useState("");

  const [confirmDeleteSale, setConfirmDeleteSale] = useState(null);
  const [confirmDeleteClient, setConfirmDeleteClient] = useState(null);

  /** edit client */
  const [editClient, setEditClient] = useState(null);
  const [editCliName, setEditCliName] = useState("");
  const [editCliPhone, setEditCliPhone] = useState("");
  const [editCliCpf, setEditCliCpf] = useState("");
  const [editCliPixType, setEditCliPixType] = useState("cpf");
  const [editCliPixKey, setEditCliPixKey] = useState("");
  const [editCliProviderId, setEditCliProviderId] = useState(PROVIDERS[0].id);

  /** add client form */
  const [cliName, setCliName] = useState("");
  const [cliPhone, setCliPhone] = useState("");
  const [cliCpf, setCliCpf] = useState("");
  const [cliPixType, setCliPixType] = useState("cpf");
  const [cliPixKey, setCliPixKey] = useState("");
  const [cliProviderId, setCliProviderId] = useState(PROVIDERS[0].id);

  /** clients search/sort */
  const [clientSearch, setClientSearch] = useState("");
  const [clientSort, setClientSort] = useState("name_asc");

  /** =========================
   *  AUTH SESSION
   *  ========================= */
  useEffect(() => {
    let sub;
    (async () => {
      try {
        const { data } = await supabase.auth.getSession();
        setSession(data?.session ?? null);

        const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => setSession(newSession));
        sub = listener?.subscription;
      } finally {
        setAuthChecked(true);
      }
    })();
    return () => sub?.unsubscribe?.();
  }, []);

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch {}
    setSession(null);
    setRole("user");
    setSales([]);
    setClients([]);
    setClientId("none");
    setProviderId(PROVIDERS[0].id);
  };

  /** =========================
   *  ROLE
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
      setSyncState("online");
    } catch {
      setRole("user");
      setSyncState("offline");
    }
  };

  /** =========================
   *  SALES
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

  const loadSalesFromSupabase = async ({ silent = false } = {}) => {
    if (!user?.id) return;
    try {
      const { data, error } = await runWithSyncStatus(() =>
        supabase.from(SALES_TABLE).select("*").order("date_at", { ascending: false })
      );
      if (error) {
        if (!silent) Alert.alert("Erro", "Não consegui carregar as vendas do Supabase.");
        return;
      }
      const mapped = (data || []).map(mapRowToSale);
      setSales(mapped);
      setClients((prev) => recalcClientAggregates(prev, mapped));
      try {
        if (salesCacheKey) await AsyncStorage.setItem(salesCacheKey, JSON.stringify(mapped));
      } catch {}
    } catch {
      if (!silent) showToast("Sem conexão com Supabase (usando cache/local).", "warning", 2600);
    }
  };

  /** =========================
   *  CLIENTS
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
    totalSoldCents: 0,
    toPayCents: 0,
    transferredCents: 0,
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
      setClients(recalcClientAggregates(loaded, sales));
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
    const { error } = await runWithSyncStatus(() =>
      supabase.from(CLIENTS_TABLE).upsert([row], { onConflict: "id" })
    );
    if (error) throw error;
  };

  const loadClientsFromSupabase = async () => {
    if (!user?.id) return;
    try {
      const { data, error } = await runWithSyncStatus(() =>
        supabase.from(CLIENTS_TABLE).select("*").order("created_at", { ascending: false })
      );
      if (error) return;

      const remote = (data || []).map(mapRowToClient);

      let local = [];
      try {
        const raw = clientsCacheKey ? await AsyncStorage.getItem(clientsCacheKey) : null;
        local = raw ? JSON.parse(raw) : [];
      } catch {}

      const remoteMap = new Map(remote.map((c) => [c.id, c]));
      const localMap = new Map((local || []).map((c) => [c.id, c]));

      for (const [id, lc] of localMap.entries()) {
        if (!remoteMap.has(id)) {
          try {
            await upsertClientSupabase(lc);
            remoteMap.set(id, { ...lc, pendingSync: false });
          } catch {
            remoteMap.set(id, { ...lc, pendingSync: true });
          }
        } else if (lc?.pendingSync) {
          try {
            await upsertClientSupabase(lc);
            remoteMap.set(id, { ...remoteMap.get(id), pendingSync: false });
          } catch {
            remoteMap.set(id, { ...remoteMap.get(id), pendingSync: true });
          }
        }
      }

      const merged = Array.from(remoteMap.values());
      await persistClientsCache(recalcClientAggregates(merged, sales));
    } catch {}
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

    try {
      await loadClientsFromSupabase();
      showToast("Sincronização de clientes concluída.", "success");
    } catch {
      showToast("Não foi possível sincronizar agora.", "warning", 3000);
    }
  };

  /** =========================
   *  Auto-refresh
   *  ========================= */
  useEffect(() => {
    if (!user?.id) return;

    let mounted = true;

    const restoreSalesCache = async () => {
      try {
        if (!salesCacheKey) return;
        const raw = await AsyncStorage.getItem(salesCacheKey);
        if (raw && mounted) setSales(JSON.parse(raw));
      } catch {}
    };

    restoreSalesCache();
    restoreClientsCache();
    loadSalesFromSupabase({ silent: true });
    loadClientsFromSupabase();

    const appStateSub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        loadSalesFromSupabase({ silent: true });
        loadClientsFromSupabase();
      }
    });

    const interval = setInterval(() => {
      loadSalesFromSupabase({ silent: true });
      loadClientsFromSupabase();
    }, 20000);

    return () => {
      mounted = false;
      appStateSub?.remove?.();
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  /** on login */
  useEffect(() => {
    if (!user?.id) return;
    (async () => {
      await fetchRole();
      await restoreClientsCache();
      await loadSalesFromSupabase({ silent: true });
      await loadClientsFromSupabase();
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  /** =========================
   *  selects helpers
   *  ========================= */
  const availableYears = useMemo(() => {
    const yearsSet = new Set();
    sales.forEach((s) => yearsSet.add(new Date(s.dateISO).getFullYear()));
    yearsSet.add(now.getFullYear());
    return Array.from(yearsSet).sort((a, b) => b - a);
  }, [sales, now]);

  const maxDays = useMemo(() => daysInMonth(selYear, selMonth), [selYear, selMonth]);
  useEffect(() => setSelDay((d) => Math.min(d, maxDays)), [maxDays]);

  const dayOptions = useMemo(() => Array.from({ length: maxDays }, (_, i) => ({ label: pad2(i + 1), value: i + 1 })), [maxDays]);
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
  const minuteOptions = useMemo(() => Array.from({ length: 12 }, (_, i) => i * 5).map((m) => ({ label: pad2(m), value: m })), []);

  /** clients select */
  const clientsOptions = useMemo(
    () => [
      { label: "Sem cliente", value: "none" },
      ...[...clients]
        .sort((a, b) => (a.name || "").localeCompare(b.name || "", "pt-BR", { sensitivity: "base" }))
        .map((c) => ({ label: c.name, value: c.id })),
    ],
    [clients]
  );

  const getClientById = (id) => clients.find((c) => c.id === id);

  useEffect(() => {
    if (clientId && clientId !== "none") {
      const c = getClientById(clientId);
      if (c?.defaultProviderId) setProviderId(c.defaultProviderId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientId]);

  /** =========================
   *  clients search/sort
   *  ========================= */
  const filteredClients = useMemo(() => {
    const q = String(clientSearch || "").trim().toLowerCase();
    if (!q) return clients;
    return clients.filter((c) => {
      const haystack = [c.name, c.phone, c.cpf, c.pixKey, c.pixType, providerName(c.defaultProviderId)]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [clients, clientSearch]);

  const sortedFilteredClients = useMemo(() => {
    const arr = [...filteredClients];
    const byNameAsc = (a, b) => (a.name || "").localeCompare(b.name || "", "pt-BR", { sensitivity: "base" });
    const byNameDesc = (a, b) => (b.name || "").localeCompare(a.name || "", "pt-BR", { sensitivity: "base" });

    switch (clientSort) {
      case "name_desc":
        arr.sort(byNameDesc);
        break;
      case "to_pay_desc":
        arr.sort((a, b) => (b.toPayCents || 0) - (a.toPayCents || 0) || byNameAsc(a, b));
        break;
      case "total_sold_desc":
        arr.sort((a, b) => (b.totalSoldCents || 0) - (a.totalSoldCents || 0) || byNameAsc(a, b));
        break;
      case "pending_sync_first":
        arr.sort((a, b) => Number(!!b.pendingSync) - Number(!!a.pendingSync) || byNameAsc(a, b));
        break;
      default:
        arr.sort(byNameAsc);
        break;
    }
    return arr;
  }, [filteredClients, clientSort]);

  /** =========================
   *  linked sales count for delete client
   *  ========================= */
  const confirmDeleteClientLinkedSalesCount = useMemo(() => {
    if (!confirmDeleteClient?.id) return 0;
    return sales.filter((s) => s.clientId === confirmDeleteClient.id).length;
  }, [sales, confirmDeleteClient]);

  /** =========================
   *  PENDING banner coherent with Vendas&Exportar
   *  ========================= */
  const pendingAll = useMemo(() => sales.filter((s) => !s.paid), [sales]);

  const pendingInSelectedMonth = useMemo(() => {
    return sales.filter((s) => {
      if (s.paid) return false;
      const d = new Date(s.dateISO);
      const okMY = d.getMonth() + 1 === month && d.getFullYear() === year;
      const okProvider = providerFilterVendas === "all" ? true : s.providerId === providerFilterVendas;
      return okMY && okProvider;
    });
  }, [sales, month, year, providerFilterVendas]);

  const pendingInSelectedAmountCents = useMemo(() => {
    let total = 0;
    for (const s of pendingInSelectedMonth) {
      const faceC = s.faceCents || 0;
      const feeC = Math.round(faceC * (s.salePct || 0));
      total += Math.max(0, faceC - feeC);
    }
    return total;
  }, [pendingInSelectedMonth]);

  const pendingOtherCount = useMemo(
    () => Math.max(0, pendingAll.length - pendingInSelectedMonth.length),
    [pendingAll.length, pendingInSelectedMonth.length]
  );

  const newestPending = useMemo(() => {
    if (pendingAll.length === 0) return null;
    return [...pendingAll].sort((a, b) => new Date(b.dateISO).getTime() - new Date(a.dateISO).getTime())[0];
  }, [pendingAll]);

  const goToPending = () => {
    if (!newestPending) return;
    const d = new Date(newestPending.dateISO);
    setTab("vendas");
    setStatusFilterVendas("pending");
    setProviderFilterVendas("all");
    setMonth(d.getMonth() + 1);
    setYear(d.getFullYear());
    showToast("Mostrando pendentes do mês correto.", "info", 1600);
  };

  /** =========================
   *  RESUMO
   *  ========================= */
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
      totalFee += face * (s.salePct || 0);
      totalProfit += face * ((s.salePct || 0) - providerRetention(s.providerId));
    });

    const vendido = soldBaseResumo === "face" ? totalFace : totalFee;
    return { vendido, totalFace, totalFee, totalProfit };
  }, [monthSalesResumo, soldBaseResumo]);

  const transferredResumo = useMemo(() => {
    let tot = 0;
    sales.forEach((s) => {
      if (s.paid && s.paidAtISO) {
        const d = new Date(s.paidAtISO);
        if (d.getMonth() + 1 === currentMonth && d.getFullYear() === currentYear) tot += s.paidAmountCents || 0;
      }
    });
    return tot / 100;
  }, [sales, currentMonth, currentYear]);

  const seriesYearProfitResumo = useMemo(() => {
    const arr = Array(12).fill(0);
    sales.forEach((s) => {
      const d = new Date(s.dateISO);
      if (d.getFullYear() !== currentYear) return;
      if (providerFilterResumo !== "all" && s.providerId !== providerFilterResumo) return;

      const face = (s.faceCents || 0) / 100;
      arr[d.getMonth()] += face * ((s.salePct || 0) - providerRetention(s.providerId));
    });
    return arr;
  }, [sales, currentYear, providerFilterResumo]);

  /** =========================
   *  RECEIVABLES (calendar)
   *  ========================= */
  const receivables = useMemo(() => {
    return (sales || []).map((s) => {
      const dueDate = dueDateDPlus15Business(s.dateISO, holidaySetSP);
      const faceCents_ = s.faceCents || 0;

      const retentionPct = providerRetention(s.providerId);
      const retentionCents = Math.round(faceCents_ * retentionPct);
      const receiveCents = Math.max(0, faceCents_ - retentionCents);

      const feeCents = Math.round(faceCents_ * (s.salePct || 0));
      const transferClientCents = Math.max(0, faceCents_ - feeCents);

      const profitCents = Math.max(0, feeCents - retentionCents);

      return {
        ...s,
        dueDateISO: dueDate.toISOString(),
        dueY: dueDate.getFullYear(),
        dueM: dueDate.getMonth() + 1,
        dueD: dueDate.getDate(),
        daysRemaining: daysLeft(dueDate),
        faceCents: faceCents_,
        receiveCents,
        transferClientCents,
        profitCents,
      };
    });
  }, [sales, holidaySetSP]);

  const receivablesFiltered = useMemo(() => {
    return receivables
      .filter((r) => r.dueY === calYear && r.dueM === calMonth)
      .sort((a, b) => new Date(a.dueDateISO).getTime() - new Date(b.dueDateISO).getTime());
  }, [receivables, calYear, calMonth]);

  const receivablesTotals = useMemo(() => {
    let soldFaceCents = 0,
      receiveCents = 0,
      transferClientCents = 0,
      profitCents = 0;

    receivablesFiltered.forEach((r) => {
      soldFaceCents += r.faceCents || 0;
      receiveCents += r.receiveCents || 0;
      transferClientCents += r.transferClientCents || 0;
      profitCents += r.profitCents || 0;
    });

    return { soldFaceCents, receiveCents, transferClientCents, profitCents };
  }, [receivablesFiltered]);

  const receivablesGroups = useMemo(() => {
    const map = new Map();
    for (const r of receivablesFiltered) {
      const d = new Date(r.dueDateISO);
      const key = `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(r);
    }
    return Array.from(map.entries()).map(([dateLabel, items]) => ({ dateLabel, items }));
  }, [receivablesFiltered]);

  /** =========================
   *  ADD CLIENT
   *  ========================= */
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

    const baseLocal = [newClient, ...clients];
    await persistClientsCache(recalcClientAggregates(baseLocal, sales));

    try {
      await upsertClientSupabase(newClient);
    } catch {
      const flagged = [{ ...newClient, pendingSync: true }, ...clients];
      await persistClientsCache(recalcClientAggregates(flagged, sales));
      showToast("Cliente salvo localmente (offline).", "warning", 2800);
    }

    setCliName("");
    setCliPhone("");
    setCliCpf("");
    setCliPixType("cpf");
    setCliPixKey("");
    setCliProviderId(PROVIDERS[0].id);

    showToast("Cliente cadastrado.", "success");
    await loadClientsFromSupabase();
  };

  /** =========================
   *  ADD SALE
   *  ========================= */
  const derivedFaceCents = (vaCents || 0) + (vrCents || 0);
  const faceCentsToUse = derivedFaceCents > 0 ? derivedFaceCents : faceCents || 0;

  const handleAddSale = async () => {
    if (!user?.id) return;

    const face = faceCentsToUse / 100;
    const salePct = pctStrToFloat(salePctStr);

    if (face <= 0) return Alert.alert("Ops", "Informe um valor válido (preencha VA/VR ou Valor Face).");
    if (salePct <= 0 || salePct > 1) return Alert.alert("Ops", "Informe um % de venda entre 0 e 100.");

    const retention = providerRetention(providerId);
    if (salePct < retention) {
      return Alert.alert(
        "Atenção",
        `O % de venda (${(salePct * 100).toFixed(2)}%) não pode ser menor que a retenção do provedor (${(
          retention * 100
        ).toFixed(4)}%).`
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

    try {
      const { error } = await runWithSyncStatus(() => supabase.from(SALES_TABLE).insert([insertRow]));
      if (error) return Alert.alert("Erro ao salvar", error.message);

      setVaCents(0);
      setVrCents(0);
      setFaceCents(10000);

      await loadSalesFromSupabase({ silent: true });
      showToast("Venda registrada com sucesso.", "success");
    } catch (e) {
      Alert.alert("Erro", e?.message || "Falha ao salvar venda.");
    }
  };

  /** =========================
   *  EXPORT CSV
   *  ========================= */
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
      const fee = face * (s.salePct || 0);
      const ret = providerRetention(s.providerId);
      const profit = face * ((s.salePct || 0) - ret);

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
        ((s.salePct || 0) * 100).toFixed(2).replace(".", ",") + "%",
        (ret * 100).toFixed(4).replace(".", ",") + "%",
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
      showToast("CSV exportado.", "success");
      return;
    }

    const uri = FileSystem.documentDirectory + fileName;
    await FileSystem.writeAsStringAsync(uri, csv);
    try {
      const Sharing = await import("expo-sharing");
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri);
      else Alert.alert("Exportado", `Arquivo salvo em: ${uri}`);
      showToast("CSV exportado.", "success");
    } catch {
      Alert.alert("Exportado", `Arquivo salvo em: ${uri}\n(Dica: instale 'expo-sharing' para compartilhar)`);
    }
  };

  /** =========================
   *  VENDAS FILTERS
   *  ========================= */
  const monthSalesVendas = useMemo(() => {
    return sales.filter((s) => {
      const d = new Date(s.dateISO);
      const okMY = d.getMonth() + 1 === month && d.getFullYear() === year;
      const okProvider = providerFilterVendas === "all" ? true : s.providerId === providerFilterVendas;
      const okStatus =
        statusFilterVendas === "all" ? true : statusFilterVendas === "paid" ? !!s.paid : !s.paid;
      return okMY && okProvider && okStatus;
    });
  }, [sales, month, year, providerFilterVendas, statusFilterVendas]);

  const totalsVendas = useMemo(() => {
    let totalFace = 0,
      totalFee = 0,
      totalProfit = 0;

    monthSalesVendas.forEach((s) => {
      const face = (s.faceCents || 0) / 100;
      totalFace += face;
      totalFee += face * (s.salePct || 0);
      totalProfit += face * ((s.salePct || 0) - providerRetention(s.providerId));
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

  /** =========================
   *  EDIT / PAY / DELETE SALE
   *  ========================= */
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
      retention_pct: providerRetention(editSale.providerId),
    };

    try {
      const { error } = await runWithSyncStatus(() => supabase.from(SALES_TABLE).update(upd).eq("id", editSale.id));
      if (error) return Alert.alert("Erro", error.message);

      setEditSale(null);
      await loadSalesFromSupabase({ silent: true });
      showToast("Venda atualizada.", "success");
    } catch (e) {
      Alert.alert("Erro", e?.message || "Falha ao atualizar venda.");
    }
  };

  const openMarkPaidModal = (s) => {
    setMarkPaidSale(s);
    const faceCents_ = s.faceCents || 0;
    const feeCents_ = Math.round(faceCents_ * (s.salePct || 0));
    const payoutCents = Math.max(0, faceCents_ - feeCents_);
    setPaidAmountCents(payoutCents);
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

    try {
      const { error } = await runWithSyncStatus(() =>
        supabase.from(SALES_TABLE).update(upd).eq("id", markPaidSale.id)
      );
      if (error) return Alert.alert("Erro", error.message);

      setMarkPaidSale(null);
      await loadSalesFromSupabase({ silent: true });
      showToast("Pagamento registrado.", "success");
    } catch (e) {
      Alert.alert("Erro", e?.message || "Falha ao registrar pagamento.");
    }
  };

  const undoPaid = async (id) => {
    const upd = { paid: false, paid_at: null, paid_amount_cents: null, paid_method: null, paid_notes: null };

    try {
      const { error } = await runWithSyncStatus(() => supabase.from(SALES_TABLE).update(upd).eq("id", id));
      if (error) return Alert.alert("Erro", error.message);

      await loadSalesFromSupabase({ silent: true });
      showToast("Pagamento desfeito.", "success");
    } catch (e) {
      Alert.alert("Erro", e?.message || "Falha ao desfazer pagamento.");
    }
  };

  const openConfirmDeleteSale = (sale) => setConfirmDeleteSale(sale);
  const cancelDeleteSale = () => setConfirmDeleteSale(null);

  const doDeleteSaleConfirmed = async () => {
    const sale = confirmDeleteSale;
    if (!sale) return;

    try {
      const { error } = await runWithSyncStatus(() => supabase.from(SALES_TABLE).delete().eq("id", sale.id));
      if (error) throw error;

      setConfirmDeleteSale(null);
      await loadSalesFromSupabase({ silent: true });
      showToast("Venda excluída com sucesso.", "success");
    } catch (error) {
      showToast(error?.message || "Falha ao excluir venda.", "error", 3000);
    }
  };

  /** =========================
   *  DELETE / EDIT CLIENT
   *  ========================= */
  const openConfirmDeleteClient = (client) => setConfirmDeleteClient(client);
  const cancelDeleteClient = () => setConfirmDeleteClient(null);

  const doDeleteClient = async () => {
    const client = confirmDeleteClient;
    if (!client) return;

    const clientIdToDelete = client.id;
    const newClients = clients.filter((c) => c.id !== clientIdToDelete);
    if (clientId === clientIdToDelete) setClientId("none");
    await persistClientsCache(recalcClientAggregates(newClients, sales));

    try {
      await runWithSyncStatus(() => supabase.from(CLIENTS_TABLE).delete().eq("id", clientIdToDelete));
    } catch {}

    setConfirmDeleteClient(null);
    await loadClientsFromSupabase();
    showToast("Cliente excluído.", "success");
  };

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
    showToast("Cliente atualizado.", "success");
  };

  /** =========================
   *  TABS UI
   *  ========================= */
  function VendasTab() {
    return (
      <FlatList
        ListHeaderComponent={
          <View style={{ padding: 16 }}>
            <Text style={{ color: "#fff", fontSize: 22, fontWeight: "900", marginBottom: 8, textAlign: "left" }}>
              Vendas & Exportar
            </Text>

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
                label="Status"
                value={statusFilterVendas}
                onChange={(v) => setStatusFilterVendas(String(v))}
                options={[
                  { label: "Todos", value: "all" },
                  { label: "Pendentes", value: "pending" },
                  { label: "Pagos", value: "paid" },
                ]}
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
              <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.panel, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
                <Text style={{ color: UI.textMuted, fontSize: 12 }}>Vendido no mês</Text>
                <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 4 }}>{currencyBR(totalsVendas.vendido)}</Text>
              </View>
              <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.panel, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
                <Text style={{ color: UI.textMuted, fontSize: 12 }}>Lucro no mês</Text>
                <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 4 }}>{currencyBR(totalsVendas.totalProfit)}</Text>
              </View>
              <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.panel, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
                <Text style={{ color: UI.textMuted, fontSize: 12 }}>Transferido no mês</Text>
                <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 4 }}>{currencyBR(transferredVendas)}</Text>
              </View>
            </View>

            <Text style={{ color: UI.textDim, fontSize: 12, marginTop: 8, textAlign: "left" }}>
              (Face: {currencyBR(totalsVendas.totalFace)} · Cobrado: {currencyBR(totalsVendas.totalFee)})
            </Text>

            <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
              <SecondaryButton title="Atualizar" onPress={() => loadSalesFromSupabase()} />
              <SecondaryButton title={`Exportar CSV (${String(year)}-${pad2(month)})`} onPress={handleExportCSV} />
            </View>

            <Text style={{ color: "#fff", fontSize: 16, fontWeight: "900", marginTop: 16, textAlign: "left" }}>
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

          const fee = face * (s.salePct || 0);
          const payout = face - fee;
          const profit = face * ((s.salePct || 0) - providerRetention(s.providerId));
          const time = d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

          return (
            <View style={{ marginHorizontal: 16, marginBottom: 10, backgroundColor: UI.panel, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
              <Text style={{ color: UI.text, fontWeight: "900", textAlign: "left" }}>
                {(s.clientName ? s.clientName + " • " : "") + providerName(s.providerId)} — {d.toLocaleDateString("pt-BR")} {time}
              </Text>

              {va > 0 || vr > 0 ? (
                <Text style={{ color: UI.textMuted, textAlign: "left" }}>
                  VA: {currencyBR(va)} · VR: {currencyBR(vr)} · Face: {currencyBR(face)}
                </Text>
              ) : (
                <Text style={{ color: UI.textMuted, textAlign: "left" }}>Face: {currencyBR(face)}</Text>
              )}

              <Text style={{ color: UI.textMuted, textAlign: "left" }}>
                Venda: {((s.salePct || 0) * 100).toFixed(2)}% · Retenção: {(providerRetention(s.providerId) * 100).toFixed(4)}%
              </Text>

              <Text style={{ color: UI.text, marginTop: 4, textAlign: "left" }}>
                Transferir ao cliente: {currencyBR(payout)}
              </Text>

              {s.paid && (
                <Text style={{ color: UI.textMuted, marginTop: 2, textAlign: "left" }}>
                  Pago {s.paidAmountCents != null ? `(${currencyBR((s.paidAmountCents || 0) / 100)}) ` : ""}em{" "}
                  {new Date(s.paidAtISO).toLocaleDateString("pt-BR")}
                  {s.paidMethod ? ` • ${String(s.paidMethod).toUpperCase()}` : ""}
                  {s.paidNotes ? ` — ${s.paidNotes}` : ""}
                </Text>
              )}

              <View style={{ marginTop: 8, flexDirection: "row", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                <Text style={{ color: UI.greenText, fontWeight: "900" }}>Lucro: {currencyBR(profit)}</Text>

                <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                  <StatusPill paid={s.paid} paidAtISO={s.paidAtISO} />

                  {!s.paid ? (
                    <TouchableOpacity onPress={() => openMarkPaidModal(s)} style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: UI.success, borderRadius: 10 }}>
                      <Text style={{ color: "#fff", fontWeight: "900" }}>Marcar pago</Text>
                    </TouchableOpacity>
                  ) : (
                    <TouchableOpacity onPress={() => undoPaid(s.id)} style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: UI.warning, borderRadius: 10 }}>
                      <Text style={{ color: UI.bg, fontWeight: "900" }}>Desfazer</Text>
                    </TouchableOpacity>
                  )}

                  <TouchableOpacity onPress={() => openEdit(s)} style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: UI.primary, borderRadius: 10 }}>
                    <Text style={{ color: "#fff", fontWeight: "900" }}>Editar</Text>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => openConfirmDeleteSale(s)} style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: UI.danger, borderRadius: 10 }}>
                    <Text style={{ color: "#fff", fontWeight: "900" }}>Apagar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={<Text style={{ color: UI.textMuted, textAlign: "center", marginTop: 24 }}>Nenhuma venda para o mês/ano/filtro selecionados.</Text>}
        contentContainerStyle={{ paddingBottom: 40 }}
      />
    );
  }

  function ResumoTab() {
    return (
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={{ color: "#fff", fontSize: 22, fontWeight: "900", marginBottom: 8, textAlign: "left" }}>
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
          <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.panel, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
            <Text style={{ color: UI.textMuted, fontSize: 12 }}>Vendido no mês</Text>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 4 }}>{currencyBR(totalsResumo.vendido)}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.panel, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
            <Text style={{ color: UI.textMuted, fontSize: 12 }}>Lucro no mês</Text>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 4 }}>{currencyBR(totalsResumo.totalProfit)}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.panel, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
            <Text style={{ color: UI.textMuted, fontSize: 12 }}>Transferido no mês</Text>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 4 }}>{currencyBR(transferredResumo)}</Text>
          </View>
        </View>

        <Text style={{ color: UI.textDim, fontSize: 12, marginTop: 8, textAlign: "left" }}>
          (Face: {currencyBR(totalsResumo.totalFace)} · Cobrado: {currencyBR(totalsResumo.totalFee)})
        </Text>

        <BarsChart
          data={seriesYearProfitResumo}
          title={`Lucro por mês • ${currentYear}${providerFilterResumo !== "all" ? " — " + providerName(providerFilterResumo) : ""}`}
        />
      </ScrollView>
    );
  }

  function CalendarioRecebiveisTab() {
    return (
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        <Text style={{ color: "#fff", fontSize: 22, fontWeight: "900", marginBottom: 8, textAlign: "left" }}>
          Calendário de Recebíveis — SP (D+15 útil) • {MONTHS[calMonth - 1]} / {calYear}
        </Text>

        <Text style={{ color: UI.textDim, fontSize: 12, marginBottom: 12, textAlign: "left" }}>
          Regra: venda + 15 dias corridos; se cair em fim de semana/feriado (SP) → próximo dia útil.
        </Text>

        <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap" }}>
          <Select
            label="Mês (recebimento)"
            value={calMonth}
            onChange={(v) => setCalMonth(Number(v))}
            options={Array.from({ length: 12 }, (_, i) => ({ label: MONTHS[i], value: i + 1 }))}
          />
          <Select
            label="Ano (recebimento)"
            value={calYear}
            onChange={(v) => setCalYear(Number(v))}
            options={availableYears
              .concat([now.getFullYear() + 1])
              .filter((v, i, a) => a.indexOf(v) === i)
              .sort((a, b) => b - a)
              .map((y) => ({ label: String(y), value: y }))}
          />
        </View>

        <View style={{ flexDirection: "row", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
          <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.panel, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
            <Text style={{ color: UI.textMuted, fontSize: 12 }}>Vendi (Face)</Text>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 4 }}>{centsToMoneyStr(receivablesTotals.soldFaceCents)}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.panel, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
            <Text style={{ color: UI.textMuted, fontSize: 12 }}>Vou receber</Text>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 4 }}>{centsToMoneyStr(receivablesTotals.receiveCents)}</Text>
          </View>
        </View>

        <View style={{ flexDirection: "row", gap: 12, marginTop: 12, flexWrap: "wrap" }}>
          <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.panel, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
            <Text style={{ color: UI.textMuted, fontSize: 12 }}>Transferido ao cliente</Text>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 4 }}>{centsToMoneyStr(receivablesTotals.transferClientCents)}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.panel, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
            <Text style={{ color: UI.textMuted, fontSize: 12 }}>Lucro</Text>
            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 4 }}>{centsToMoneyStr(receivablesTotals.profitCents)}</Text>
          </View>
        </View>

        {receivablesGroups.length === 0 ? (
          <Text style={{ color: UI.textMuted, textAlign: "center", marginTop: 18 }}>
            Nenhum recebível previsto para este mês.
          </Text>
        ) : (
          receivablesGroups.map((grp) => (
            <View key={grp.dateLabel} style={{ marginTop: 16 }}>
              <View style={{ paddingVertical: 8, paddingHorizontal: 10, borderRadius: 12, backgroundColor: UI.bg2, borderWidth: 1, borderColor: UI.border }}>
                <Text style={{ color: "#fff", fontWeight: "900", textAlign: "left" }}>{grp.dateLabel}</Text>
                <Text style={{ color: UI.textDim, fontSize: 12, marginTop: 2, textAlign: "left" }}>
                  {grp.items.length} item(ns)
                </Text>
              </View>

              {grp.items.map((r) => {
                const saleDate = new Date(r.dateISO);
                const dueDate = new Date(r.dueDateISO);
                return (
                  <View key={r.id} style={{ marginTop: 10, backgroundColor: UI.panel, borderWidth: 1, borderColor: UI.border, borderRadius: 12, padding: 12 }}>
                    <Text style={{ color: UI.text, fontWeight: "900", textAlign: "left" }}>
                      {(r.clientName ? r.clientName + " • " : "") + providerName(r.providerId)}
                    </Text>

                    <Text style={{ color: UI.textMuted, marginTop: 2, textAlign: "left" }}>
                      Venda: {saleDate.toLocaleDateString("pt-BR")} • Recebo: {dueDate.toLocaleDateString("pt-BR")} • faltam{" "}
                      {r.daysRemaining} dia(s)
                    </Text>

                    <View style={{ flexDirection: "row", gap: 12, marginTop: 10, flexWrap: "wrap" }}>
                      <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.bg2, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
                        <Text style={{ color: UI.textMuted, fontSize: 12 }}>Vendi (Face)</Text>
                        <Text style={{ color: "#fff", fontSize: 16, fontWeight: "900", marginTop: 4 }}>{centsToMoneyStr(r.faceCents)}</Text>
                      </View>
                      <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.bg2, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
                        <Text style={{ color: UI.textMuted, fontSize: 12 }}>Vou receber</Text>
                        <Text style={{ color: "#fff", fontSize: 16, fontWeight: "900", marginTop: 4 }}>{centsToMoneyStr(r.receiveCents)}</Text>
                      </View>
                    </View>

                    <View style={{ flexDirection: "row", gap: 12, marginTop: 10, flexWrap: "wrap" }}>
                      <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.bg2, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
                        <Text style={{ color: UI.textMuted, fontSize: 12 }}>Transferido ao cliente</Text>
                        <Text style={{ color: "#fff", fontSize: 16, fontWeight: "900", marginTop: 4 }}>{centsToMoneyStr(r.transferClientCents)}</Text>
                      </View>
                      <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.bg2, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
                        <Text style={{ color: UI.textMuted, fontSize: 12 }}>Lucro</Text>
                        <Text style={{ color: "#fff", fontSize: 16, fontWeight: "900", marginTop: 4 }}>{centsToMoneyStr(r.profitCents)}</Text>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>
    );
  }

  /** =========================
   *  AUTH CHECK
   *  ========================= */
  if (!authChecked) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: UI.bg, justifyContent: "center", alignItems: "center" }}>
        <Text style={{ color: UI.textMuted }}>Carregando...</Text>
      </SafeAreaView>
    );
  }
  if (!user) return <AuthScreen onLogged={() => {}} />;

  const TABS = [
    { key: "cadastro", label: "Vendas\n(Cadastrar)" },
    { key: "resumo", label: "Resumo" },
    { key: "cal", label: "Calendário\nRecebíveis" },
    { key: "vendas", label: "Vendas &\nExportar" },
    { key: "clientes", label: "Clientes" },
  ];

  /** =========================
   *  MAIN UI
   *  ========================= */
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: UI.bg }}>
      <Toast visible={toast.visible} message={toast.message} type={toast.type} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {/* Top bar */}
        <View style={{ paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: UI.border, backgroundColor: UI.panelAlt, gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <TouchableOpacity
              onPress={() => setMenuOpen(true)}
              style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: UI.bg2, borderRadius: 10, borderWidth: 1, borderColor: UI.border }}
            >
              <Text style={{ color: UI.text, fontWeight: "900" }}>☰</Text>
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Text style={{ color: UI.text, fontWeight: "900", textAlign: "left" }}>VR Vendas</Text>
              <Text style={{ color: UI.textDim, fontSize: 12, textAlign: "left" }}>
                {user.email || "—"} • {role === "admin" ? "ADMIN" : "USER"} • {syncState.toUpperCase()}
              </Text>
            </View>

            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                onPress={() => {
                  loadSalesFromSupabase({ silent: true });
                  loadClientsFromSupabase();
                  showToast("Atualizando...", "info", 1200);
                }}
                style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: UI.bg2, borderRadius: 10, borderWidth: 1, borderColor: UI.border }}
              >
                <Text style={{ color: UI.text, fontWeight: "900", textAlign: "center" }}>Atualizar</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={handleLogout} style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: UI.danger, borderRadius: 10 }}>
                <Text style={{ color: "#fff", fontWeight: "900", textAlign: "center" }}>Sair</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Pending banner coherent with Vendas&Exportar */}
          {(pendingInSelectedMonth.length > 0 || pendingOtherCount > 0) && (
            <View style={{ backgroundColor: "#2a1405", borderWidth: 1, borderColor: UI.warning, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                <Text style={{ color: "#fde68a", fontWeight: "900", textAlign: "left", flex: 1 }}>
                  Pendentes em {MONTHS[month - 1]}/{year}: {pendingInSelectedMonth.length}
                </Text>
                <Text style={{ color: "#fff", fontWeight: "900", textAlign: "right" }}>
                  {centsToMoneyStr(pendingInSelectedAmountCents)}
                </Text>
              </View>

              {pendingOtherCount > 0 && (
                <View style={{ marginTop: 6, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <Text style={{ color: UI.textMuted, flex: 1 }}>
                    +{pendingOtherCount} pendente(s) em outros meses
                  </Text>
                  <TouchableOpacity
                    onPress={goToPending}
                    style={{ paddingVertical: 6, paddingHorizontal: 10, backgroundColor: UI.bg2, borderRadius: 10, borderWidth: 1, borderColor: UI.border }}
                  >
                    <Text style={{ color: UI.text, fontWeight: "900" }}>Ver</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Tabs */}
        <View style={{ flexDirection: "row", padding: 8, gap: 8, backgroundColor: UI.panelAlt, borderBottomWidth: 1, borderBottomColor: UI.border }}>
          {TABS.map((t) => (
            <TouchableOpacity
              key={t.key}
              onPress={() => setTab(t.key)}
              style={{ flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center", backgroundColor: tab === t.key ? "#1e293b" : UI.bg2, borderWidth: 1, borderColor: UI.border }}
            >
              <Text style={{ color: UI.text, fontWeight: tab === t.key ? "900" : "700", textAlign: "center", fontSize: 11 }}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Content */}
        {tab === "cadastro" ? (
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
            <Text style={{ color: "#fff", fontSize: 22, fontWeight: "900", marginBottom: 8, textAlign: "left" }}>
              Cadastrar venda
            </Text>

            <Select label="Cliente" value={clientId} onChange={(v) => setClientId(String(v))} options={clientsOptions} />

            <View style={{ marginTop: 10 }}>
              <Select
                label="Provedor"
                value={providerId}
                onChange={(v) => setProviderId(String(v))}
                options={PROVIDERS.map((p) => ({ label: `${p.name} (${(p.retentionPct * 100).toFixed(4)}% ret.)`, value: p.id }))}
              />
            </View>

            <MoneyInput label="VA (R$)" valueCents={vaCents} onChangeCents={setVaCents} />
            <MoneyInput label="VR (R$)" valueCents={vrCents} onChangeCents={setVrCents} />
            <MoneyInput label="Valor (Face) — fallback" valueCents={faceCents} onChangeCents={setFaceCents} />

            <LabeledInput label="% de venda" value={salePctStr} onChangeText={setSalePctStr} keyboardType={kb("numeric")} placeholder="ex.: 15" />

            <Text style={{ color: UI.textMuted, marginTop: 12, marginBottom: 6, textAlign: "left" }}>Data e hora da venda</Text>
            <View style={{ flexDirection: "row", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
              <Select label="Dia" value={selDay} onChange={(v) => setSelDay(Number(v))} options={dayOptions} style={{ minWidth: 110 }} />
              <Select label="Mês" value={selMonth} onChange={(v) => setSelMonth(Number(v))} options={monthOptions} style={{ minWidth: 140 }} />
              <Select label="Ano" value={selYear} onChange={(v) => setSelYear(Number(v))} options={yearOptions} style={{ minWidth: 130 }} />
              <Select label="Hora" value={selHour} onChange={(v) => setSelHour(Number(v))} options={hourOptions} style={{ minWidth: 110 }} disabled={useNowTime} />
              <Select label="Min" value={selMinute} onChange={(v) => setSelMinute(Number(v))} options={minuteOptions} style={{ minWidth: 110 }} disabled={useNowTime} />
            </View>

            <View style={{ flexDirection: "row", alignItems: "center", marginTop: 8 }}>
              <Switch value={useNowTime} onValueChange={setUseNowTime} />
              <Text style={{ color: UI.text, marginLeft: 8, fontWeight: "800", textAlign: "left" }}>
                Usar hora atual automaticamente
              </Text>
            </View>

            <View style={{ flexDirection: "row", gap: 12, marginTop: 12 }}>
              <PrimaryButton title="Adicionar venda" onPress={handleAddSale} />
            </View>
          </ScrollView>
        ) : tab === "resumo" ? (
          <ResumoTab />
        ) : tab === "cal" ? (
          <CalendarioRecebiveisTab />
        ) : tab === "vendas" ? (
          <VendasTab />
        ) : (
          <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="always">
            <Text style={{ color: "#fff", fontSize: 22, fontWeight: "900", marginBottom: 8, textAlign: "left" }}>
              Clientes
            </Text>

            <View style={{ flexDirection: "row", gap: 12 }}>
              <SecondaryButton title="Sincronizar agora" onPress={forceSyncClients} />
            </View>

            <LabeledInput label="Nome completo" value={cliName} onChangeText={setCliName} placeholder="ex.: Maria Silva" autoCapitalize="words" />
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

            <Text style={{ color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 20, textAlign: "left" }}>
              Lista de clientes
            </Text>

            <LabeledInput
              label="Pesquisar clientes"
              value={clientSearch}
              onChangeText={setClientSearch}
              placeholder="Buscar por nome, telefone, CPF, PIX..."
            />

            <View style={{ marginTop: 10 }}>
              <Select
                label="Ordenar clientes por"
                value={clientSort}
                onChange={(v) => setClientSort(String(v))}
                options={[
                  { label: "Nome (A → Z)", value: "name_asc" },
                  { label: "Nome (Z → A)", value: "name_desc" },
                  { label: "Maior a pagar", value: "to_pay_desc" },
                  { label: "Maior total vendido", value: "total_sold_desc" },
                  { label: "Pendência de sync primeiro", value: "pending_sync_first" },
                ]}
              />
            </View>

            {sortedFilteredClients.map((c) => (
              <View key={c.id} style={{ marginTop: 10, backgroundColor: UI.panel, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
                <Text style={{ color: UI.text, fontWeight: "900", textAlign: "left" }}>{c.name}</Text>
                <Text style={{ color: UI.textMuted, textAlign: "left" }}>
                  {providerName(c.defaultProviderId)} • Tel: {c.phone || "—"} • CPF: {c.cpf || "—"}
                </Text>
                <Text style={{ color: UI.textMuted, textAlign: "left" }}>
                  PIX ({c.pixType?.toUpperCase()}): {c.pixKey || "—"}
                </Text>

                <View style={{ flexDirection: "row", gap: 12, marginTop: 8, flexWrap: "wrap" }}>
                  <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.bg2, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
                    <Text style={{ color: UI.textMuted, fontSize: 12 }}>Total vendido</Text>
                    <Text style={{ color: "#fff", fontSize: 16, fontWeight: "900", marginTop: 4 }}>{centsToMoneyStr(c.totalSoldCents)}</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 150, backgroundColor: UI.bg2, padding: 12, borderRadius: 12, borderColor: UI.border, borderWidth: 1 }}>
                    <Text style={{ color: UI.textMuted, fontSize: 12 }}>A pagar (total)</Text>
                    <Text style={{ color: "#fff", fontSize: 16, fontWeight: "900", marginTop: 4 }}>{centsToMoneyStr(c.toPayCents)}</Text>
                  </View>
                </View>

                <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
                  <SecondaryButton title="Editar" onPress={() => openEditClient(c)} />
                  <DangerButton title="Excluir" onPress={() => openConfirmDeleteClient(c)} />
                </View>
              </View>
            ))}
          </ScrollView>
        )}

        {/* MENU MODAL (compact) */}
        <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
          <Pressable
            onPress={() => setMenuOpen(false)}
            style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", padding: 16, justifyContent: "center", alignItems: "center" }}
          >
            <Pressable onPress={() => {}} style={{ width: "100%", alignItems: "center" }}>
              <ModalCard>
                <Text style={{ color: "#fff", fontWeight: "900", fontSize: 16, marginBottom: 10, textAlign: "left" }}>
                  Menu
                </Text>

                {TABS.map((t) => (
                  <TouchableOpacity
                    key={t.key}
                    onPress={() => {
                      setTab(t.key);
                      setMenuOpen(false);
                    }}
                    style={{
                      paddingVertical: 12,
                      paddingHorizontal: 12,
                      borderRadius: 12,
                      backgroundColor: tab === t.key ? "#1e293b" : "transparent",
                      borderWidth: 1,
                      borderColor: tab === t.key ? UI.border : "transparent",
                      marginBottom: 8,
                    }}
                  >
                    <Text style={{ color: UI.text, fontWeight: "900", textAlign: "left" }}>{t.label.replace("\n", " ")}</Text>
                  </TouchableOpacity>
                ))}

                <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 6 }}>
                  <CompactBtn title="Fechar" variant="secondary" onPress={() => setMenuOpen(false)} />
                </View>
              </ModalCard>
            </Pressable>
          </Pressable>
        </Modal>

        {/* EDIT SALE MODAL (compact) */}
        <Modal visible={!!editSale} transparent animationType="fade" onRequestClose={() => setEditSale(null)}>
          <Pressable
            onPress={() => setEditSale(null)}
            style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", padding: 16, justifyContent: "center", alignItems: "center" }}
          >
            <Pressable onPress={() => {}} style={{ width: "100%", alignItems: "center" }}>
              <ModalCard style={{ maxHeight: "85%" }}>
                <ScrollView>
                  <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16, textAlign: "left" }}>
                    Editar venda
                  </Text>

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

                      <Select
                        label="Provedor"
                        value={editSale.providerId}
                        onChange={(v) => setEditSale({ ...editSale, providerId: String(v) })}
                        options={PROVIDERS.map((p) => ({ label: p.name, value: p.id }))}
                      />

                      <View style={{ marginTop: 10 }}>
                        <Text style={{ color: UI.textMuted, marginBottom: 6, textAlign: "left" }}>% de venda</Text>
                        <View style={{ backgroundColor: UI.panel, borderWidth: 1, borderColor: UI.border, borderRadius: 10, paddingHorizontal: 10 }}>
                          <TextInput
                            value={String(Math.round(((editSale.salePct || 0) * 10000) / 100))}
                            onChangeText={(t) => setEditSale({ ...editSale, salePct: pctStrToFloat(t) })}
                            placeholder="ex.: 15"
                            placeholderTextColor="#5f6f86"
                            keyboardType={kb("numeric")}
                            onKeyPress={(e) => e.stopPropagation?.()}
                            style={{ color: "#fff", paddingVertical: 10, textAlign: "left" }}
                          />
                        </View>
                      </View>

                      <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
                        <CompactBtn title="Cancelar" variant="secondary" onPress={() => setEditSale(null)} />
                        <CompactBtn title="Salvar" variant="primary" onPress={saveEdit} />
                      </View>
                    </>
                  )}
                </ScrollView>
              </ModalCard>
            </Pressable>
          </Pressable>
        </Modal>

        {/* MARK PAID MODAL (compact) */}
        <Modal visible={!!markPaidSale} transparent animationType="fade" onRequestClose={() => setMarkPaidSale(null)}>
          <Pressable
            onPress={() => setMarkPaidSale(null)}
            style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", padding: 16, justifyContent: "center", alignItems: "center" }}
          >
            <Pressable onPress={() => {}} style={{ width: "100%", alignItems: "center" }}>
              <ModalCard style={{ maxHeight: "85%" }}>
                <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16, textAlign: "left" }}>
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
                  <Text style={{ color: UI.textMuted, marginBottom: 6, textAlign: "left" }}>Observações</Text>
                  <View style={{ backgroundColor: UI.panel, borderWidth: 1, borderColor: UI.border, borderRadius: 10, paddingHorizontal: 10 }}>
                    <TextInput
                      value={paidNotes}
                      onChangeText={setPaidNotes}
                      placeholder="ex.: comprovante enviado"
                      placeholderTextColor="#5f6f86"
                      onKeyPress={(e) => e.stopPropagation?.()}
                      style={{ color: "#fff", paddingVertical: 10, textAlign: "left" }}
                    />
                  </View>
                </View>

                <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
                  <CompactBtn title="Cancelar" variant="secondary" onPress={() => setMarkPaidSale(null)} />
                  <CompactBtn title="Confirmar" variant="primary" onPress={confirmPaid} />
                </View>
              </ModalCard>
            </Pressable>
          </Pressable>
        </Modal>

        {/* DELETE SALE MODAL (compact) */}
        <Modal visible={!!confirmDeleteSale} transparent animationType="fade" onRequestClose={cancelDeleteSale}>
          <Pressable
            onPress={cancelDeleteSale}
            style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", padding: 16, justifyContent: "center", alignItems: "center" }}
          >
            <Pressable onPress={() => {}} style={{ width: "100%", alignItems: "center" }}>
              <ModalCard>
                <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16, textAlign: "left" }}>
                  Excluir venda
                </Text>

                <Text style={{ color: UI.textMuted, marginTop: 6, lineHeight: 18, textAlign: "left" }}>
                  Tem certeza que deseja excluir esta venda?
                </Text>

                {!!confirmDeleteSale && (
                  <Text style={{ color: UI.text, marginTop: 10, fontWeight: "900", textAlign: "left" }}>
                    {(confirmDeleteSale.clientName ? confirmDeleteSale.clientName + " • " : "") +
                      providerName(confirmDeleteSale.providerId)}
                  </Text>
                )}

                <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
                  <CompactBtn title="Cancelar" variant="secondary" onPress={cancelDeleteSale} />
                  <CompactBtn title="Excluir" variant="danger" onPress={doDeleteSaleConfirmed} />
                </View>
              </ModalCard>
            </Pressable>
          </Pressable>
        </Modal>

        {/* DELETE CLIENT MODAL (compact) */}
        <Modal visible={!!confirmDeleteClient} transparent animationType="fade" onRequestClose={cancelDeleteClient}>
          <Pressable
            onPress={cancelDeleteClient}
            style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", padding: 16, justifyContent: "center", alignItems: "center" }}
          >
            <Pressable onPress={() => {}} style={{ width: "100%", alignItems: "center" }}>
              <ModalCard>
                <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16, textAlign: "left" }}>
                  Excluir cliente
                </Text>

                <Text style={{ color: UI.textMuted, marginTop: 8, textAlign: "left" }}>
                  Tem certeza que deseja excluir{" "}
                  <Text style={{ color: UI.text, fontWeight: "900" }}>{confirmDeleteClient?.name}</Text>?
                </Text>

                <View style={{ marginTop: 10, backgroundColor: UI.panel, borderWidth: 1, borderColor: UI.border, borderRadius: 10, padding: 10 }}>
                  <Text style={{ color: UI.text, fontWeight: "900", textAlign: "left" }}>
                    Vendas vinculadas: {confirmDeleteClientLinkedSalesCount}
                  </Text>
                  <Text style={{ color: UI.textMuted, marginTop: 4, textAlign: "left" }}>
                    As vendas no Supabase não serão apagadas. Apenas o cadastro do cliente será removido.
                  </Text>
                </View>

                <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
                  <CompactBtn title="Cancelar" variant="secondary" onPress={cancelDeleteClient} />
                  <CompactBtn title="Excluir" variant="danger" onPress={doDeleteClient} />
                </View>
              </ModalCard>
            </Pressable>
          </Pressable>
        </Modal>

        {/* EDIT CLIENT MODAL (compact) */}
        <Modal visible={!!editClient} transparent animationType="fade" onRequestClose={cancelEditClient}>
          <Pressable
            onPress={cancelEditClient}
            style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.55)", padding: 16, justifyContent: "center", alignItems: "center" }}
          >
            <Pressable onPress={() => {}} style={{ width: "100%", alignItems: "center" }}>
              <ModalCard style={{ maxHeight: "85%" }}>
                <ScrollView>
                  <Text style={{ color: UI.text, fontWeight: "900", fontSize: 16, textAlign: "left" }}>
                    Editar cliente
                  </Text>

                  <LabeledInput label="Nome completo" value={editCliName} onChangeText={setEditCliName} placeholder="ex.: Maria Silva" autoCapitalize="words" />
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

                  <PixKeyInput label="Chave PIX" pixType={editCliPixType} value={editCliPixKey} onChange={setEditCliPixKey} />

                  <Select
                    label="Provedor padrão"
                    value={editCliProviderId}
                    onChange={(v) => setEditCliProviderId(String(v))}
                    options={PROVIDERS.map((p) => ({ label: p.name, value: p.id }))}
                  />

                  <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 10, marginTop: 14 }}>
                    <CompactBtn title="Cancelar" variant="secondary" onPress={cancelEditClient} />
                    <CompactBtn title="Salvar" variant="primary" onPress={saveEditClient} />
                  </View>
                </ScrollView>
              </ModalCard>
            </Pressable>
          </Pressable>
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}