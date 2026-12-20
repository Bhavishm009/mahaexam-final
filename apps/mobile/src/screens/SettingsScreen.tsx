import React from "react";
import { Pressable, ScrollView, Switch, Text, View } from "react-native";
import { ChevronRight, Download } from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { ClayCard } from "../components/ClayUI";

export function SettingsScreen() {
  const {
    palette,
    isMarathi,
    language,
    setLanguage,
    themeMode,
    setThemeMode,
    reducedMotion,
    setReducedMotion,
    notifPermissionGranted,
    requestOsNotificationPermission,
    setActiveTab,
    user,
    biometricAvailable,
    biometricEnrolled,
    biometricPasskeyEmail,
    biometricAppLock,
    biometricBusy,
    enableBiometricPasskey,
    disableBiometricPasskey,
    toggleBiometricAppLock,
  } = useApp();
  const title = (en: string, mr: string) => (isMarathi ? mr : en);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 14 }}>
      <ClayCard>
        <Text style={{ color: palette.foreground, fontSize: 17, fontWeight: "800" }}>
          {title("Language", "भाषा")}
        </Text>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
          {(["mr", "en"] as const).map((v) => (
            <Pressable
              key={v}
              accessibilityRole="button"
              accessibilityState={{ selected: language === v }}
              onPress={() => setLanguage(v)}
              style={{
                flex: 1,
                padding: 12,
                borderRadius: 12,
                alignItems: "center",
                backgroundColor: language === v ? palette.primaryContainer : palette.background,
              }}
            >
              <Text
                style={{
                  color: language === v ? palette.primary : palette.foreground,
                  fontWeight: "700",
                }}
              >
                {v === "mr" ? "मराठी" : "English"}
              </Text>
            </Pressable>
          ))}
        </View>
      </ClayCard>
      <ClayCard>
        <Text style={{ color: palette.foreground, fontSize: 17, fontWeight: "800" }}>
          {title("Appearance", "थीम")}
        </Text>
        <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
          {(["LIGHT", "DARK", "SYSTEM"] as const).map((v) => (
            <Pressable
              key={v}
              accessibilityRole="button"
              accessibilityState={{ selected: themeMode === v }}
              onPress={() => setThemeMode(v)}
              style={{
                flex: 1,
                padding: 10,
                borderRadius: 12,
                alignItems: "center",
                backgroundColor: themeMode === v ? palette.primaryContainer : palette.background,
              }}
            >
              <Text
                style={{
                  color: themeMode === v ? palette.primary : palette.foreground,
                  fontWeight: "700",
                }}
              >
                {v === "LIGHT"
                  ? title("Light", "उजळ")
                  : v === "DARK"
                    ? title("Dark", "गडद")
                    : title("System", "स्वयंचलित")}
              </Text>
            </Pressable>
          ))}
        </View>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: 14,
          }}
        >
          <Text style={{ color: palette.foreground, fontWeight: "700" }}>
            {title("Reduce motion", "कमी अ‍ॅनिमेशन")}
          </Text>
          <Switch value={reducedMotion} onValueChange={setReducedMotion} />
        </View>
      </ClayCard>
      <ClayCard>
        <Text style={{ color: palette.foreground, fontSize: 17, fontWeight: "800" }}>
          {title("Notifications", "सूचना")}
        </Text>
        <Text style={{ color: palette.mutedForeground, marginVertical: 8 }}>
          {notifPermissionGranted
            ? title("Device notifications enabled", "सूचना सुरू आहेत")
            : title("Device notifications are disabled", "सूचना बंद आहेत")}
        </Text>
        {!notifPermissionGranted && (
          <Pressable
            onPress={() => void requestOsNotificationPermission()}
            style={{ minHeight: 44, justifyContent: "center" }}
          >
            <Text style={{ color: palette.primary, fontWeight: "800" }}>
              {title("Enable notifications", "सूचना सुरू करा")}
            </Text>
          </Pressable>
        )}
      </ClayCard>
      {biometricAvailable && user ? (
        <ClayCard>
          <Text style={{ color: palette.foreground, fontSize: 17, fontWeight: "800" }}>
            {title("Biometric & Passkey Security", "बायोमेट्रिक आणि पासकी सुरक्षा")}
          </Text>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 12,
            }}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: palette.foreground, fontWeight: "700" }}>
                {title("Fingerprint / Passkey Sign-In", "फिंगरप्रिंट / पासकी लॉगिन")}
              </Text>
              <Text style={{ color: palette.mutedForeground, fontSize: 12, marginTop: 2 }}>
                {biometricEnrolled
                  ? title("Sign in without typing password", "पासवर्डशिवाय जलद लॉगिन करा")
                  : title(
                      "Enroll fingerprint in Android Settings",
                      "फोन सेटिंग्जमध्ये फिंगरप्रिंट जोडा",
                    )}
              </Text>
            </View>
            <Switch
              disabled={biometricBusy || !biometricEnrolled}
              value={Boolean(biometricPasskeyEmail)}
              onValueChange={(v) => {
                if (v) void enableBiometricPasskey();
                else void disableBiometricPasskey();
              }}
            />
          </View>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              marginTop: 14,
            }}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: palette.foreground, fontWeight: "700" }}>
                {title("Biometric App Lock", "अ‍ॅप बायोमेट्रिक लॉक")}
              </Text>
              <Text style={{ color: palette.mutedForeground, fontSize: 12, marginTop: 2 }}>
                {title(
                  "Require fingerprint when opening MahaExam",
                  "अ‍ॅप उघडताना फिंगरप्रिंट पडताळणी",
                )}
              </Text>
            </View>
            <Switch
              disabled={biometricBusy || !biometricEnrolled}
              value={biometricAppLock}
              onValueChange={(v) => void toggleBiometricAppLock(v)}
            />
          </View>
        </ClayCard>
      ) : null}

      <ClayCard onPress={() => setActiveTab("updates")}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 }}>
          <Download color={palette.primary} size={21} />
          <Text style={{ flex: 1, color: palette.foreground, fontWeight: "800" }}>
            {title("App updates", "अ‍ॅप अपडेट्स")}
          </Text>
          <ChevronRight color={palette.mutedForeground} size={18} />
        </View>
      </ClayCard>
    </ScrollView>
  );
}
