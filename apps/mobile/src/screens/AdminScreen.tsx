import React, { useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { BellRing, RefreshCw, ShieldAlert, UploadCloud, Users } from "lucide-react-native";
import { PERMISSIONS } from "@mahaexam/shared";
import { useApp } from "../context/AppContext";
import { ContentPublisher } from "../components/ContentPublisher";
import { ClayButton, ClayCard, PermissionGate } from "../components/ClayUI";

export function AdminScreen() {
  const {
    palette,
    isMarathi,
    adminStats,
    adminUsers,
    adminLoading,
    refreshAdminConsole,
    updateUserRoleOrStatus,
    broadcastGlobalAlert,
    publishAppRelease,
  } = useApp();

  const [alertTitle, setAlertTitle] = useState("");
  const [alertMessage, setAlertMessage] = useState("");
  const [versionCodeStr, setVersionCodeStr] = useState("2");
  const [versionName, setVersionName] = useState("1.1.0");
  const [releaseNotes, setReleaseNotes] = useState("Performance improvements and new exam sets.");
  const [forceUpdate, setForceUpdate] = useState(false);

  return (
    <ScrollView
      contentContainerStyle={{ padding: 16, paddingBottom: 104, gap: 14 }}
      refreshControl={<RefreshControl refreshing={adminLoading} onRefresh={refreshAdminConsole} />}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
        <View>
          <Text style={{ fontSize: 22, fontWeight: "900", color: palette.foreground }}>
            {isMarathi ? "सुपर अ‍ॅडमिन कन्सोल" : "Super Admin Console"}
          </Text>
          <Text style={{ fontSize: 13, color: palette.mutedForeground }}>
            RBAC User Roles, Broadcast Alerts & OTA/APK Releases
          </Text>
        </View>
        <Pressable
          onPress={refreshAdminConsole}
          style={{
            width: 44,
            height: 44,
            borderRadius: 14,
            backgroundColor: palette.surface,
            borderWidth: 1.5,
            borderColor: palette.border,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <RefreshCw size={18} color={palette.primary} />
        </Pressable>
      </View>

      <PermissionGate permission={PERMISSIONS.MANAGE_USERS}>
        {/* Platform Stats */}
        {adminStats ? (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10 }}>
            {[
              { label: "Total Users", value: `${adminStats.users}`, color: palette.primary },
              { label: "Live Exams", value: `${adminStats.exams}`, color: palette.success },
              {
                label: "Evaluated Results",
                value: `${adminStats.results}`,
                color: palette.secondary,
              },
              { label: "Online Now", value: `${adminStats.onlineUsers}`, color: palette.primary },
            ].map((m, idx) => (
              <ClayCard key={idx} style={{ width: "48%" }} padding={12}>
                <Text style={{ fontSize: 22, fontWeight: "900", color: m.color }}>{m.value}</Text>
                <Text style={{ fontSize: 12, fontWeight: "700", color: palette.mutedForeground }}>
                  {m.label}
                </Text>
              </ClayCard>
            ))}
          </View>
        ) : null}

        <ContentPublisher />

        {/* Broadcast Notification Card */}
        <ClayCard>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <BellRing size={20} color={palette.secondary} />
            <Text style={{ fontSize: 16, fontWeight: "800", color: palette.foreground }}>
              Broadcast Global Notification
            </Text>
          </View>
          <TextInput
            value={alertTitle}
            onChangeText={setAlertTitle}
            placeholder="Notification Title"
            placeholderTextColor={palette.mutedForeground}
            style={{
              minHeight: 46,
              borderRadius: 12,
              borderWidth: 1.2,
              borderColor: palette.border,
              paddingHorizontal: 12,
              color: palette.foreground,
              marginBottom: 10,
            }}
          />
          <TextInput
            value={alertMessage}
            onChangeText={setAlertMessage}
            placeholder="Message for all students..."
            placeholderTextColor={palette.mutedForeground}
            multiline
            style={{
              minHeight: 72,
              borderRadius: 12,
              borderWidth: 1.2,
              borderColor: palette.border,
              padding: 12,
              color: palette.foreground,
              textAlignVertical: "top",
              marginBottom: 12,
            }}
          />
          <ClayButton
            title="Send Broadcast Alert"
            color={palette.secondary}
            onPress={async () => {
              if (!alertTitle.trim() || !alertMessage.trim()) return;
              await broadcastGlobalAlert(alertTitle.trim(), alertMessage.trim());
              setAlertTitle("");
              setAlertMessage("");
              Alert.alert("Sent", "Notification broadcasted to active users.");
            }}
          />
        </ClayCard>

        {/* Auto-Update Release Publisher */}
        <ClayCard>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <UploadCloud size={20} color={palette.primary} />
            <Text style={{ fontSize: 16, fontWeight: "800", color: palette.foreground }}>
              Publish Auto-Update Manifest
            </Text>
          </View>
          <View style={{ flexDirection: "row", gap: 10, marginBottom: 10 }}>
            <TextInput
              value={versionCodeStr}
              onChangeText={setVersionCodeStr}
              placeholder="Code (e.g. 2)"
              keyboardType="numeric"
              placeholderTextColor={palette.mutedForeground}
              style={{
                flex: 1,
                minHeight: 46,
                borderRadius: 12,
                borderWidth: 1.2,
                borderColor: palette.border,
                paddingHorizontal: 12,
                color: palette.foreground,
              }}
            />
            <TextInput
              value={versionName}
              onChangeText={setVersionName}
              placeholder="Name (e.g. 1.1.0)"
              placeholderTextColor={palette.mutedForeground}
              style={{
                flex: 1,
                minHeight: 46,
                borderRadius: 12,
                borderWidth: 1.2,
                borderColor: palette.border,
                paddingHorizontal: 12,
                color: palette.foreground,
              }}
            />
          </View>
          <TextInput
            value={releaseNotes}
            onChangeText={setReleaseNotes}
            placeholder="Release notes..."
            placeholderTextColor={palette.mutedForeground}
            style={{
              minHeight: 46,
              borderRadius: 12,
              borderWidth: 1.2,
              borderColor: palette.border,
              paddingHorizontal: 12,
              color: palette.foreground,
              marginBottom: 10,
            }}
          />
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <Text style={{ fontSize: 13, fontWeight: "700", color: palette.foreground }}>
              Force Update Required
            </Text>
            <Switch value={forceUpdate} onValueChange={setForceUpdate} />
          </View>
          <ClayButton
            title="Publish Update Manifest"
            onPress={async () => {
              await publishAppRelease(
                Number(versionCodeStr) || 1,
                versionName,
                forceUpdate,
                releaseNotes,
              );
              Alert.alert("Published", `Release v${versionName} saved.`);
            }}
          />
        </ClayCard>

        {/* User Role & Status Control */}
        <ClayCard>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
            <Users size={20} color={palette.primary} />
            <Text style={{ fontSize: 16, fontWeight: "800", color: palette.foreground }}>
              User Role & Permission Access ({adminUsers.length})
            </Text>
          </View>
          <View style={{ gap: 10 }}>
            {adminUsers.map((u) => {
              const isPrimaryAdmin = u.email === "bhavishm009@gmail.com";
              return (
                <View
                  key={u.id}
                  style={{
                    backgroundColor: palette.muted,
                    borderRadius: 14,
                    padding: 12,
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: "800", color: palette.foreground }}>
                      {u.name}
                    </Text>
                    <Text style={{ fontSize: 12, color: palette.mutedForeground }}>
                      {u.email || u.phone} • {u.role} • {u.status}
                    </Text>
                  </View>
                  {!isPrimaryAdmin ? (
                    <Pressable
                      onPress={() =>
                        updateUserRoleOrStatus(
                          u.id,
                          undefined,
                          u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
                        )
                      }
                      style={{
                        paddingHorizontal: 10,
                        paddingVertical: 7,
                        borderRadius: 10,
                        backgroundColor: u.status === "ACTIVE" ? palette.danger : palette.success,
                      }}
                    >
                      <Text style={{ color: "#fff", fontSize: 11, fontWeight: "800" }}>
                        {u.status === "ACTIVE" ? "Suspend" : "Activate"}
                      </Text>
                    </Pressable>
                  ) : (
                    <ShieldAlert size={18} color={palette.primary} />
                  )}
                </View>
              );
            })}
          </View>
        </ClayCard>
      </PermissionGate>
    </ScrollView>
  );
}
