// src/components/modals/DeleteClientModal.js
import React from "react";
import { Modal, Pressable, Text, View } from "react-native";

import { PrimaryButton, SecondaryButton, DangerButton } from "../ui/Buttons";

export default function DeleteClientModal({
  visible,
  clientName,
  onConfirm,
  onClose,
}) {
  return (
    <Modal visible={!!visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        onPress={onClose}
        style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.45)", padding: 20, justifyContent: "center" }}
      >
        <Pressable
          onPress={() => {}}
          style={{ backgroundColor: "#0b1220", borderWidth: 1, borderColor: "#28334d", borderRadius: 16, padding: 16 }}
        >
          <Text style={{ color: "#dbe7ff", fontWeight: "800", fontSize: 16 }}>Excluir cliente</Text>

          <Text style={{ color: "#9fb3c8", marginTop: 8 }}>
            Tem certeza que deseja excluir{" "}
            <Text style={{ color: "#dbe7ff", fontWeight: "700" }}>{clientName || "este cliente"}</Text>? As vendas no
            Supabase não serão apagadas.
          </Text>

          <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
            <SecondaryButton title="Cancelar" onPress={onClose} />
            <DangerButton title="Excluir" onPress={onConfirm} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}