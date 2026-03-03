// src/components/ui/Buttons.js

import React from "react";
import { Pressable, Text } from "react-native";
import { APP_COLORS } from "../../constants/appConstants";

function BaseButton({
  title,
  onPress,
  style,
  textStyle,
  disabled = false,
  variant = "primary",
}) {
  const palettes = {
    primary: {
      bg: APP_COLORS.primary,
      border: APP_COLORS.primary,
      text: "#ffffff",
    },
    secondary: {
      bg: APP_COLORS.panel2,
      border: APP_COLORS.border,
      text: APP_COLORS.text,
    },
    danger: {
      bg: APP_COLORS.danger || "#B91C1C",
      border: APP_COLORS.danger || "#B91C1C",
      text: "#ffffff",
    },
  };

  const p = palettes[variant] || palettes.primary;

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={{
        minHeight: 44,
        borderRadius: 10,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: 12,
        backgroundColor: p.bg,
        borderWidth: 1,
        borderColor: p.border,
        opacity: disabled ? 0.6 : 1,
        ...(style || {}),
      }}
    >
      <Text style={{ color: p.text, fontWeight: "700", ...(textStyle || {}) }}>
        {title}
      </Text>
    </Pressable>
  );
}

export function PrimaryButton(props) {
  return <BaseButton {...props} variant="primary" />;
}

export function SecondaryButton(props) {
  return <BaseButton {...props} variant="secondary" />;
}

export function DangerButton(props) {
  return <BaseButton {...props} variant="danger" />;
}