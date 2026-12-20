import React, { useEffect, useRef, useState } from "react";
import { BackHandler, Pressable, ScrollView, Text, View } from "react-native";
import WebView from "react-native-webview";
import type { AndroidWebViewProps } from "react-native-webview/lib/WebViewTypes";
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  ClipboardList,
  CreditCard,
  Database,
  FileText,
  Globe,
  Layers3,
  LayoutDashboard,
  Link,
  Settings,
  Trophy,
  User,
  UserCheck,
  Users,
  Wallet,
  ArrowLeft,
  ExternalLink,
} from "lucide-react-native";
import { portalNavigation, type PortalGroup } from "@mahaexam/shared";
import { useApp } from "../context/AppContext";
import { api } from "../services/api";
import { ClayCard } from "../components/ClayUI";

type PortalWebViewHandle = { goBack: () => void };
const PortalWebView = WebView as unknown as React.ComponentType<
  AndroidWebViewProps & React.RefAttributes<PortalWebViewHandle>
>;

const icons: Record<string, typeof LayoutDashboard> = {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  ClipboardList,
  CreditCard,
  Database,
  FileText,
  Globe,
  Layers3,
  LayoutDashboard,
  Link,
  Settings,
  Trophy,
  User,
  UserCheck,
  Users,
  Wallet,
};

export function PortalScreen() {
  const { user, palette, isMarathi } = useApp();
  const [page, setPage] = useState<{ href: string; labelEn: string; labelMr: string } | null>(null);
  const [canGoBack, setCanGoBack] = useState(false);
  const web = useRef<PortalWebViewHandle>(null);
  const group: PortalGroup =
    user?.role === "SUPER_ADMIN" || user?.role === "ADMIN"
      ? "admin"
      : user?.role === "COACHING_ADMIN" || user?.role === "TEACHER"
        ? "coaching"
        : "student";
  const items = portalNavigation[group].filter(
    (item) => item.href !== "/student/academies" || user?.hasAcademy || user?.organizationId,
  );

  useEffect(() => {
    if (!page) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (canGoBack) web.current?.goBack();
      else setPage(null);
      return true;
    });
    return () => sub.remove();
  }, [page, canGoBack]);

  if (page)
    return (
      <View style={{ flex: 1 }}>
        <Pressable
          onPress={() => setPage(null)}
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            padding: 12,
            backgroundColor: palette.surface,
          }}
        >
          <ArrowLeft size={19} color={palette.primary} />
          <Text style={{ flex: 1, fontWeight: "800", color: palette.foreground }}>
            {isMarathi ? page.labelMr : page.labelEn}
          </Text>
        </Pressable>
        <PortalWebView
          ref={web}
          source={{ uri: api.baseUrl.replace(/\/$/, "") + page.href }}
          onNavigationStateChange={(state) => setCanGoBack(state.canGoBack)}
          startInLoadingState
          renderLoading={() => (
            <View
              style={{
                position: "absolute",
                top: 12,
                alignSelf: "center",
                zIndex: 1,
                padding: 10,
                backgroundColor: palette.surface,
                borderRadius: 12,
              }}
            >
              <Text style={{ color: palette.foreground }}>
                {isMarathi ? "लोड होत आहे..." : "Loading..."}
              </Text>
            </View>
          )}
          style={{ flex: 1 }}
        />
      </View>
    );

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 12 }}>
      <Text style={{ color: palette.foreground, fontSize: 22, fontWeight: "900" }}>
        {isMarathi ? "पोर्टल पर्याय" : "Portal tools"}
      </Text>
      <Text style={{ color: palette.mutedForeground, fontSize: 14, lineHeight: 21 }}>
        {isMarathi
          ? "वेब पोर्टलमधील पर्याय उघडा. प्रथम वापरासाठी वेब पोर्टलमध्ये पुन्हा लॉगिन करावे लागू शकते."
          : "Open your web portal tools here. The web portal may ask you to sign in the first time."}
      </Text>
      {items.map((item) => {
        const Icon = icons[item.icon] || LayoutDashboard;
        return (
          <ClayCard
            key={item.href}
            padding={14}
            onPress={() => {
              setCanGoBack(false);
              setPage(item);
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 13,
                  backgroundColor: palette.primaryContainer,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Icon size={21} color={palette.primary} />
              </View>
              <Text style={{ flex: 1, fontSize: 16, fontWeight: "800", color: palette.foreground }}>
                {isMarathi ? item.labelMr : item.labelEn}
              </Text>
              <ExternalLink size={17} color={palette.mutedForeground} />
            </View>
          </ClayCard>
        );
      })}
    </ScrollView>
  );
}
