// src/components/ui/Inputs.js

import React from "react";
import { Text, TextInput, View } from "react-native";
import { APP_COLORS } from "../../constants/appConstants";

function onlyDigits(v = "") {
  return String(v).replace(/\D/g, "");
}

function formatCpf(value = "") {
  const d = onlyDigits(value).slice(0, 11);
  return d
    .replace(/^(\d{3})(\d)/, "$1.$2")
    .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
    .replace(/\.(\d{3})(\d)/, ".$1-$2");
}

function formatPhoneBR(value = "") {
  const d = onlyDigits(value).slice(0, 13); // ex.: 5511999999999
  if (!d) return "";

  // remove 55 se já vier com país para formatar visual
  let raw = d;
  let prefix = "";
  if (raw.startsWith("55")) {
    prefix = "+55 ";
    raw = raw.slice(2);
  }

  if (raw.length <= 2) return `${prefix}(${raw}`;
  if (raw.length <= 7) return `${prefix}(${raw.slice(0, 2)}) ${raw.slice(2)}`;
  if (raw.length <= 10) {
    return `${prefix}(${raw.slice(0, 2)}) ${raw.slice(2, 6)}-${raw.slice(6)}`;
  }
  return `${prefix}(${raw.slice(0, 2)}) ${raw.slice(2, 7)}-${raw.slice(7, 11)}`;
}

function formatMoneyInput(value) {
  const n = Number(value || 0);
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function parseMoneyTextToNumber(text = "") {
  const normalized = String(text)
    .replace(/\s/g, "")
    .replace(/[R$\u00A0]/g, "")
    .replace(/\./g, "")
    .replace(",", ".")
    .replace(/[^\d.-]/g, "");
  const n = Number(normalized);
  return Number.isFinite(n) ? n : 0;
}

function BaseInputWrap({ label, children, style }) {
  return (
    <View style={[{ marginBottom: 10 }, style]}>
      {!!label && (
        <Text
          style={{
            color: APP_COLORS.textSoft,
            marginBottom: 6,
            fontSize: 12,
            fontWeight: "600",
          }}
        >
          {label}
        </Text>
      )}
      {children}
    </View>
  );
}

export default function Input({ label, style, ...props }) {
  return (
    <BaseInputWrap label={label} style={style}>
      <TextInput
        {...props}
        placeholderTextColor={APP_COLORS.textSoft}
        style={[
          {
            minHeight: 44,
            borderRadius: 10,
            borderWidth: 1,
            borderColor: APP_COLORS.border,
            backgroundColor: APP_COLORS.panel2,
            color: APP_COLORS.text,
            paddingHorizontal: 12,
          },
          props?.multiline && { minHeight: 90, textAlignVertical: "top", paddingTop: 10 },
          props?.style,
        ]}
      />
    </BaseInputWrap>
  );
}

export function MaskedCpfInput({ label, value, onChangeText, ...props }) {
  return (
    <Input
      {...props}
      label={label}
      value={formatCpf(value || "")}
      onChangeText={(txt) => onChangeText?.(formatCpf(txt))}
      keyboardType="numeric"
      maxLength={14}
    />
  );
}

export function MaskedPhoneInput({ label, value, onChangeText, ...props }) {
  return (
    <Input
      {...props}
      label={label}
      value={formatPhoneBR(value || "")}
      onChangeText={(txt) => onChangeText?.(formatPhoneBR(txt))}
      keyboardType="phone-pad"
      maxLength={19}
    />
  );
}

export function MoneyInput({ label, value, onChangeValue, ...props }) {
  return (
    <BaseInputWrap label={label}>
      <TextInput
        {...props}
        value={formatMoneyInput(value || 0)}
        onChangeText={(txt) => onChangeValue?.(parseMoneyTextToNumber(txt))}
        keyboardType="numeric"
        placeholderTextColor={APP_COLORS.textSoft}
        style={{
          minHeight: 44,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: APP_COLORS.border,
          backgroundColor: APP_COLORS.panel2,
          color: APP_COLORS.text,
          paddingHorizontal: 12,
        }}
      />
    </BaseInputWrap>
  );
}