import React, { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { APP_COLORS, MONTHS } from "../../constants/appConstants";
import { currencyBR } from "../../utils/formatters"; 

export default function BarsChart({ data, title }) {
  const max = Math.max(1, ...(data || [0]));
  const [boxW, setBoxW] = useState(0);
  const [hover, setHover] = useState({ i: -1, x: 0, y: 0 });

  const chartHeight = 200;
  const padH = 16;
  const padV = 12;

  const innerW = Math.max(0, boxW - padH * 2);
  const cellW = innerW > 0 ? innerW / (data?.length || 12) : 0;
  const barW = Math.max(16, Math.min(40, cellW * 0.55));

  const showHover = (i, barH) => {
    const x = padH + i * cellW + cellW / 2;
    const y = padV + (chartHeight - barH);
    setHover({ i, x, y });
  };
  const hideHover = () => setHover({ i: -1, x: 0, y: 0 });

  return (
    <View style={{ marginTop: 16 }}>
      <Text style={{ color: COLORS.text, fontWeight: "700", marginBottom: 8 }}>{title}</Text>

      <View
        onLayout={(e) => setBoxW(e.nativeEvent.layout.width)}
        style={{
          position: "relative",
          width: "100%",
          borderWidth: 1,
          borderColor: COLORS.border,
          backgroundColor: COLORS.surface2,
          borderRadius: 12,
          paddingHorizontal: padH,
          paddingTop: padV,
          paddingBottom: padV,
          overflow: "visible",
        }}
      >
        <View style={{ flexDirection: "row", alignItems: "flex-end", height: chartHeight }}>
          {(data || []).map((v, i) => {
            const barH = Math.round((v / max) * (chartHeight - 18));
            return (
              <View key={i} style={{ width: cellW, alignItems: "center" }}>
                <Pressable
                  onHoverIn={() => showHover(i, barH)}
                  onHoverOut={hideHover}
                  onPressIn={() => showHover(i, barH)}
                  onPressOut={hideHover}
                  style={{
                    width: barW,
                    height: Math.max(2, barH),
                    backgroundColor: COLORS.primary,
                    borderTopLeftRadius: 6,
                    borderTopRightRadius: 6,
                  }}
                />
              </View>
            );
          })}
        </View>

        <View style={{ flexDirection: "row", marginTop: 8 }}>
          {MONTHS.map((m, i) => (
            <View key={m} style={{ width: cellW, alignItems: "center" }}>
              <Text style={{ color: COLORS.muted, fontSize: 12 }}>{m}</Text>
            </View>
          ))}
        </View>

        {hover.i >= 0 && (
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: Math.max(8, Math.min(boxW - 140, hover.x - 70)),
              top: Math.max(8, hover.y - 44),
              backgroundColor: COLORS.bg,
              borderColor: COLORS.border,
              borderWidth: 1,
              borderRadius: 8,
              paddingVertical: 6,
              paddingHorizontal: 10,
            }}
          >
            <Text style={{ color: COLORS.text, fontWeight: "700", fontSize: 12 }}>{MONTHS[hover.i]}</Text>
            <Text style={{ color: "#7ee787", fontWeight: "700" }}>{currencyBR(data[hover.i])}</Text>
          </View>
        )}
      </View>
    </View>
  );
}