import React from "react";
import { ScrollView, Text, View } from "react-native";
import { Download, RefreshCw } from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { ClayButton, ClayCard } from "../components/ClayUI";

export function UpdatesScreen() {
  const {
    palette,
    isMarathi,
    installedVersion,
    notifPermissionGranted,
    requestOsNotificationPermission,
    updateManifest,
    checkingUpdate,
    downloadProgress,
    updateError,
    checkForUpdates,
    installAppUpdate,
  } = useApp();
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 104 }}>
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

        {!notifPermissionGranted && (
          <View style={{ marginTop: 12, gap: 8 }}>
            <Text style={{ color: palette.mutedForeground, fontSize: 13 }}>
              {isMarathi
                ? "नवीन आवृत्तीची सूचना मिळवण्यासाठी सूचना सुरू करा."
                : "Enable notifications to receive alerts about new releases."}
            </Text>
            <ClayButton
              title={isMarathi ? "सूचना सुरू करा" : "Enable update notifications"}
              onPress={async () => {
                if (await requestOsNotificationPermission()) await checkForUpdates(true);
              }}
            />
          </View>
        )}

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
              loading={checkingUpdate}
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
    </ScrollView>
  );
}
