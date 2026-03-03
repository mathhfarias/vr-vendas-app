// src/components/ui/StatusPill.js
import React from "react";
import { Text, View } from "react-native";

export default function StatusPill({ paid, paidAtISO }) {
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