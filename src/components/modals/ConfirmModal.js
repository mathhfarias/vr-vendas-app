// src/components/modals/ConfirmModal.js

import React from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { APP_COLORS } from "../../constants/appConstants";
import { DangerButton, SecondaryButton } from "../ui/Buttons";

export default function ConfirmModal({
  visible,
  title = "Confirmar",
  message = "Deseja continuar?",
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  onConfirm,
  onCancel,
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View
        style={{
          flex: 1,
          backgroundColor: APP_COLORS.overlay,
          justifyContent: "center",
          padding: 16,
        }}
      >
        <Pressable
          onPress={onCancel}
          style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
        />

        <View
          style={{
            backgroundColor: APP_COLORS.panel,
            borderWidth: 1,
            borderColor: APP_COLORS.border,
            borderRadius: 14,
            padding: 14,
          }}
        >
          <Text style={{ color: APP_COLORS.text, fontSize: 17, fontWeight: "800" }}>
            {title}
          </Text>

          <Text style={{ color: APP_COLORS.textSoft, marginTop: 8, lineHeight: 20 }}>
            {message}
          </Text>

          <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
            <SecondaryButton title={cancelText} onPress={onCancel} style={{ flex: 1 }} />
            <DangerButton title={confirmText} onPress={onConfirm} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}