// src/components/ui/Select.js

import React, { useMemo, useState } from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";
import { APP_COLORS } from "../../constants/appConstants";

export default function Select({
  label,
  value,
  onChange,
  options = [],
  placeholder = "Selecione...",
  style,
  disabled = false,
}) {
  const [open, setOpen] = useState(false);

  const normalizedOptions = useMemo(() => {
    return (options || []).map((opt) => {
      if (typeof opt === "string") return { label: opt, value: opt };
      return {
        label: opt?.label ?? String(opt?.value ?? ""),
        value: opt?.value ?? opt?.label,
      };
    });
  }, [options]);

  const selectedLabel =
    normalizedOptions.find((o) => o.value === value)?.label ||
    value ||
    placeholder;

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

      <Pressable
        onPress={() => !disabled && setOpen(true)}
        style={{
          minHeight: 44,
          borderRadius: 10,
          borderWidth: 1,
          borderColor: APP_COLORS.border,
          backgroundColor: disabled ? APP_COLORS.panel2 : APP_COLORS.panel2,
          paddingHorizontal: 12,
          justifyContent: "center",
          opacity: disabled ? 0.65 : 1,
        }}
      >
        <Text
          style={{
            color: value ? APP_COLORS.text : APP_COLORS.textSoft,
            fontSize: 14,
          }}
        >
          {selectedLabel}
        </Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          onPress={() => setOpen(false)}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.45)",
            justifyContent: "center",
            padding: 18,
          }}
        >
          <Pressable
            onPress={() => {}}
            style={{
              backgroundColor: APP_COLORS.panel,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: APP_COLORS.border,
              maxHeight: "70%",
              overflow: "hidden",
            }}
          >
            <View
              style={{
                padding: 12,
                borderBottomWidth: 1,
                borderBottomColor: APP_COLORS.border,
              }}
            >
              <Text style={{ color: APP_COLORS.text, fontWeight: "800", fontSize: 16 }}>
                {label || "Selecionar"}
              </Text>
            </View>

            <ScrollView>
              {normalizedOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <Pressable
                    key={String(opt.value)}
                    onPress={() => {
                      onChange?.(opt.value);
                      setOpen(false);
                    }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 12,
                      borderBottomWidth: 1,
                      borderBottomColor: APP_COLORS.border,
                      backgroundColor: isSelected ? APP_COLORS.panel2 : "transparent",
                    }}
                  >
                    <Text
                      style={{
                        color: isSelected ? APP_COLORS.primary : APP_COLORS.text,
                        fontWeight: isSelected ? "700" : "400",
                      }}
                    >
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={{ padding: 12 }}>
              <Pressable
                onPress={() => setOpen(false)}
                style={{
                  minHeight: 42,
                  borderRadius: 10,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: APP_COLORS.panel2,
                  borderWidth: 1,
                  borderColor: APP_COLORS.border,
                }}
              >
                <Text style={{ color: APP_COLORS.text, fontWeight: "700" }}>Fechar</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}