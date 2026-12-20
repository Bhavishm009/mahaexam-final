import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AlertCircle,
  BadgeCheck,
  Eye,
  EyeOff,
  GraduationCap,
  Languages,
  Lock,
  Mail,
  Phone,
  Sparkles,
  User,
} from "lucide-react-native";
import { useApp } from "../context/AppContext";
import { ClayButton, ClayCard } from "../components/ClayUI";
import { RADIUS } from "../theme/tokens";

export function SplashScreen() {
  return (
    <LinearGradient
      colors={["#4F46E5", "#3730A3"]}
      style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
    >
      <View
        style={{
          width: 92,
          height: 92,
          borderRadius: 28,
          backgroundColor: "#FFFFFF",
          alignItems: "center",
          justifyContent: "center",
          shadowColor: "#000",
          shadowOpacity: 0.25,
          shadowRadius: 16,
          elevation: 10,
        }}
      >
        <GraduationCap size={48} color="#4F46E5" />
      </View>
      <Text style={{ fontSize: 32, fontWeight: "900", color: "#FFFFFF", marginTop: 18 }}>
        MahaExam
      </Text>
      <Text style={{ fontSize: 14, color: "#E0E7FF", marginTop: 6, fontWeight: "600" }}>
        Maharashtra Govt Exam Portal
      </Text>
      <ActivityIndicator color="#FFFFFF" size="large" style={{ marginTop: 28 }} />
    </LinearGradient>
  );
}

export function AuthScreen() {
  const { palette, isMarathi, language, setLanguage, authLoading, authError, login, register } =
    useApp();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [targetExam, setTargetExam] = useState("Police Bharti");
  const [showPass, setShowPass] = useState(false);

  const examOptions = ["Police Bharti", "MPSC", "Talathi", "Zilla Parishad", "Vanrakshak"];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: palette.background }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{ padding: 20, paddingBottom: 40, gap: 18 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Header */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 14,
                  backgroundColor: palette.primary,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <GraduationCap size={24} color="#FFFFFF" />
              </View>
              <View>
                <Text style={{ fontSize: 20, fontWeight: "900", color: palette.foreground }}>
                  MahaExam
                </Text>
                <Text style={{ fontSize: 12, color: palette.mutedForeground, fontWeight: "600" }}>
                  {isMarathi ? "अधिकृत स्पर्धा परीक्षा मंच" : "Competitive Exam Portal"}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => setLanguage(language === "mr" ? "en" : "mr")}
              style={{
                minHeight: 44,
                paddingHorizontal: 14,
                borderRadius: 14,
                backgroundColor: palette.surface,
                borderWidth: 1.5,
                borderColor: palette.border,
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Languages size={18} color={palette.primary} />
              <Text style={{ fontWeight: "800", color: palette.primary, fontSize: 13 }}>
                {isMarathi ? "EN" : "मराठी"}
              </Text>
            </Pressable>
          </View>

          {/* Login / Register Toggle */}
          <ClayCard padding={6}>
            <View style={{ flexDirection: "row", gap: 6 }}>
              {[
                { key: false, label: isMarathi ? "लॉगिन (Sign In)" : "Sign In" },
                { key: true, label: isMarathi ? "नवीन नोंदणी" : "Create Account" },
              ].map((item) => {
                const active = isRegister === item.key;
                return (
                  <Pressable
                    key={String(item.key)}
                    onPress={() => setIsRegister(item.key)}
                    style={{
                      flex: 1,
                      minHeight: 46,
                      borderRadius: 14,
                      backgroundColor: active ? palette.primary : "transparent",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontWeight: "800",
                        fontSize: 14,
                        color: active ? "#FFFFFF" : palette.mutedForeground,
                      }}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </ClayCard>

          {/* Form Card */}
          <ClayCard>
            <Text style={{ fontSize: 22, fontWeight: "900", color: palette.foreground }}>
              {isRegister
                ? isMarathi
                  ? "नवीन विद्यार्थी खाते तयार करा"
                  : "Join MahaExam Today"
                : isMarathi
                  ? "तुमच्या खात्यात प्रवेश करा"
                  : "Welcome Back"}
            </Text>
            <Text
              style={{ fontSize: 13, color: palette.mutedForeground, marginTop: 4, lineHeight: 19 }}
            >
              {isMarathi
                ? "२४+ लाइव्ह परीक्षा, अस्सल प्रश्नसंच, निकाल विश्लेषण व सूचना एकाच ठिकाणी."
                : "Practice 24+ LIVE real-question mock exams, analytics, and instant job alerts."}
            </Text>

            {authError ? (
              <View
                style={{
                  marginTop: 14,
                  backgroundColor: `${palette.danger}18`,
                  borderWidth: 1,
                  borderColor: `${palette.danger}44`,
                  borderRadius: 14,
                  padding: 12,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <AlertCircle size={18} color={palette.danger} />
                <Text style={{ color: palette.danger, fontSize: 13, fontWeight: "700", flex: 1 }}>
                  {authError}
                </Text>
              </View>
            ) : null}

            <View style={{ marginTop: 16, gap: 12 }}>
              {isRegister ? (
                <>
                  <FieldBox
                    icon={<User size={18} color={palette.mutedForeground} />}
                    placeholder={isMarathi ? "पूर्ण नाव" : "Full Name"}
                    value={name}
                    onChangeText={setName}
                  />
                  <FieldBox
                    icon={<Phone size={18} color={palette.mutedForeground} />}
                    placeholder={isMarathi ? "मोबाईल क्रमांक" : "Mobile Number"}
                    value={phone}
                    onChangeText={setPhone}
                    keyboardType="phone-pad"
                  />
                </>
              ) : null}

              <FieldBox
                icon={<Mail size={18} color={palette.mutedForeground} />}
                placeholder={
                  isRegister
                    ? isMarathi
                      ? "ईमेल पत्ता"
                      : "Email Address"
                    : isMarathi
                      ? "ईमेल किंवा मोबाईल क्रमांक"
                      : "Email or Mobile Number"
                }
                value={identifier}
                onChangeText={setIdentifier}
                keyboardType="email-address"
                autoCapitalize="none"
              />

              <FieldBox
                icon={<Lock size={18} color={palette.mutedForeground} />}
                placeholder={isMarathi ? "पासवर्ड" : "Password"}
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPass}
                right={
                  <Pressable
                    onPress={() => setShowPass(!showPass)}
                    style={{ padding: 6 }}
                    accessibilityLabel={showPass ? "Hide password" : "Show password"}
                  >
                    {showPass ? (
                      <EyeOff size={18} color={palette.mutedForeground} />
                    ) : (
                      <Eye size={18} color={palette.mutedForeground} />
                    )}
                  </Pressable>
                }
              />

              {isRegister ? (
                <View style={{ marginTop: 4 }}>
                  <Text
                    style={{
                      fontSize: 13,
                      fontWeight: "700",
                      color: palette.foreground,
                      marginBottom: 8,
                    }}
                  >
                    {isMarathi ? "लक्ष्य परीक्षा निवडा:" : "Target Exam:"}
                  </Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {examOptions.map((opt) => {
                      const active = targetExam === opt;
                      return (
                        <Pressable
                          key={opt}
                          onPress={() => setTargetExam(opt)}
                          style={{
                            paddingHorizontal: 12,
                            paddingVertical: 8,
                            borderRadius: 12,
                            backgroundColor: active ? palette.primary : palette.muted,
                          }}
                        >
                          <Text
                            style={{
                              fontSize: 12,
                              fontWeight: "700",
                              color: active ? "#FFFFFF" : palette.foreground,
                            }}
                          >
                            {opt}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              <ClayButton
                title={
                  authLoading
                    ? isMarathi
                      ? "प्रतीक्षा करा..."
                      : "Signing in..."
                    : isRegister
                      ? isMarathi
                        ? "खाते तयार करा"
                        : "Register & Start"
                      : isMarathi
                        ? "लॉगिन करा"
                        : "Sign In to Portal"
                }
                disabled={authLoading}
                icon={<Sparkles size={18} color="#FFFFFF" />}
                onPress={() => {
                  if (isRegister) {
                    register({ name, email: identifier, phone, password, targetExam });
                  } else {
                    login(identifier, password);
                  }
                }}
                style={{ marginTop: 6 }}
              />
            </View>

            <View
              style={{
                marginTop: 16,
                backgroundColor: palette.muted,
                borderRadius: RADIUS.md,
                padding: 12,
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
              }}
            >
              <BadgeCheck size={18} color={palette.primary} />
              <Text style={{ fontSize: 12, color: palette.mutedForeground, flex: 1 }}>
                {isMarathi
                  ? "भूमिका (Role), परवानग्या व सूचना लॉगिननंतर आपोआप सिंक होतात."
                  : "RBAC Roles, permissions & device notifications sync automatically."}
              </Text>
            </View>
          </ClayCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function FieldBox({
  icon,
  placeholder,
  value,
  onChangeText,
  secureTextEntry = false,
  keyboardType = "default",
  autoCapitalize = "sentences",
  right,
}: {
  icon: React.ReactNode;
  placeholder: string;
  value: string;
  onChangeText: (t: string) => void;
  secureTextEntry?: boolean;
  keyboardType?: "default" | "email-address" | "phone-pad";
  autoCapitalize?: "none" | "sentences";
  right?: React.ReactNode;
}) {
  const { palette } = useApp();
  return (
    <View
      style={{
        minHeight: 52,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: palette.border,
        backgroundColor: palette.background,
        paddingHorizontal: 14,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
      }}
    >
      {icon}
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.mutedForeground}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        style={{
          flex: 1,
          color: palette.foreground,
          fontSize: 15,
          paddingVertical: 12,
        }}
      />
      {right}
    </View>
  );
}
