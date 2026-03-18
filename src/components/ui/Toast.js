// src/components/ui/Toast.js
import React from "react";
import { Text, View } from "react-native";
import { APP_COLORS as C } from "../../constants/appConstants";

export default function Toast({ visible, message, type = "info" }) {
  if (!visible || !message) return null;

  const palette =
    type === "success"
      ? { bg: "#052e1b", border: C.success }
      : type === "error"
      ? { bg: "#3b0a0a", border: C.danger }
      : type === "warning"
      ? { bg: "#3b2600", border: C.warning }
      : { bg: "#0b2942", border: C.info };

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
      <Text style={{ color: "#fff", fontWeight: "800", textAlign: "left" }}>{message}</Text>
    </View>
  );
}