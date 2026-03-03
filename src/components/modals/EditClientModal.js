// src/components/modals/EditClientModal.js
import React from "react";
import { Modal, Pressable, ScrollView, Text, View } from "react-native";

import { PrimaryButton, SecondaryButton, DangerButton } from "../ui/Buttons";
import { CpfInput, LabeledInput, PhoneInput, PixKeyInput, kb } from "../ui/Inputs";
import Select from "../ui/Select";

export default function EditClientModal({
  visible,
  editCliName,
  setEditCliName,
  editCliPhone,
  setEditCliPhone,
  editCliCpf,
  setEditCliCpf,
  editCliPixType,
  setEditCliPixType,
  editCliPixKey,
  setEditCliPixKey,
  editCliProviderId,
  setEditCliProviderId,
  providers,
  onSave,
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
          style={{
            backgroundColor: "#0b1220",
            borderWidth: 1,
            borderColor: "#28334d",
            borderRadius: 16,
            padding: 16,
            maxHeight: "85%",
          }}
        >
          <ScrollView keyboardShouldPersistTaps="always">
            <Text style={{ color: "#dbe7ff", fontWeight: "800", fontSize: 16, marginBottom: 8 }}>
              Editar cliente
            </Text>

            <LabeledInput
              label="Nome completo"
              value={editCliName}
              onChangeText={setEditCliName}
              placeholder="ex.: Maria Silva"
              keyboardType={kb()}
              autoCapitalize="words"
            />

            <PhoneInput label="Telefone" value={editCliPhone} onChange={setEditCliPhone} />
            <CpfInput label="CPF" value={editCliCpf} onChange={setEditCliCpf} />

            <View style={{ marginTop: 10 }}>
              <Select
                label="Tipo de chave PIX"
                value={editCliPixType}
                onChange={(v) => setEditCliPixType(String(v))}
                options={[
                  { label: "CPF", value: "cpf" },
                  { label: "CNPJ", value: "cnpj" },
                  { label: "Telefone", value: "phone" },
                  { label: "E-mail", value: "email" },
                  { label: "Chave aleatória", value: "random" },
                ]}
              />
            </View>

            <PixKeyInput
              label="Chave PIX"
              pixType={editCliPixType}
              value={editCliPixKey}
              onChange={setEditCliPixKey}
            />

            <View style={{ marginTop: 10 }}>
              <Select
                label="Provedor padrão"
                value={editCliProviderId}
                onChange={(v) => setEditCliProviderId(String(v))}
                options={(providers || []).map((p) => ({ label: p.name, value: p.id }))}
              />
            </View>

            <View style={{ flexDirection: "row", gap: 10, marginTop: 16 }}>
              <PrimaryButton title="Salvar" onPress={onSave} />
              <SecondaryButton title="Cancelar" onPress={onClose} />
            </View>
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}