// src/components/modals/ConfirmModal.js
import React from "react";
import { Modal, Pressable, Text, View } from "react-native";
import { APP_COLORS } from "../../constants/appConstants";
import ModalCard from "../ui/ModalCard";
import { SecondaryButton, DangerButton, PrimaryButton } from "../ui/Buttons";

export default function ConfirmModal({
  visible,
  onClose,
  onConfirm,
  title = "Confirmar",
  message = "Tem certeza?",
  detailLine = "",
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  variant = "danger", // "danger" | "primary"
}) {
  const ConfirmBtn = variant === "primary" ? PrimaryButton : DangerButton;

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
        {/* container centralizado */}
        <Pressable onPress={() => {}} style={{ width: "100%", alignItems: "center" }}>
          <ModalCard>
            <Text style={{ color: "#fff", fontWeight: "900", fontSize: 16, textAlign: "left" }}>
              {title}
            </Text>

            <Text style={{ color: APP_COLORS.textSoft, marginTop: 8, lineHeight: 18, textAlign: "left" }}>
              {message}
            </Text>

            {!!detailLine && (
              <Text style={{ color: APP_COLORS.text, marginTop: 10, fontWeight: "900", textAlign: "left" }}>
                {detailLine}
              </Text>
            )}

            <View style={{ flexDirection: "row", gap: 10, marginTop: 16, justifyContent: "flex-end" }}>
              <SecondaryButton title={cancelText} onPress={onClose} style={{ minWidth: 120 }} />
              <ConfirmBtn title={confirmText} onPress={onConfirm} style={{ minWidth: 120 }} />
            </View>
          </ModalCard>
        </Pressable>
      </Pressable>
    </Modal>
  );
}