// src/components/modals/MarkPaidModal.js

import React, { useEffect, useState } from "react";
import { Alert, Modal, Pressable, Text, View } from "react-native";
import { APP_COLORS } from "../../constants/appConstants";
import Input, { MoneyInput } from "../ui/Inputs";
import { PrimaryButton, SecondaryButton } from "../ui/Buttons";

export default function MarkPaidModal({
  visible,
  onClose,
  onSubmit,
  initialAmount = 0,
}) {
  const [amount, setAmount] = useState(Number(initialAmount || 0));
  const [note, setNote] = useState("");

  useEffect(() => {
    if (visible) {
      setAmount(Number(initialAmount || 0));
      setNote("");
    }
  }, [visible, initialAmount]);

  async function handleSubmit() {
    if (!amount || Number(amount) <= 0) {
      Alert.alert("Atenção", "Informe um valor de pagamento válido.");
      return;
    }

    const payload = {
      amount: Number(amount),
      note: note?.trim?.() || "",
      paidAt: new Date().toISOString(),
    };

    try {
      await onSubmit?.(payload);
      onClose?.();
    } catch (e) {
      Alert.alert("Erro", e?.message || "Não foi possível registrar pagamento.");
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: APP_COLORS.overlay,
          justifyContent: "center",
          padding: 16,
        }}
      >
        <Pressable
          onPress={onClose}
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
            Registrar pagamento
          </Text>

          <Text style={{ color: APP_COLORS.textSoft, marginTop: 6, marginBottom: 10 }}>
            Informe o valor pago e uma observação opcional.
          </Text>

          <MoneyInput
            label="Valor pago"
            value={amount}
            onChangeValue={setAmount}
          />

          <Input
            label="Observação (opcional)"
            value={note}
            onChangeText={setNote}
            placeholder="Ex.: pago via PIX"
          />

          <View style={{ flexDirection: "row", gap: 8, marginTop: 6 }}>
            <SecondaryButton title="Cancelar" onPress={onClose} style={{ flex: 1 }} />
            <PrimaryButton title="Salvar" onPress={handleSubmit} style={{ flex: 1 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}