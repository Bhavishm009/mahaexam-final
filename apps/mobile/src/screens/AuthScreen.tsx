import React, { useState } from "react";
import {
  ActivityIndicator,
  Image,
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
  ArrowLeft,
  BadgeCheck,
  Eye,
  EyeOff,
  KeyRound,
  Languages,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
} from "lucide-react-native";
import { BRAND_CONFIG } from "@mahaexam/shared";
import { useApp } from "../context/AppContext";
import { ClayButton, ClayCard } from "../components/ClayUI";
import { RADIUS } from "../theme/tokens";

const BRAND_ICON = require("../../assets/icon.png");

export function SplashScreen() {
  return (
    <LinearGradient
      colors={["#1E3A8A", "#172554"]}
      style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
    >
      <Image
        source={BRAND_ICON}
        style={{
          width: 96,
          height: 96,
          borderRadius: 24,
        }}
        resizeMode="cover"
      />
      <Text style={{ fontSize: 30, fontWeight: "800", color: "#FFFFFF", marginTop: 18 }}>
        {BRAND_CONFIG.name}
      </Text>
      <Text style={{ fontSize: 14, color: "#DBEAFE", marginTop: 6, fontWeight: "600" }}>
        {BRAND_CONFIG.taglineEn}
      </Text>
      <ActivityIndicator color="#FFFFFF" size="large" style={{ marginTop: 28 }} />
    </LinearGradient>
  );
}

export function AuthScreen() {
  const {
    palette,
    isMarathi,
    language,
    setLanguage,
    authLoading,
    authError,
    pendingMfaTicket,
    clearAuthError,
    cancelMfa,
    verifyMfaCode,
    login,
    register,
  } = useApp();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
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
          {/* Brand Header */}
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Image
                source={BRAND_ICON}
                style={{ width: 46, height: 46, borderRadius: 14 }}
                resizeMode="cover"
              />
              <View>
                <Text style={{ fontSize: 21, fontWeight: "800", color: palette.foreground }}>
                  {BRAND_CONFIG.name}
                </Text>
                <Text style={{ fontSize: 12, color: palette.mutedForeground, fontWeight: "600" }}>
                  {isMarathi ? BRAND_CONFIG.taglineMr : BRAND_CONFIG.taglineEn}
                </Text>
              </View>
            </View>

            <Pressable
              onPress={() => setLanguage(language === "mr" ? "en" : "mr")}
              style={{
                minHeight: 44,
                paddingHorizontal: 14,
                borderRadius: 12,
                backgroundColor: palette.surface,
                borderWidth: 1,
                borderColor: palette.border,
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Languages size={17} color={palette.primary} />
              <Text style={{ fontWeight: "700", color: palette.primary, fontSize: 13 }}>
                {isMarathi ? "EN" : "मराठी"}
              </Text>
            </Pressable>
          </View>

          {pendingMfaTicket ? (
            /* Two-Factor Verification Card for Admin / Protected Accounts */
            <ClayCard>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 }}
              >
                <ShieldCheck size={24} color={palette.primary} />
                <Text style={{ fontSize: 20, fontWeight: "800", color: palette.foreground }}>
                  {isMarathi ? "दोन-टप्पी पडताळणी (MFA)" : "Two-Factor Verification"}
                </Text>
              </View>
              <Text style={{ fontSize: 13, color: palette.mutedForeground, lineHeight: 19 }}>
                {isMarathi
                  ? "तुमच्या अ‍ॅडमिन खात्यासाठी Authenticator अ‍ॅपमधील ६-अंकी कोड किंवा बॅकअप कोड प्रविष्ट करा."
                  : "Enter the 6-digit code from your authenticator app or a recovery backup code."}
              </Text>

              {authError ? (
                <View
                  style={{
                    marginTop: 14,
                    backgroundColor: `${palette.danger}16`,
                    borderWidth: 1,
                    borderColor: `${palette.danger}40`,
                    borderRadius: 12,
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
                <FieldBox
                  icon={<KeyRound size={18} color={palette.mutedForeground} />}
                  placeholder={isMarathi ? "६-अंकी कोड (उदा. 123456)" : "6-digit code"}
                  value={mfaCode}
                  onChangeText={setMfaCode}
                  keyboardType="phone-pad"
                  autoCapitalize="none"
                />

                <ClayButton
                  title={
                    authLoading
                      ? isMarathi
                        ? "पडताळणी सुरू..."
                        : "Verifying..."
                      : isMarathi
                        ? "सत्यापित करा व लॉगिन करा"
                        : "Verify & Sign In"
                  }
                  color={palette.secondary}
                  disabled={authLoading}
                  onPress={() => verifyMfaCode(mfaCode)}
                />

                <Pressable
                  onPress={() => {
                    setMfaCode("");
                    cancelMfa();
                  }}
                  style={{
                    minHeight: 44,
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <ArrowLeft size={16} color={palette.mutedForeground} />
                  <Text style={{ color: palette.mutedForeground, fontWeight: "700", fontSize: 13 }}>
                    {isMarathi ? "मागे जा" : "Back to Sign In"}
                  </Text>
                </Pressable>
              </View>
            </ClayCard>
          ) : (
            <>
              {/* Login / Register Switch */}
              <ClayCard padding={5}>
                <View style={{ flexDirection: "row", gap: 6 }}>
                  {[
                    { key: false, label: isMarathi ? "लॉगिन (Sign In)" : "Sign In" },
                    { key: true, label: isMarathi ? "नवीन नोंदणी" : "Create Account" },
                  ].map((item) => {
                    const active = isRegister === item.key;
                    return (
                      <Pressable
                        key={String(item.key)}
                        onPress={() => {
                          setIsRegister(item.key);
                          clearAuthError();
                        }}
                        style={{
                          flex: 1,
                          minHeight: 46,
                          borderRadius: 12,
                          backgroundColor: active ? palette.primary : "transparent",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Text
                          style={{
                            fontWeight: "700",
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

              {/* Auth Form Card */}
              <ClayCard>
                <Text style={{ fontSize: 22, fontWeight: "800", color: palette.foreground }}>
                  {isRegister
                    ? isMarathi
                      ? "नवीन विद्यार्थी खाते तयार करा"
                      : "Create Student Account"
                    : isMarathi
                      ? "खात्यात लॉगिन करा"
                      : "Welcome Back"}
                </Text>
                <Text
                  style={{
                    fontSize: 13,
                    color: palette.mutedForeground,
                    marginTop: 4,
                    lineHeight: 19,
                  }}
                >
                  {isRegister
                    ? isMarathi
                      ? "२४+ सराव परीक्षा, अस्सल प्रश्नसंच व निकाल विश्लेषण मोफत मिळवा."
                      : "Access 24+ verified mock exams, instant scorecards, and alerts."
                    : isMarathi
                      ? "विद्यार्थी व अ‍ॅडमिन खात्यासाठी ईमेल किंवा मोबाईल क्रमांक वापरा."
                      : "Sign in with your Student or Administrator account credentials."}
                </Text>

                {authError ? (
                  <View
                    style={{
                      marginTop: 14,
                      backgroundColor: `${palette.danger}16`,
                      borderWidth: 1,
                      borderColor: `${palette.danger}40`,
                      borderRadius: 12,
                      padding: 12,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <AlertCircle size={18} color={palette.danger} />
                    <Text
                      style={{ color: palette.danger, fontSize: 13, fontWeight: "700", flex: 1 }}
                    >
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
                                borderRadius: 10,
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
                          : "Please wait..."
                        : isRegister
                          ? isMarathi
                            ? "खाते तयार करा"
                            : "Register & Start"
                          : isMarathi
                            ? "लॉगिन करा"
                            : "Sign In"
                    }
                    color={palette.secondary}
                    disabled={authLoading}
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
                      ? "अस्सल सराव प्रश्नसंच • त्वरित निकाल व राज्यस्तरीय विश्लेषण"
                      : "Verified real-question CBT tests • Instant analytics & exam alerts"}
                  </Text>
                </View>
              </ClayCard>
            </>
          )}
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
        minHeight: 50,
        borderRadius: 14,
        borderWidth: 1,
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
