import React, { useState } from "react";
import * as ImagePicker from "expo-image-picker";
import { api } from "../services/api";
import { Alert, Image, Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import {
  Briefcase,
  Camera,
  Fingerprint,
  Pencil,
  LogIn,
  LogOut,
  Settings,
  ShieldCheck,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { ClayButton, ClayCard } from "../components/ClayUI";
import { RADIUS } from "../theme/tokens";

export function ProfileScreen() {
  const {
    palette,
    isMarathi,
    user,
    token,
    updateStudentProfile,
    openAuthPrompt,
    setActiveTab,
    logout,
    biometricAvailable,
    biometricEnrolled,
    biometricPasskeyEmail,
    biometricBusy,
    enableBiometricPasskey,
    disableBiometricPasskey,
  } = useApp();

  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");

  async function pickPhoto() {
    if (!token || busy) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled) return;
    const asset = result.assets[0];
    if (asset.fileSize && asset.fileSize > 5 * 1024 * 1024) {
      Alert.alert(
        isMarathi ? "फोटो खूप मोठा आहे" : "Photo too large",
        "Choose a photo under 5 MB.",
      );
      return;
    }
    setBusy(true);
    try {
      const url = await api.uploadProfilePhoto(token, asset);
      await updateStudentProfile({ profilePhoto: url });
    } catch (error) {
      Alert.alert(isMarathi ? "फोटो अपडेट अयशस्वी" : "Photo update failed", String(error));
    } finally {
      setBusy(false);
    }
  }

  async function saveInfo() {
    if (!name.trim()) return;
    setBusy(true);
    try {
      await updateStudentProfile({ name: name.trim(), phone: phone.trim() });
      setEditing(false);
    } catch (error) {
      Alert.alert(isMarathi ? "अपडेट अयशस्वी" : "Update failed", String(error));
    } finally {
      setBusy(false);
    }
  }

  const isStaff =
    user?.role === "SUPER_ADMIN" ||
    user?.role === "ADMIN" ||
    user?.role === "TEACHER" ||
    user?.role === "COACHING_ADMIN";

  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 24, gap: 14 }}>
      {/* Clean User Card or Guest Sign-In Card */}
      {user ? (
        <ClayCard>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
            <Pressable
              disabled={busy || user.role !== "STUDENT"}
              onPress={() => {
                pickPhoto().catch((error) => Alert.alert("Photo picker", String(error)));
              }}
              accessibilityLabel={isMarathi ? "प्रोफाइल फोटो बदला" : "Change profile photo"}
              style={{ width: 64, height: 64, alignItems: "center", justifyContent: "center" }}
            >
              {user.profilePhoto ? (
                <Image
                  source={{ uri: user.profilePhoto }}
                  style={{ width: 60, height: 60, borderRadius: 30 }}
                />
              ) : (
                <View
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: 30,
                    backgroundColor: palette.primary,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ color: palette.onPrimary, fontSize: 23, fontWeight: "800" }}>
                    {(user.name || "U")[0].toUpperCase()}
                  </Text>
                </View>
              )}
              {user.role === "STUDENT" ? (
                <View
                  style={{
                    position: "absolute",
                    right: 0,
                    bottom: 0,
                    backgroundColor: palette.secondary,
                    borderRadius: 12,
                    padding: 4,
                  }}
                >
                  <Camera size={13} color="#FFFFFF" />
                </View>
              ) : null}
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: "800", color: palette.foreground }}>
                {user.name || "Candidate"}
              </Text>
              <Text style={{ fontSize: 13, color: palette.mutedForeground, marginTop: 2 }}>
                {user.email || user.phone || "MahaExam Account"}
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
                    {user.role === "SUPER_ADMIN" ? "Super Admin" : user.role}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          {user.role === "STUDENT" ? (
            <>
              <ClayButton
                title={isMarathi ? "प्रोफाइल संपादित करा" : "Edit profile"}
                icon={<Pencil size={17} color="#FFFFFF" />}
                onPress={() => {
                  setName(user.name);
                  setPhone(user.phone || "");
                  setEditing(true);
                }}
                style={{ marginTop: 14 }}
              />
              <Modal
                visible={editing}
                transparent
                animationType="fade"
                onRequestClose={() => {
                  if (!busy) setEditing(false);
                }}
              >
                <View
                  style={{
                    flex: 1,
                    justifyContent: "center",
                    padding: 24,
                    backgroundColor: "rgba(0,0,0,0.45)",
                  }}
                >
                  <ClayCard>
                    <Text
                      style={{
                        color: palette.foreground,
                        fontSize: 19,
                        fontWeight: "800",
                        marginBottom: 12,
                      }}
                    >
                      {isMarathi ? "प्रोफाइल संपादित करा" : "Edit profile"}
                    </Text>
                    {[
                      {
                        label: isMarathi ? "पूर्ण नाव" : "Full name",
                        value: name,
                        change: setName,
                      },
                      {
                        label: isMarathi ? "मोबाईल" : "Mobile number",
                        value: phone,
                        change: setPhone,
                      },
                    ].map((field) => (
                      <View key={field.label} style={{ marginBottom: 12 }}>
                        <Text
                          style={{
                            color: palette.mutedForeground,
                            fontWeight: "700",
                            marginBottom: 4,
                          }}
                        >
                          {field.label}
                        </Text>
                        <TextInput
                          value={field.value}
                          onChangeText={field.change}
                          style={{
                            color: palette.foreground,
                            backgroundColor: palette.background,
                            borderColor: palette.border,
                            borderWidth: 1,
                            borderRadius: 12,
                            padding: 12,
                          }}
                        />
                      </View>
                    ))}
                    <ClayButton
                      title={isMarathi ? "जतन करा" : "Save"}
                      onPress={saveInfo}
                      loading={busy}
                      disabled={!name.trim()}
                    />
                    <Pressable
                      onPress={() => setEditing(false)}
                      disabled={busy}
                      style={{ padding: 12, alignItems: "center" }}
                    >
                      <Text style={{ color: palette.primary, fontWeight: "700" }}>
                        {isMarathi ? "रद्द करा" : "Cancel"}
                      </Text>
                    </Pressable>
                  </ClayCard>
                </View>
              </Modal>
            </>
          ) : null}
        </ClayCard>
      ) : (
        <ClayCard>
          <Text style={{ fontSize: 18, fontWeight: "800", color: palette.foreground }}>
            {isMarathi ? "तुमच्या खात्यात प्रवेश करा" : "Sign In to MahaExam"}
          </Text>
          <Text
            style={{ fontSize: 13, color: palette.mutedForeground, marginTop: 4, lineHeight: 19 }}
          >
            {isMarathi
              ? "परीक्षा सोडवण्यासाठी, प्रगती जतन करण्यासाठी आणि निकाल पाहण्यासाठी लॉगिन करा."
              : "Sign in or create a free account to attempt exams and save your scorecards."}
          </Text>
          <ClayButton
            title={isMarathi ? "लॉगिन / नोंदणी करा" : "Sign In / Create Account"}
            icon={<LogIn size={18} color="#FFFFFF" />}
            color={palette.secondary}
            onPress={() => openAuthPrompt()}
            style={{ marginTop: 14 }}
          />
        </ClayCard>
      )}

      {user && biometricAvailable ? (
        <ClayCard>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                backgroundColor: `${palette.primary}15`,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Fingerprint size={21} color={palette.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 16, fontWeight: "800", color: palette.foreground }}>
                {isMarathi ? "बायोमेट्रिक / पासकी लॉगिन" : "Biometric & Passkey Sign In"}
              </Text>
              <Text style={{ fontSize: 12, color: palette.mutedForeground, marginTop: 2 }}>
                {biometricPasskeyEmail
                  ? isMarathi
                    ? `${biometricPasskeyEmail} साठी सक्रिय आहे`
                    : `Active for ${biometricPasskeyEmail}`
                  : isMarathi
                    ? "फिंगरप्रिंट किंवा फेस अनलॉकने जलद लॉगिन सुरू करा"
                    : "Enable 1-tap Fingerprint / Face ID login on this phone"}
              </Text>
            </View>
          </View>
          <ClayButton
            title={
              biometricPasskeyEmail
                ? isMarathi
                  ? "पासकी काढा (Disable Passkey)"
                  : "Remove Device Passkey"
                : isMarathi
                  ? "पासकी सुरू करा (Enable Fingerprint)"
                  : "Register Fingerprint / Passkey"
            }
            icon={<ShieldCheck size={17} color="#FFFFFF" />}
            color={biometricPasskeyEmail ? palette.danger : palette.primary}
            loading={biometricBusy}
            disabled={!biometricEnrolled}
            onPress={() => {
              if (biometricPasskeyEmail) {
                void disableBiometricPasskey();
              } else {
                void enableBiometricPasskey();
              }
            }}
            style={{ marginTop: 12 }}
          />
        </ClayCard>
      ) : null}

      <ClayCard onPress={() => setActiveTab("settings")}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 }}>
          <Settings size={21} color={palette.primary} />
          <Text style={{ color: palette.foreground, fontWeight: "800" }}>
            {isMarathi ? "सेटिंग्ज" : "Settings"}
          </Text>
        </View>
      </ClayCard>
      {!isStaff && (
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
      )}

      {user ? (
        <ClayButton
          title={isMarathi ? "लॉगआउट करा (Sign Out)" : "Sign Out"}
          icon={<LogOut size={18} color="#FFFFFF" />}
          color={palette.danger}
          onPress={logout}
        />
      ) : null}
    </ScrollView>
  );
}
