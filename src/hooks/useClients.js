// src/hooks/useClients.js
import { useCallback, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../services/supabase";
import {
  CLIENTS_TABLE,
  STORAGE_CLIENTS_CACHE_PREFIX,
  PROVIDERS,
  providerRetention,
} from "../constants/appConstants";

/** recalcula totalSold / toPay / transferred a partir das vendas */
function recalcClientAggregates(clientsArr, salesArr) {
  const byId = new Map();
  (clientsArr || []).forEach((c) => {
    byId.set(c.id, { ...c, totalSoldCents: 0, toPayCents: 0, transferredCents: 0 });
  });

  (salesArr || []).forEach((s) => {
    if (!s?.clientId) return;
    const c = byId.get(s.clientId);
    if (!c) return;

    const faceCents = s.faceCents || 0;
    const feeCents = Math.round(faceCents * (s.salePct || 0));
    const payoutCents = Math.max(0, faceCents - feeCents);

    c.totalSoldCents += faceCents;

    if (s.paid) c.transferredCents += s.paidAmountCents || 0;
    else c.toPayCents += payoutCents;

    byId.set(c.id, c);
  });

  return Array.from(byId.values());
}

const mapRowToClient = (r) => ({
  id: r.id,
  createdBy: r.created_by,
  name: r.name || "",
  phone: r.phone || "",
  cpf: r.cpf || "",
  pixType: r.pix_type || "cpf",
  pixKey: r.pix_key || "",
  defaultProviderId: r.default_provider_id || PROVIDERS[0].id,
  createdAt: r.created_at || new Date().toISOString(),
  totalSoldCents: 0,
  toPayCents: 0,
  transferredCents: 0,
  pendingSync: false,
});

export function useClients(userId, sales) {
  const [clients, setClients] = useState([]);
  const [loadingClients, setLoadingClients] = useState(false);

  const clientsCacheKey = useMemo(
    () => (userId ? `${STORAGE_CLIENTS_CACHE_PREFIX}${userId}` : null),
    [userId]
  );

  const persistClientsCache = useCallback(
    async (arr) => {
      setClients(arr);
      try {
        if (clientsCacheKey) await AsyncStorage.setItem(clientsCacheKey, JSON.stringify(arr));
      } catch {}
    },
    [clientsCacheKey]
  );

  const restoreClientsCache = useCallback(async () => {
    try {
      if (!clientsCacheKey) return;
      const raw = await AsyncStorage.getItem(clientsCacheKey);
      const loaded = raw ? JSON.parse(raw) : [];
      setClients(recalcClientAggregates(loaded, sales || []));
    } catch {}
  }, [clientsCacheKey, sales]);

  const upsertClientSupabase = useCallback(
    async (client) => {
      if (!userId) return;

      const row = {
        id: client.id,
        created_by: userId,
        name: client.name,
        phone: client.phone || "",
        cpf: client.cpf || "",
        pix_type: client.pixType || "cpf",
        pix_key: client.pixKey || "",
        default_provider_id: client.defaultProviderId || PROVIDERS[0].id,
        created_at: client.createdAt || new Date().toISOString(),
      };

      const { error } = await supabase.from(CLIENTS_TABLE).upsert([row], { onConflict: "id" });
      if (error) throw error;
    },
    [userId]
  );

  const loadClientsFromSupabase = useCallback(async () => {
    if (!userId) return;
    setLoadingClients(true);

    try {
      const { data, error } = await supabase
        .from(CLIENTS_TABLE)
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      const remote = (data || []).map(mapRowToClient);

      let local = [];
      try {
        const raw = clientsCacheKey ? await AsyncStorage.getItem(clientsCacheKey) : null;
        local = raw ? JSON.parse(raw) : [];
      } catch {}

      const remoteMap = new Map(remote.map((c) => [c.id, c]));
      const localMap = new Map((local || []).map((c) => [c.id, c]));

      for (const [id, lc] of localMap.entries()) {
        if (!remoteMap.has(id)) {
          try {
            await upsertClientSupabase(lc);
            remoteMap.set(id, { ...lc, pendingSync: false });
          } catch {
            remoteMap.set(id, { ...lc, pendingSync: true });
          }
        } else if (lc?.pendingSync) {
          try {
            await upsertClientSupabase(lc);
            remoteMap.set(id, { ...remoteMap.get(id), pendingSync: false });
          } catch {
            remoteMap.set(id, { ...remoteMap.get(id), pendingSync: true });
          }
        }
      }

      const merged = Array.from(remoteMap.values());
      const recalced = recalcClientAggregates(merged, sales || []);
      await persistClientsCache(recalced);
    } catch (e) {
      console.log("loadClientsFromSupabase:", e?.message || e);
    } finally {
      setLoadingClients(false);
    }
  }, [userId, clientsCacheKey, upsertClientSupabase, sales, persistClientsCache]);

  const forceSyncClients = useCallback(async () => {
    if (!userId) return { ok: false, message: "Usuário não autenticado." };

    const base = [...clients];
    let changed = false;

    for (const c of base) {
      if (c?.pendingSync) {
        try {
          await upsertClientSupabase(c);
          c.pendingSync = false;
          changed = true;
        } catch {}
      }
    }

    if (changed) await persistClientsCache(recalcClientAggregates(base, sales || []));
    await loadClientsFromSupabase();

    return { ok: true, message: "Sincronização de clientes concluída." };
  }, [userId, clients, upsertClientSupabase, persistClientsCache, sales, loadClientsFromSupabase]);

  const clearClientsLocal = useCallback(() => setClients([]), []);

  return {
    clients,
    setClients,
    loadingClients,
    persistClientsCache,
    restoreClientsCache,
    upsertClientSupabase,
    loadClientsFromSupabase,
    forceSyncClients,
    clearClientsLocal,
  };
}