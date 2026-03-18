// src/app.js
import React, { useEffect, useMemo, useState } from "react";
import {
  AppState,
  KeyboardAvoidingView,
  Modal,
  Platform,
  SafeAreaView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { UI, TABS } from "./constants/appConstants";

import AuthScreen from "./screens/AuthScreen";

import CadastroTab from "./screens/tabs/CadastroTab";
import ClientesTab from "./screens/tabs/ClientesTab";
import ResumoTab from "./screens/tabs/ResumoTab";
import VendasTab from "./screens/tabs/VendasTab";
import CalendarioRecebiveisTab from "./screens/tabs/CalendarioRecebiveisTab";

import { useAuthSession } from "./hooks/useAuthSession";
import { useSales } from "./hooks/useSales";
import { useClients } from "./hooks/useClients";

import Toast from "./components/ui/Toast";
import MenuModal from "./components/modals/MenuModal";

const centsToMoneyStr = (cents) =>
  ((cents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export default function App() {
  const [tab, setTab] = useState("cadastro");
  const [menuOpen, setMenuOpen] = useState(false);

  // Toast simples
  const [toast, setToast] = useState({ visible: false, message: "", type: "info" });
  const showToast = (message, type = "info", ms = 2200) => {
    setToast({ visible: true, message, type });
    setTimeout(() => setToast((t) => ({ ...t, visible: false })), ms);
  };

  // Auth
  const { authChecked, user, role, logout } = useAuthSession();

  // Dados
  const salesApi = useSales(user?.id);
  const clientsApi = useClients(user?.id, salesApi.sales);

  // Auto refresh
  useEffect(() => {
    if (!user?.id) return;

    let mounted = true;

    (async () => {
      await salesApi.restoreSalesCache?.();
      await clientsApi.restoreClientsCache?.();
      await salesApi.loadSalesFromSupabase?.();
      await clientsApi.loadClientsFromSupabase?.();
    })();

    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        salesApi.loadSalesFromSupabase?.();
        clientsApi.loadClientsFromSupabase?.();
      }
    });

    const interval = setInterval(() => {
      if (!mounted) return;
      salesApi.loadSalesFromSupabase?.();
      clientsApi.loadClientsFromSupabase?.();
    }, 20000);

    return () => {
      mounted = false;
      sub?.remove?.();
      clearInterval(interval);
    };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Pendentes (topo)
  const pendingSalesCount = useMemo(() => salesApi.sales.filter((s) => !s.paid).length, [salesApi.sales]);

  const pendingSalesAmountCents = useMemo(() => {
    let total = 0;
    for (const s of salesApi.sales) {
      if (s.paid) continue;
      const face = s.faceCents || 0;
      const fee = Math.round(face * (s.salePct || 0));
      total += Math.max(0, face - fee);
    }
    return total;
  }, [salesApi.sales]);

  // Gate auth
  if (!authChecked) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: UI.bg, justifyContent: "center", alignItems: "center" }}>
        <Text style={{ color: UI.textMuted }}>Carregando...</Text>
      </SafeAreaView>
    );
  }

  if (!user) return <AuthScreen />;

  const CurrentTab = useMemo(() => {
    switch (tab) {
      case "cadastro":
        return <CadastroTab role={role} salesApi={salesApi} clientsApi={clientsApi} setTab={setTab} showToast={showToast} />;
      case "resumo":
        return <ResumoTab role={role} salesApi={salesApi} clientsApi={clientsApi} showToast={showToast} />;
      case "cal_recebiveis":
        return <CalendarioRecebiveisTab salesApi={salesApi} />;
      case "vendas":
        return <VendasTab role={role} salesApi={salesApi} clientsApi={clientsApi} showToast={showToast} />;
      case "clientes":
      default:
        return <ClientesTab role={role} salesApi={salesApi} clientsApi={clientsApi} showToast={showToast} />;
    }
  }, [tab, role, salesApi, clientsApi]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: UI.bg }}>
      <Toast visible={toast.visible} message={toast.message} type={toast.type} />

      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        {/* Top bar (mais app-like) */}
        <View
          style={{
            paddingHorizontal: 12,
            paddingTop: 10,
            paddingBottom: 10,
            borderBottomWidth: 1,
            borderBottomColor: UI.border,
            backgroundColor: UI.panelAlt,
            gap: 10,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <TouchableOpacity
              onPress={() => setMenuOpen(true)}
              style={{
                paddingVertical: 8,
                paddingHorizontal: 12,
                backgroundColor: UI.bg2,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: UI.border,
              }}
            >
              <Text style={{ color: UI.text, fontWeight: "900" }}>☰</Text>
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              <Text style={{ color: UI.text, fontWeight: "900", textAlign: "left", fontSize: 16 }}>VR Vendas</Text>
              <Text style={{ color: UI.textDim, fontSize: 12, textAlign: "left" }}>
                {user.email || "—"} • {role === "admin" ? "ADMIN" : "USER"}
              </Text>
            </View>

            <View style={{ flexDirection: "row", gap: 10 }}>
              <TouchableOpacity
                onPress={() => {
                  salesApi.loadSalesFromSupabase?.();
                  clientsApi.loadClientsFromSupabase?.();
                  showToast("Atualizando...", "info", 1200);
                }}
                style={{
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  backgroundColor: UI.bg2,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: UI.border,
                }}
              >
                <Text style={{ color: UI.text, fontWeight: "900" }}>Atualizar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  logout?.();
                  salesApi.clearSalesLocal?.();
                  clientsApi.clearClientsLocal?.();
                }}
                style={{
                  paddingVertical: 8,
                  paddingHorizontal: 12,
                  backgroundColor: UI.danger,
                  borderRadius: 12,
                }}
              >
                <Text style={{ color: "#fff", fontWeight: "900" }}>Sair</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Pendentes topo */}
          <View
            style={{
              backgroundColor: "#2a1405",
              borderWidth: 1,
              borderColor: UI.warning,
              borderRadius: 12,
              paddingHorizontal: 10,
              paddingVertical: 8,
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 10,
            }}
          >
            <Text style={{ color: "#fde68a", fontWeight: "900", textAlign: "left", flex: 1 }}>
              Pendentes: {pendingSalesCount} venda(s)
            </Text>
            <Text style={{ color: "#fff", fontWeight: "900", textAlign: "right" }}>
              {centsToMoneyStr(pendingSalesAmountCents)}
            </Text>
          </View>
        </View>

        {/* Tabs (app-like: ícone + label curto) */}
        <View
          style={{
            flexDirection: "row",
            paddingHorizontal: 10,
            paddingVertical: 8,
            gap: 8,
            backgroundColor: UI.panelAlt,
            borderBottomWidth: 1,
            borderBottomColor: UI.border,
          }}
        >
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                onPress={() => setTab(t.key)}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  borderRadius: 14,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: active ? "#1e293b" : UI.bg2,
                  borderWidth: 1,
                  borderColor: active ? UI.borderSoft : UI.border,
                }}
              >
                <Text style={{ color: active ? "#fff" : UI.textMuted, fontWeight: "900", fontSize: 14 }}>
                  {t.icon || "•"}
                </Text>
                <Text
                  numberOfLines={1}
                  style={{
                    color: active ? "#fff" : UI.text,
                    fontWeight: active ? "900" : "700",
                    textAlign: "center",
                    fontSize: 11,
                    marginTop: 2,
                  }}
                >
                  {t.shortLabel || t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Conteúdo */}
        {CurrentTab}

        {/* Menu hambúrguer */}
        <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
          <MenuModal
            visible={menuOpen}
            onClose={() => setMenuOpen(false)}
            activeKey={tab}
            items={TABS.map((t) => ({
              key: t.key,
              label: t.label, // menu usa label completo
              onPress: () => {
                setTab(t.key);
                setMenuOpen(false);
              },
            }))}
          />
        </Modal>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}