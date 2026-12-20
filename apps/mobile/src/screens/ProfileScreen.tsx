import React from "react";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";
import {
  CheckCircle2,
  Download,
  Languages,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sliders,
  Sun,
  UserCheck,
} from "lucide-react-native";
import { PERMISSION_DESCRIPTIONS } from "@mahaexam/shared";
import { useApp } from "../context/AppContext";
import { AnimatedLiveBadge, ClayButton, ClayCard } from "../components/ClayUI";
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
    permissions,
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

  const effectivePerms = permissions.length > 0 ? permissions : [];

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 14 }}>
      {/* User Identity & Role Badge */}
      <ClayCard>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <View
            style={{
              width: 58,
              height: 58,
              borderRadius: 20,
              backgroundColor: palette.primary,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: "#FFFFFF", fontSize: 24, fontWeight: "900" }}>
              {(user?.name || "U")[0].toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 18, fontWeight: "900", color: palette.foreground }}>
              {user?.name || "Aspirant"}
            </Text>
            <Text style={{ fontSize: 13, color: palette.mutedForeground }}>
              {user?.email || user?.phone || "Authenticated User"}
            </Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 6 }}>
              <AnimatedLiveBadge
                label={user?.role || "STUDENT"}
                color={user?.role === "SUPER_ADMIN" ? palette.secondary : palette.primary}
              />
            </View>
          </View>
        </View>

        {user?.role === "SUPER_ADMIN" ? (
          <ClayButton
            title={isMarathi ? "सुपर अ‍ॅडमिन कन्सोल उघडा" : "Open Super Admin Console"}
            icon={<ShieldCheck size={18} color="#FFFFFF" />}
            color={palette.secondary}
            onPress={() => setActiveTab("admin")}
            style={{ marginTop: 14 }}
          />
        ) : null}
      </ClayCard>

      {/* Auto-Update Card */}
      <ClayCard>
        <View
          style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Download size={20} color={palette.primary} />
            <Text style={{ fontSize: 16, fontWeight: "800", color: palette.foreground }}>
              {isMarathi ? "अ‍ॅप ऑटो-अपडेट (Auto Update)" : "In-App Auto Update"}
            </Text>
          </View>
          <Text style={{ fontSize: 12, fontWeight: "800", color: palette.mutedForeground }}>
            v{installedVersion.versionName} (#{installedVersion.versionCode})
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
              ? "OTA (Expo Updates) व नेटिव्ह APK ऑटो-अपडेट प्रणाली सक्रिय आहे."
              : "OTA updates and native APK release auto-updater are active."}
        </Text>

        {updateError ? (
          <Text style={{ fontSize: 12, color: palette.danger, marginTop: 6, fontWeight: "700" }}>
            {updateError}
          </Text>
        ) : null}

        {downloadProgress !== null ? (
          <View style={{ marginTop: 12, gap: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: "800", color: palette.primary }}>
              {isMarathi
                ? `डाउनलोड होत आहे: ${downloadProgress}%`
                : `Downloading APK: ${downloadProgress}%`}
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
                    : "Check for Updates"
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

      {/* RBAC Roles & Permissions Card */}
      <ClayCard>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <UserCheck size={20} color={palette.primary} />
          <Text style={{ fontSize: 16, fontWeight: "800", color: palette.foreground }}>
            {isMarathi ? "भूमिका व परवानग्या (RBAC Permissions)" : "Active Role & Permissions"}
          </Text>
        </View>
        <View style={{ gap: 8 }}>
          {Object.entries(PERMISSION_DESCRIPTIONS).map(([permKey, desc]) => {
            const granted = user?.role === "SUPER_ADMIN" || effectivePerms.includes(permKey);
            return (
              <View
                key={permKey}
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                  backgroundColor: granted ? `${palette.success}12` : palette.muted,
                  paddingHorizontal: 12,
                  paddingVertical: 9,
                  borderRadius: 12,
                }}
              >
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: granted ? palette.foreground : palette.mutedForeground,
                    }}
                  >
                    {isMarathi ? desc.mr : desc.en}
                  </Text>
                  <Text style={{ fontSize: 11, color: palette.mutedForeground }}>{permKey}</Text>
                </View>
                <CheckCircle2
                  size={18}
                  color={granted ? palette.success : palette.mutedForeground}
                />
              </View>
            );
          })}
        </View>
      </ClayCard>

      {/* Preferences: Language, Theme, Reduced Motion */}
      <ClayCard>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 }}>
          <Sliders size={20} color={palette.primary} />
          <Text style={{ fontSize: 16, fontWeight: "800", color: palette.foreground }}>
            {isMarathi ? "अ‍ॅप सेटिंग्ज व सुलभता" : "Appearance & Accessibility"}
          </Text>
        </View>

        <Text
          style={{ fontSize: 13, fontWeight: "700", color: palette.foreground, marginBottom: 8 }}
        >
          {isMarathi ? "भाषा निवडा (Language)" : "App Language"}
        </Text>
        <View style={{ flexDirection: "row", gap: 8, marginBottom: 14 }}>
          {[
            { code: "mr" as const, label: "मराठी (Marathi)" },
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
                  borderRadius: 13,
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
                    fontWeight: "800",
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
          {isMarathi ? "थीम (Theme Mode)" : "Theme Mode"}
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
                  borderRadius: 13,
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
                    fontWeight: "800",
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
            paddingTop: 6,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: palette.foreground }}>
              {isMarathi ? "कमी अ‍ॅनिमेशन (Reduced Motion)" : "Reduced Motion"}
            </Text>
            <Text style={{ fontSize: 12, color: palette.mutedForeground }}>
              {isMarathi
                ? "सुलभतेसाठी स्प्रिंग अ‍ॅनिमेशन बंद करा"
                : "Disable spring transitions for accessibility"}
            </Text>
          </View>
          <Switch value={reducedMotion} onValueChange={setReducedMotion} />
        </View>
      </ClayCard>

      <ClayButton
        title={isMarathi ? "बाहेर पडा (Logout)" : "Sign Out"}
        icon={<LogOut size={18} color="#FFFFFF" />}
        color={palette.danger}
        onPress={logout}
      />
    </ScrollView>
  );
}
