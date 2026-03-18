// src/components/modals/MenuModal.js
import React from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { APP_COLORS as C } from "../../constants/appConstants";
import ModalCard from "../ui/ModalCard";
import { SecondaryButton } from "../ui/Buttons";

export default function MenuModal({ visible, onClose, items = [], activeKey }) {
  return (
    <Modal visible={!!visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.55)",
          padding: 16,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Pressable onPress={() => {}} style={{ width: "100%", alignItems: "center" }}>
          <ModalCard>
            <Text style={{ color: "#fff", fontWeight: "900", fontSize: 16, textAlign: "left" }}>
              Menu
            </Text>

            <View style={{ marginTop: 10 }}>
              {items.map((it) => (
                <Pressable
                  key={it.key}
                  onPress={it.onPress}
                  style={{
                    paddingVertical: 12,
                    paddingHorizontal: 12,
                    borderRadius: 12,
                    backgroundColor: activeKey === it.key ? "#1e293b" : "transparent",
                    borderWidth: 1,
                    borderColor: activeKey === it.key ? C.border : "transparent",
                    marginBottom: 8,
                  }}
                >
                  <Text style={{ color: C.text, fontWeight: "800", textAlign: "left" }}>
                    {String(it.label).replace("\n", " ")}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={{ flexDirection: "row", gap: 10, marginTop: 6, justifyContent: "flex-end" }}>
              <SecondaryButton title="Fechar" onPress={onClose} style={{ minWidth: 140 }} />
            </View>
          </ModalCard>
        </Pressable>
      </Pressable>
    </Modal>
  );
}