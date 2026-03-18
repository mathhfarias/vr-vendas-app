import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  Text,
  View,
} from "react-native";

import { supabase } from "../services/supabase";
import { APP_COLORS } from "../constants/appConstants";

import { LabeledInput } from "../components/ui/Inputs";
import { PrimaryButton, SecondaryButton } from "../components/ui/Buttons"; 

export default function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [loading, setLoading] = useState(false);

  const hasSupabaseEnv = useMemo(() => {
    const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    return !!url && !!key;
  }, []);

  const doLogin = async () => {
    const e = normalizeEmail(email);
    if (!hasSupabaseEnv) {
      return Alert.alert("Configuração faltando", "Defina EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY.");
    }
    if (!e) return Alert.alert("Atenção", "Informe o e-mail.");
    if (!pass) return Alert.alert("Atenção", "Informe a senha.");

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: e,
      password: pass,
    });
    setLoading(false);

    if (error) return Alert.alert("Erro", error.message);
  };

  const doSignup = async () => {
    const e = normalizeEmail(email);
    if (!hasSupabaseEnv) {
      return Alert.alert("Configuração faltando", "Defina EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY.");
    }
    if (!e) return Alert.alert("Atenção", "Informe o e-mail.");
    if (!pass || pass.length < 6) {
      return Alert.alert("Atenção", "Senha deve ter ao menos 6 caracteres.");
    }
    if (pass !== pass2) {
      return Alert.alert("Atenção", "As senhas não conferem.");
    }

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: e,
      password: pass,
    });
    setLoading(false);

    if (error) return Alert.alert("Erro", error.message);

    try {
      const uid = data?.user?.id;
      if (uid) {
        await supabase.from(PROFILE_TABLE).insert([{ id: uid, role: "user" }]);
      }
    } catch {}

    Alert.alert(
      "Conta criada",
      "Se o Supabase exigir confirmação por e-mail, confirme e depois faça login."
    );

    setMode("login");
    setPass("");
    setPass2("");
  };

  const doResetPassword = async () => {
    const e = normalizeEmail(email);
    if (!hasSupabaseEnv) return Alert.alert("Configuração faltando", "Defina EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY.");
    if (!e) return Alert.alert("Atenção", "Digite seu e-mail para recuperar a senha.");

    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(e);
    setLoading(false);

    if (error) return Alert.alert("Erro", error.message);
    Alert.alert("Enviado", "Se o e-mail existir, você receberá as instruções de recuperação.");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 18 }}>
          <View
            style={{
              backgroundColor: COLORS.surface2,
              borderWidth: 1,
              borderColor: COLORS.border,
              borderRadius: 18,
              padding: 16,
            }}
          >
            <Text style={{ color: "#fff", fontSize: 22, fontWeight: "800" }}>VR Vendas</Text>
            <Text style={{ color: COLORS.muted, marginTop: 4 }}>
              {mode === "login" ? "Entre com e-mail e senha" : "Crie sua conta"}
            </Text>

              <Text
                style={{
                  color: COLORS.muted,
                  marginTop: 6,
                  fontSize: 14,
                  textAlign: "center",
                  lineHeight: 20,
                  maxWidth: 260,
                }}
              >
                {mode === "login"
                  ? "Entre com seu e-mail e senha para acessar sua conta"
                  : "Crie sua conta e comece a usar a plataforma"}
              </Text>
            </View>

            <View style={{ gap: 4 }}>
              <LabeledInput
                label="E-mail"
                value={email}
                onChangeText={setEmail}
                placeholder="seuemail@dominio.com"
                keyboardType={Platform.OS === "web" ? "default" : "email-address"}
                autoCapitalize="none"
              />

              <LabeledInput
                label="Senha"
                value={pass}
                onChangeText={setPass}
                placeholder="••••••••"
                keyboardType="default"
                autoCapitalize="none"
                secure
              />

              {mode === "signup" && (
                <LabeledInput
                  label="Confirmar senha"
                  value={pass2}
                  onChangeText={setPass2}
                  placeholder="••••••••"
                  keyboardType="default"
                  autoCapitalize="none"
                  secure
                />
              )}
            </View>

            <View style={{ marginTop: 18 }}>
              {mode === "login" ? (
                <PrimaryButton
                  title={loading ? "Entrando..." : "Entrar"}
                  onPress={doLogin}
                  disabled={loading}
                />
              ) : (
                <PrimaryButton
                  title={loading ? "Criando..." : "Criar conta"}
                  onPress={doSignup}
                  disabled={loading}
                />
              )}
            </View>

            {mode === "login" && (
              <TouchableOpacity onPress={doResetPassword} style={{ marginTop: 10, alignSelf: "flex-start" }}>
                <Text style={{ color: UI.info, fontWeight: "700", textAlign: "left" }}>Esqueci minha senha</Text>
              </TouchableOpacity>
            )}

            <View style={{ marginTop: 12 }}>
              <SecondaryButton
                title={mode === "login" ? "Criar conta" : "Já tenho conta"}
                onPress={() => {
                  setMode((m) => (m === "login" ? "signup" : "login"));
                  setPass("");
                  setPass2("");
                }}
              />
            </View>

            <Text style={{ color: COLORS.dim, fontSize: 12, marginTop: 12 }}>
              Dica: se ficar “sem dados”, verifique as env vars do Supabase no deploy.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}