import React from "react";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";
import {
  Briefcase,
  Download,
  Languages,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sun,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { ClayButton, ClayCard } from "../components/ClayUI";
import { RADIUS } from "../theme/tokens";

export function ProfileScreen() {
  const {
    palette,
    isMarathi,
    language,
    setLanguage,
    themeMode,
    setThemeMode,
    reducedMotion,
    setReducedMotion,
    user,
    installedVersion,
    updateManifest,
    checkingUpdate,
    downloadProgress,
    updateError,
    checkForUpdates,
    installAppUpdate,
    setActiveTab,
    logout,
  } = useApp();

  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const isStaff =
    user?.role === "SUPER_ADMIN" || user?.role === "ADMIN" || user?.role === "TEACHER";

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }}>
      {/* Clean User Card */}
      <ClayCard>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 18,
              backgroundColor: palette.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 22, fontWeight: "800" }}>
              {(user?.name || "U")[0].toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 18, fontWeight: "800", color: palette.foreground }}>
              {user?.name || "Candidate"}
            </Text>
            <Text style={{ fontSize: 13, color: palette.mutedForeground, marginTop: 2 }}>
              {user?.email || user?.phone || "MahaExam Account"}
            </Text>
            {isStaff ? (
              <View
                style={{
                  alignSelf: "flex-start",
                  marginTop: 6,
                  paddingHorizontal: 10,
                  paddingVertical: 3,
                  borderRadius: RADIUS.pill,
                  backgroundColor: palette.secondaryContainer,
                }}
              >
                <Text style={{ fontSize: 11, fontWeight: "700", color: palette.secondary }}>
                  {user?.role === "SUPER_ADMIN" ? "Super Admin" : user?.role}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {isSuperAdmin ? (
          <ClayButton
            title={isMarathi ? "अ‍ॅडमिन कन्सोल उघडा" : "Open Admin Console"}
            icon={<ShieldCheck size={18} color="#FFFFFF" />}
            color={palette.secondary}
            onPress={() => setActiveTab("admin")}
            style={{ marginTop: 14 }}
          />
        ) : null}
      </ClayCard>

      {/* Quick Shortcut to Govt Jobs & Guides */}
      <ClayCard onPress={() => setActiveTab("jobs")}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
          <View
            style={{
              width: 42,
              height: 42,
              borderRadius: 12,
              backgroundColor: palette.secondaryContainer,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Briefcase size={20} color={palette.secondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: "700", color: palette.foreground }}>
              {isMarathi ? "सरकारी भरती जाहिराती व लेख" : "Govt Job Alerts & Study Guides"}
            </Text>
            <Text style={{ fontSize: 12, color: palette.mutedForeground, marginTop: 2 }}>
              {isMarathi
                ? "ताज्या परीक्षा अधिसूचना व अभ्यास साहित्य पहा"
                : "Browse latest recruitment notices and exam prep guides"}
            </Text>
          </View>
        </View>
      </ClayCard>

      {/* Preferences: Language, Theme, Motion */}
      <ClayCard>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <Sliders size={19} color={palette.primary} />
          <Text style={{ fontSize: 16, fontWeight: "800", color: palette.foreground }}>
            {isMarathi ? "अ‍ॅप सेटिंग्ज" : "App Preferences"}
          </Text>
        </View>

        <Text
          style={{ fontSize: 13, fontWeight: "700", color: palette.foreground, marginBottom: 8 }}
        >
          {isMarathi ? "भाषा (Language)" : "Language"}
        </Text>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
          {[
            { code: "mr" as const, label: "मराठी" },
            { code: "en" as const, label: "English" },
          ].map((l) => {
            const active = language === l.code;
            return (
              <Pressable
                key={l.code}
                onPress={() => setLanguage(l.code)}
                style={{
                  flex: 1,
                  minHeight: 44,
                  borderRadius: 12,
                  backgroundColor: active ? palette.primary : palette.muted,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <Languages size={16} color={active ? "#fff" : palette.foreground} />
                <Text
                  style={{
                    fontWeight: "700",
                    fontSize: 13,
                    color: active ? "#fff" : palette.foreground,
                  }}
                >
                  {l.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text
          style={{ fontSize: 13, fontWeight: "700", color: palette.foreground, marginBottom: 8 }}
        >
          {isMarathi ? "थीम (Theme)" : "Theme"}
        </Text>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
          {[
            {
              mode: "LIGHT" as const,
              label: "Light",
              icon: <Sun size={15} color={themeMode === "LIGHT" ? "#fff" : palette.foreground} />,
            },
            {
              mode: "DARK" as const,
              label: "Dark",
              icon: <Moon size={15} color={themeMode === "DARK" ? "#fff" : palette.foreground} />,
            },
            { mode: "SYSTEM" as const, label: "Auto", icon: null },
          ].map((t) => {
            const active = themeMode === t.mode;
            return (
              <Pressable
                key={t.mode}
                onPress={() => setThemeMode(t.mode)}
                style={{
                  flex: 1,
                  minHeight: 44,
                  borderRadius: 12,
                  backgroundColor: active ? palette.primary : palette.muted,
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 5,
                }}
              >
                {t.icon}
                <Text
                  style={{
                    fontWeight: "700",
                    fontSize: 13,
                    color: active ? "#fff" : palette.foreground,
                  }}
                >
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View
          style={{
            flexDirection: "row",
            justifyContent: "space-between",
            alignItems: "center",
            paddingTop: 4,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: palette.foreground }}>
              {isMarathi ? "कमी अ‍ॅनिमेशन (Reduced Motion)" : "Reduced Motion"}
            </Text>
            <Text style={{ fontSize: 12, color: palette.mutedForeground }}>
              {isMarathi ? "अतिरिक्त हालचाल मर्यादित करा" : "Minimize interface transitions"}
            </Text>
          </View>
          <Switch value={reducedMotion} onValueChange={setReducedMotion} />
        </View>
      </ClayCard>

      {/* Clean App Updates Card */}
      <ClayCard>
        <View
          style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Download size={19} color={palette.primary} />
            <Text style={{ fontSize: 16, fontWeight: "800", color: palette.foreground }}>
              {isMarathi ? "अ‍ॅप अपडेट्स" : "App Updates"}
            </Text>
          </View>
          <Text style={{ fontSize: 12, fontWeight: "700", color: palette.mutedForeground }}>
            v{installedVersion.versionName}
          </Text>
        </View>

        <Text
          style={{ fontSize: 13, color: palette.mutedForeground, marginTop: 6, lineHeight: 19 }}
        >
          {updateManifest?.updateAvailable
            ? isMarathi
              ? updateManifest.releaseNotesMr || updateManifest.releaseNotes
              : updateManifest.releaseNotes
            : isMarathi
              ? "तुम्ही MahaExam ची नवीनतम आवृत्ती वापरत आहात."
              : "You are on the latest release of MahaExam."}
        </Text>

        {updateError ? (
          <Text style={{ fontSize: 12, color: palette.danger, marginTop: 6, fontWeight: "700" }}>
            {updateError}
          </Text>
        ) : null}

        {downloadProgress !== null ? (
          <View style={{ marginTop: 12, gap: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: palette.primary }}>
              {isMarathi
                ? `डाउनलोड होत आहे: ${downloadProgress}%`
                : `Downloading: ${downloadProgress}%`}
            </Text>
            <View
              style={{
                height: 8,
                backgroundColor: palette.muted,
                borderRadius: 999,
                overflow: "hidden",
              }}
            >
              <View
                style={{
                  width: `${downloadProgress}%`,
                  height: "100%",
                  backgroundColor: palette.primary,
                }}
              />
            </View>
          </View>
        ) : (
          <View style={{ flexDirection: "row", gap: 10, marginTop: 12 }}>
            <ClayButton
              title={
                checkingUpdate
                  ? isMarathi
                    ? "तपासत आहे..."
                    : "Checking..."
                  : isMarathi
                    ? "अपडेट तपासा"
                    : "Check Updates"
              }
              icon={<RefreshCw size={16} color="#FFFFFF" />}
              disabled={checkingUpdate}
              onPress={() => checkForUpdates(false)}
              style={{ flex: 1 }}
            />
            {updateManifest?.updateAvailable ? (
              <ClayButton
                title={isMarathi ? "अपडेट करा" : "Install Update"}
                color={palette.secondary}
                onPress={installAppUpdate}
                style={{ flex: 1 }}
              />
            ) : null}
          </View>
        )}
      </ClayCard>

      <ClayButton
        title={isMarathi ? "लॉगआउट करा (Sign Out)" : "Sign Out"}
        icon={<LogOut size={18} color="#FFFFFF" />}
        color={palette.danger}
        onPress={logout}
      />
    </ScrollView>
  );
}
