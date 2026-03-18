// src/hooks/useSales.js
import { useCallback, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { supabase } from "../services/supabase";
import { SALES_TABLE, STORAGE_SALES_CACHE_PREFIX } from "../constants/appConstants";

const mapRowToSale = (r) => ({
  id: r.id,
  createdBy: r.created_by,
  dateISO: r.date_at,
  clientId: r.client_id || null,
  clientName: r.client_name || "",
  providerId: r.provider_id,
  faceCents: r.face_cents,
  vaCents: r.va_cents || 0,
  vrCents: r.vr_cents || 0,
  salePct: Number(r.sale_pct),
  retentionPct: Number(r.retention_pct),
  paid: !!r.paid,
  paidAtISO: r.paid_at || null,
  paidAmountCents: r.paid_amount_cents ?? null,
  paidMethod: r.paid_method ?? null,
  paidNotes: r.paid_notes ?? null,
});

export function useSales(userId) {
  const [sales, setSales] = useState([]);
  const [loadingSales, setLoadingSales] = useState(false);

  const salesCacheKey = useMemo(
    () => (userId ? `${STORAGE_SALES_CACHE_PREFIX}${userId}` : null),
    [userId]
  );

  const restoreSalesCache = useCallback(async () => {
    try {
      if (!salesCacheKey) return;
      const raw = await AsyncStorage.getItem(salesCacheKey);
      if (raw) setSales(JSON.parse(raw));
    } catch {}
  }, [salesCacheKey]);

  const loadSalesFromSupabase = useCallback(async () => {
    if (!userId) return;
    setLoadingSales(true);

    try {
      const { data, error } = await supabase
        .from(SALES_TABLE)
        .select("*")
        .order("date_at", { ascending: false });

      if (error) throw error;

      const mapped = (data || []).map(mapRowToSale);
      setSales(mapped);

      try {
        if (salesCacheKey) await AsyncStorage.setItem(salesCacheKey, JSON.stringify(mapped));
      } catch {}
    } catch (e) {
      console.log("loadSalesFromSupabase:", e?.message || e);
    } finally {
      setLoadingSales(false);
    }
  }, [userId, salesCacheKey]);

  const clearSalesLocal = useCallback(() => setSales([]), []);

  return {
    sales,
    setSales,
    loadingSales,
    restoreSalesCache,
    loadSalesFromSupabase,
    clearSalesLocal,
  };
}