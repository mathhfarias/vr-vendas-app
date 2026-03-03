// src/utils/masks.js
import { normalizeEmail } from "./formatters";

export const maskCPF = (digits) => {
  const only = String(digits || "").replace(/\D/g, "").slice(0, 11);
  const a = only.slice(0, 3);
  const b = only.slice(3, 6);
  const c = only.slice(6, 9);
  const d = only.slice(9, 11);
  let out = "";
  if (a) out += a;
  if (b) out += (out ? "." : "") + b;
  if (c) out += (out ? "." : "") + c;
  if (d) out += (out ? "-" : "") + d;
  return out;
};

export const maskPhoneBR = (input) => {
  let only = String(input || "").replace(/\D/g, "");
  if (only.startsWith("55")) only = only.slice(2);
  only = only.slice(0, 11);

  const ddd = only.slice(0, 2);
  const local = only.slice(2);

  let formatted = "+55";
  formatted += " (";
  if (ddd.length > 0) {
    formatted += ddd;
    if (ddd.length === 2) formatted += ") ";
  }
  if (local.length > 0) {
    if (local.length <= 5) formatted += local;
    else formatted += `${local.slice(0, 5)}-${local.slice(5)}`;
  }
  return formatted;
};

export const maskCNPJ = (digits) => {
  const only = String(digits || "").replace(/\D/g, "").slice(0, 14);
  const a = only.slice(0, 2);
  const b = only.slice(2, 5);
  const c = only.slice(5, 8);
  const d = only.slice(8, 12);
  const e = only.slice(12, 14);
  let out = "";
  if (a) out += a;
  if (b) out += (out ? "." : "") + b;
  if (c) out += (out ? "." : "") + c;
  if (d) out += (out ? "/" : "") + d;
  if (e) out += (out ? "-" : "") + e;
  return out;
};

export const maskUUID = (input) => {
  const only = String(input || "").toLowerCase().replace(/[^0-9a-f]/g, "").slice(0, 32);
  const p1 = only.slice(0, 8);
  const p2 = only.slice(8, 12);
  const p3 = only.slice(12, 16);
  const p4 = only.slice(16, 20);
  const p5 = only.slice(20, 32);
  let out = p1;
  if (p2) out += "-" + p2;
  if (p3) out += "-" + p3;
  if (p4) out += "-" + p4;
  if (p5) out += "-" + p5;
  return out;
};

export const maskPixKeyByType = (pixType, value) => {
  const t = String(pixType || "cpf");
  if (t === "cpf") return maskCPF(value);
  if (t === "cnpj") return maskCNPJ(value);
  if (t === "phone") return maskPhoneBR(value);
  if (t === "email") return normalizeEmail(value);
  if (t === "random") return maskUUID(value);
  return String(value || "");
};

export const pixPlaceholder = (pixType) => {
  switch (pixType) {
    case "cpf":
      return "000.000.000-00";
    case "cnpj":
      return "00.000.000/0000-00";
    case "phone":
      return "+55 (11) 91234-5678";
    case "email":
      return "email@dominio.com";
    case "random":
      return "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx";
    default:
      return "Chave PIX";
  }
};

export const pixKeyboard = (pixType, platformOS) => {
  if (platformOS === "web") return "default";
  if (pixType === "phone") return "phone-pad";
  if (pixType === "email") return "email-address";
  if (pixType === "cpf" || pixType === "cnpj") return "numeric";
  return "default";
};