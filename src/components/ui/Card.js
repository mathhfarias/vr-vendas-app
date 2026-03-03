// src/components/ui/Card.js

import React from "react";
import { Text, View } from "react-native";
import { APP_COLORS } from "../../constants/appConstants";

export default function Card({ title, value, children, style }) {
  return (
    <View
      style={[
        {
          backgroundColor: APP_COLORS.panel,
          borderWidth: 1,
          borderColor: APP_COLORS.border,
          borderRadius: 12,
          padding: 12,
        },
        style,
      ]}
    >
      {!!title && (
        <Text
          style={{
            color: APP_COLORS.textSoft,
            fontSize: 12,
            marginBottom: value != null || children ? 6 : 0,
            fontWeight: "600",
          }}
        >
          {title}
        </Text>
      )}

      {value != null ? (
        <Text
          style={{
            color: APP_COLORS.text,
            fontSize: 18,
            fontWeight: "800",
          }}
        >
          {String(value)}
        </Text>
      ) : null}

      {children}
    </View>
  );
}