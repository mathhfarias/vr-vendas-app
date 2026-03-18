// src/components/ui/ModalCard.js
import React from "react";
import { View } from "react-native";
import { APP_COLORS } from "../../constants/appConstants";

export default function ModalCard({ children, style }) {
  return (
    <View
      style={[
        {
          width: "92%",
          maxWidth: 520,
          alignSelf: "center",
          backgroundColor: APP_COLORS.panel2,
          borderWidth: 1,
          borderColor: APP_COLORS.border,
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