// src/components/modals/EditSaleModal.js
import React from "react";
import { Modal, Pressable, Text, TextInput, View } from "react-native";

import { PrimaryButton, SecondaryButton, DangerButton } from "../ui/Buttons";
import { MoneyInput, kb } from "../ui/Inputs";

export default function EditSaleModal({
  visible,
  editSale,
  setEditSale,
  onSave,
  onClose,
  pctStrToFloat,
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
          <Text style={{ color: "#dbe7ff", fontWeight: "800", fontSize: 16, marginBottom: 8 }}>
            Editar venda
          </Text>

          {editSale && (
            <>
              <MoneyInput
                label="VA (R$)"
                valueCents={editSale.vaCents || 0}
                onChangeCents={(c) => setEditSale({ ...editSale, vaCents: c })}
              />
              <MoneyInput
                label="VR (R$)"
                valueCents={editSale.vrCents || 0}
                onChangeCents={(c) => setEditSale({ ...editSale, vrCents: c })}
              />
              <MoneyInput
                label="Valor (Face) — fallback"
                valueCents={editSale.faceCents || 0}
                onChangeCents={(c) => setEditSale({ ...editSale, faceCents: c })}
              />

              <View style={{ marginTop: 10 }}>
                <Text style={{ color: "#9fb3c8", marginBottom: 6 }}>% de venda</Text>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: "#121a2a",
                    borderWidth: 1,
                    borderColor: "#1f2a44",
                    borderRadius: 10,
                    paddingHorizontal: 10,
                  }}
                >
                  <TextInput
                    value={String(Math.round(((editSale.salePct || 0) * 10000) / 100))}
                    onChangeText={(t) => setEditSale({ ...editSale, salePct: pctStrToFloat(t) })}
                    placeholder="ex.: 15"
                    placeholderTextColor="#5f6f86"
                    keyboardType={kb("numeric")}
                    blurOnSubmit={false}
                    onSubmitEditing={() => {}}
                    autoCorrect={false}
                    autoCapitalize="none"
                    onKeyPress={(e) => e.stopPropagation?.()}
                    enterKeyHint="done"
                    style={{ color: "#fff", flex: 1, paddingVertical: 10 }}
                  />
                  <Text style={{ color: "#9fb3c8" }}>%</Text>
                </View>
              </View>

              <View style={{ marginTop: 12, flexDirection: "row", gap: 10 }}>
                <PrimaryButton title="Salvar" onPress={onSave} />
                <SecondaryButton title="Cancelar" onPress={onClose} />
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}