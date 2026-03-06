function CalendarioRecebiveisTab() {
  // ===== helpers de UI (somente visual) =====
  const S = {
    page: { padding: 16, paddingBottom: 44 },
    headerWrap: {
      backgroundColor: UI.panelAlt,
      borderWidth: 1,
      borderColor: UI.border,
      borderRadius: 18,
      padding: 14,
      marginBottom: 12,
    },
    titleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
    title: { color: "#fff", fontSize: 18, fontWeight: "900", textAlign: "left" },
    subtitle: { color: UI.textDim, fontSize: 12, marginTop: 6, lineHeight: 16, textAlign: "left" },
    controlsRow: { flexDirection: "row", gap: 12, flexWrap: "wrap", marginTop: 12 },
    summaryGrid: { flexDirection: "row", gap: 12, marginTop: 12, flexWrap: "wrap" },

    metricCard: {
      flex: 1,
      minWidth: 160,
      backgroundColor: UI.panel,
      borderWidth: 1,
      borderColor: UI.border,
      borderRadius: 16,
      padding: 12,
      overflow: "hidden",
    },
    metricTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    metricLabel: { color: UI.textMuted, fontSize: 12, textAlign: "left" },
    metricValue: { color: "#fff", fontSize: 18, fontWeight: "900", marginTop: 6, textAlign: "left" },
    metricHint: { color: UI.textDim, fontSize: 11, marginTop: 6, textAlign: "left" },

    // group header (data)
    dayHeader: {
      marginTop: 14,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 16,
      backgroundColor: UI.bg2,
      borderWidth: 1,
      borderColor: UI.border,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    dayHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 10, flex: 1 },
    dayCircle: {
      width: 34,
      height: 34,
      borderRadius: 999,
      backgroundColor: UI.panel,
      borderWidth: 1,
      borderColor: UI.border,
      alignItems: "center",
      justifyContent: "center",
    },
    dayCircleText: { color: "#fff", fontWeight: "900" },
    dayTitle: { color: "#fff", fontWeight: "900", textAlign: "left" },
    dayMeta: { color: UI.textDim, fontSize: 12, marginTop: 2, textAlign: "left" },

    // item card
    itemCard: {
      marginTop: 10,
      backgroundColor: UI.panel,
      borderWidth: 1,
      borderColor: UI.border,
      borderRadius: 16,
      padding: 12,
    },
    itemTopRow: { flexDirection: "row", alignItems: "flex-start", justifyContent: "space-between", gap: 10 },
    itemTitle: { color: UI.text, fontWeight: "900", flex: 1, textAlign: "left" },
    chipsRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 8 },

    chip: (variant) => {
      const map = {
        info: { bg: "#0b2942", border: UI.info, text: "#e0f2fe" },
        warn: { bg: "#2a1405", border: UI.warning, text: "#fde68a" },
        ok: { bg: "#052e1b", border: UI.success, text: "#bbf7d0" },
        danger: { bg: "#3b0a0a", border: UI.danger, text: "#fecaca" },
        neutral: { bg: UI.bg2, border: UI.border, text: UI.text },
      };
      const p = map[variant] || map.neutral;
      return {
        paddingVertical: 5,
        paddingHorizontal: 10,
        borderRadius: 999,
        backgroundColor: p.bg,
        borderWidth: 1,
        borderColor: p.border,
      };
    },
    chipText: (variant) => {
      const map = {
        info: "#e0f2fe",
        warn: "#fde68a",
        ok: "#bbf7d0",
        danger: "#fecaca",
        neutral: UI.text,
      };
      return { color: map[variant] || UI.text, fontWeight: "900", fontSize: 12 };
    },

    miniGrid: { flexDirection: "row", gap: 10, flexWrap: "wrap", marginTop: 10 },
    miniCard: {
      flex: 1,
      minWidth: 150,
      backgroundColor: UI.bg2,
      borderWidth: 1,
      borderColor: UI.border,
      borderRadius: 14,
      padding: 10,
    },
    miniLabel: { color: UI.textMuted, fontSize: 12, textAlign: "left" },
    miniValue: { color: "#fff", fontWeight: "900", fontSize: 15, marginTop: 4, textAlign: "left" },

    foot: { color: UI.textDim, fontSize: 12, marginTop: 10, lineHeight: 16, textAlign: "left" },

    empty: { color: UI.textMuted, textAlign: "center", marginTop: 22 },
  };

  const getDaysLabel = (days) => {
    if (days === 0) return "Hoje";
    if (days === 1) return "Amanhã";
    return `Em ${days} dias`;
  };

  const getDueChipVariant = (dueISO) => {
    const today = startOfDay(new Date());
    const due = startOfDay(new Date(dueISO));
    const diff = Math.round((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diff < 0) return { variant: "danger", label: `Atrasado ${Math.abs(diff)}d` };
    if (diff === 0) return { variant: "warn", label: "Vence hoje" };
    if (diff <= 3) return { variant: "warn", label: getDaysLabel(diff) };
    if (diff <= 10) return { variant: "info", label: getDaysLabel(diff) };
    return { variant: "neutral", label: getDaysLabel(diff) };
  };

  const MetricCard = ({ label, value, emoji, hint }) => (
    <View style={S.metricCard}>
      <View style={S.metricTop}>
        <Text style={S.metricLabel}>{label}</Text>
        <Text style={{ color: UI.textDim, fontWeight: "900" }}>{emoji}</Text>
      </View>
      <Text style={S.metricValue}>{value}</Text>
      {!!hint && <Text style={S.metricHint}>{hint}</Text>}
    </View>
  );

  const Mini = ({ label, value }) => (
    <View style={S.miniCard}>
      <Text style={S.miniLabel}>{label}</Text>
      <Text style={S.miniValue}>{value}</Text>
    </View>
  );

  // ===== UI =====
  return (
    <ScrollView contentContainerStyle={S.page}>
      {/* Header + filtros */}
      <View style={S.headerWrap}>
        <View style={S.titleRow}>
          <Text style={S.title}>Calendário de Recebíveis</Text>
          <View style={[S.chip("neutral")]}>
            <Text style={S.chipText("neutral")}>
              {MONTHS[calMonth - 1]} / {calYear}
            </Text>
          </View>
        </View>

        <Text style={S.subtitle}>
          Regra: venda + 15 dias corridos, se cair em fim de semana ou feriado → próximo dia útil.
          {"\n"}“Vou receber” = Face - Retenção (3,6005%).
        </Text>

        <View style={S.controlsRow}>
          <Select
            label="Mês (recebimento)"
            value={calMonth}
            onChange={(v) => setCalMonth(Number(v))}
            options={Array.from({ length: 12 }, (_, i) => ({ label: MONTHS[i], value: i + 1 }))}
          />
          <Select
            label="Ano (recebimento)"
            value={calYear}
            onChange={(v) => setCalYear(Number(v))}
            options={availableYears
              .concat([now.getFullYear() + 1])
              .filter((v, i, a) => a.indexOf(v) === i)
              .sort((a, b) => b - a)
              .map((y) => ({ label: String(y), value: y }))}
          />
        </View>

        {/* Resumo do mês */}
        <View style={S.summaryGrid}>
          <MetricCard
            label="Vendi (Face)"
            value={centsToMoneyStr(receivablesTotals.soldFaceCents)}
            emoji="📈"
            hint="Volume total no mês de recebimento"
          />
          <MetricCard
            label="Vou receber"
            value={centsToMoneyStr(receivablesTotals.receiveCents)}
            emoji="💳"
            hint="Face - Retenção"
          />
        </View>

        <View style={S.summaryGrid}>
          <MetricCard
            label="Transferido ao cliente"
            value={centsToMoneyStr(receivablesTotals.transferClientCents)}
            emoji="🤝"
            hint="Face - % venda"
          />
          <MetricCard
            label="Lucro"
            value={centsToMoneyStr(receivablesTotals.profitCents)}
            emoji="🟢"
            hint="(% venda - retenção) * face"
          />
        </View>
      </View>

      {/* Lista */}
      {receivablesGroups.length === 0 ? (
        <Text style={S.empty}>Nenhum recebível previsto para este mês.</Text>
      ) : (
        receivablesGroups.map((grp) => {
          // pega o "dia" pro badge redondinho
          const dParts = grp.dateLabel.split("/");
          const dayNum = dParts?.[0] || "--";

          return (
            <View key={grp.dateLabel}>
              {/* Cabeçalho do dia */}
              <View style={S.dayHeader}>
                <View style={S.dayHeaderLeft}>
                  <View style={S.dayCircle}>
                    <Text style={S.dayCircleText}>{dayNum}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={S.dayTitle}>{grp.dateLabel}</Text>
                    <Text style={S.dayMeta}>{grp.items.length} item(ns)</Text>
                  </View>
                </View>

                <View style={[S.chip("neutral")]}>
                  <Text style={S.chipText("neutral")}>
                    {grp.items
                      .reduce((sum, it) => sum + (it.receiveCents || 0), 0)
                      .toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </Text>
                </View>
              </View>

              {/* Itens do dia */}
              {grp.items.map((r) => {
                const saleDate = new Date(r.dateISO);
                const dueDate = new Date(r.dueDateISO);

                const dueChip = getDueChipVariant(r.dueDateISO);
                const paidChip = r.paid
                  ? { variant: "ok", label: "Venda paga" }
                  : { variant: "neutral", label: "Venda pendente" };

                return (
                  <View key={r.id} style={S.itemCard}>
                    <View style={S.itemTopRow}>
                      <Text style={S.itemTitle}>
                        {(r.clientName ? r.clientName + " • " : "") + providerName(r.providerId)}
                      </Text>

                      <View style={[S.chip(dueChip.variant)]}>
                        <Text style={S.chipText(dueChip.variant)}>{dueChip.label}</Text>
                      </View>
                    </View>

                    <View style={S.chipsRow}>
                      <View style={[S.chip("neutral")]}>
                        <Text style={S.chipText("neutral")}>
                          Venda: {saleDate.toLocaleDateString("pt-BR")}
                        </Text>
                      </View>

                      <View style={[S.chip("neutral")]}>
                        <Text style={S.chipText("neutral")}>
                          Recebo: {dueDate.toLocaleDateString("pt-BR")}
                        </Text>
                      </View>

                      <View style={[S.chip(paidChip.variant)]}>
                        <Text style={S.chipText(paidChip.variant)}>{paidChip.label}</Text>
                      </View>
                    </View>

                    {/* Mini-cards (mais “app” e menos “tijolo”) */}
                    <View style={S.miniGrid}>
                      <Mini label="Vendi (Face)" value={centsToMoneyStr(r.faceCents)} />
                      <Mini label="Vou receber" value={centsToMoneyStr(r.receiveCents)} />
                    </View>

                    <View style={S.miniGrid}>
                      <Mini label="Transferido ao cliente" value={centsToMoneyStr(r.transferClientCents)} />
                      <Mini label="Lucro" value={centsToMoneyStr(r.profitCents)} />
                    </View>

                    <Text style={S.foot}>
                      % venda: {((r.salePct || 0) * 100).toFixed(2)}% • retenção:{" "}
                      {(providerRetention(r.providerId) * 100).toFixed(4)}%
                    </Text>
                  </View>
                );
              })}
            </View>
          );
        })
      )}
    </ScrollView>
  );
}