// src/components/modals/DeleteSaleModal.js
import React from "react";
import ConfirmModal from "./ConfirmModal";

export default function DeleteSaleModal({ visible, onClose, onConfirm, detailLine }) {
  return (
    <ConfirmModal
      visible={visible}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Excluir venda"
      message="Tem certeza que deseja excluir esta venda?"
      detailLine={detailLine}
      confirmText="Excluir"
      cancelText="Cancelar"
      variant="danger"
    />
  );
}