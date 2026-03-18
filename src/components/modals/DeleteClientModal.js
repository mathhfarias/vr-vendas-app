// src/components/modals/DeleteClientModal.js
import React from "react";
import ConfirmModal from "./ConfirmModal";

export default function DeleteClientModal({
  visible,
  onClose,
  onConfirm,
  clientName,
  linkedSalesCount,
}) {
  return (
    <ConfirmModal
      visible={visible}
      onClose={onClose}
      onConfirm={onConfirm}
      title="Excluir cliente"
      message={`Tem certeza que deseja excluir ${clientName}?`}
      detailLine={`Vendas vinculadas: ${linkedSalesCount}`}
      confirmText="Excluir"
      cancelText="Cancelar"
      variant="danger"
    />
  );
}