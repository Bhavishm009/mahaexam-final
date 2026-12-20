import React from "react";
import { Image, Text, View } from "react-native";
import { useApp } from "../context/AppContext";

const BRAND_ICON = require("../../assets/icon.png");

export function AppHeader({ children }: { children: React.ReactNode }) {
  const { palette } = useApp();
  return (
    <View
      style={{
        minHeight: 56,
        paddingHorizontal: 16,
        paddingVertical: 6,
        backgroundColor: palette.surface,
        borderBottomWidth: 1,
        borderColor: palette.border,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
      }}
    >
      {children}
    </View>
  );
}

export function BrandMark() {
  const { palette } = useApp();
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
      <Image
        source={BRAND_ICON}
        style={{ width: 32, height: 32, borderRadius: 9 }}
        resizeMode="cover"
      />
      <Text style={{ fontSize: 18, fontWeight: "800", color: palette.foreground }}>
        Maha<Text style={{ color: palette.secondary }}>Exam</Text>
      </Text>
    </View>
  );
}
