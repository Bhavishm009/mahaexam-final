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
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Languages,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
  X,
} from "lucide-react-native";
import { BRAND_CONFIG } from "@mahaexam/shared";
import { useApp } from "../context/AppContext";
import { AppHeader, BrandMark } from "../components/AppHeader";
import { ClayButton, ClayCard } from "../components/ClayUI";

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

export function AuthScreen({ onClose }: { onClose?: () => void }) {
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
    loginWithBiometric,
    forgotPasswordRequest,
    resetPasswordConfirm,
    biometricAvailable,
    biometricPasskeyEmail,
    biometricLabelEn,
    biometricLabelMr,
    register,
  } = useApp();

  const [isRegister, setIsRegister] = useState(false);
  const [forgotStep, setForgotStep] = useState<null | "request" | "verify">(null);
  const [forgotIdentifier, setForgotIdentifier] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotBusy, setForgotBusy] = useState(false);
  const [forgotError, setForgotError] = useState<string | null>(null);
  const [forgotInfo, setForgotInfo] = useState<string | null>(null);
  const [showForgotPass, setShowForgotPass] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [showPass, setShowPass] = useState(false);

  return (
    <SafeAreaView edges={["top"]} style={{ flex: 1, backgroundColor: palette.background }}>
      <AppHeader>
        <BrandMark />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Pressable
            onPress={() => setLanguage(language === "mr" ? "en" : "mr")}
            accessibilityLabel="Switch language"
            style={{
              minHeight: 44,
              paddingHorizontal: 10,
              borderRadius: 12,
              flexDirection: "row",
              alignItems: "center",
              gap: 5,
            }}
          >
            <Languages size={16} color={palette.primary} />
            <Text style={{ fontWeight: "700", color: palette.primary, fontSize: 13 }}>
              {isMarathi ? "EN" : "मराठी"}
            </Text>
          </Pressable>
          {onClose ? (
            <Pressable
              onPress={onClose}
              accessibilityLabel="Close sign in"
              style={{ width: 44, height: 44, alignItems: "center", justifyContent: "center" }}
            >
              <X size={20} color={palette.foreground} />
            </Pressable>
          ) : null}
        </View>
      </AppHeader>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: "center",
            padding: 20,
            paddingBottom: 32,
            gap: 18,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {forgotStep ? (
            <ClayCard padding={20}>
              <Text style={{ fontSize: 22, fontWeight: "800", color: palette.foreground }}>
                {isMarathi ? "पासवर्ड रिसेट करा" : "Reset Password"}
              </Text>
              <Text
                style={{
                  fontSize: 13,
                  color: palette.mutedForeground,
                  marginTop: 4,
                  lineHeight: 19,
                }}
              >
                {forgotStep === "request"
                  ? isMarathi
                    ? "नोंदणीकृत ईमेल किंवा मोबाईल क्रमांक टाका. आम्ही ईमेलवर ६-अंकी OTP पाठवू."
                    : "Enter your registered email or mobile number to receive a 6-digit OTP on email."
                  : forgotInfo ||
                    (isMarathi
                      ? "ईमेलवर आलेला ६-अंकी OTP आणि नवीन पासवर्ड टाका."
                      : "Enter the 6-digit OTP from your email and choose a new password.")}
              </Text>

              {forgotError ? (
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
                    {forgotError}
                  </Text>
                </View>
              ) : null}

              <View style={{ marginTop: 18, gap: 14 }}>
                {forgotStep === "request" ? (
                  <>
                    <FieldBox
                      icon={<Mail size={18} color={palette.mutedForeground} />}
                      placeholder={
                        isMarathi ? "ईमेल किंवा मोबाईल क्रमांक" : "Email or Mobile Number"
                      }
                      value={forgotIdentifier}
                      onChangeText={setForgotIdentifier}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                    <ClayButton
                      title={
                        forgotBusy
                          ? isMarathi
                            ? "OTP पाठवत आहे..."
                            : "Sending OTP..."
                          : isMarathi
                            ? "OTP पाठवा"
                            : "Send Reset OTP"
                      }
                      color={palette.secondary}
                      loading={forgotBusy}
                      onPress={async () => {
                        setForgotBusy(true);
                        setForgotError(null);
                        try {
                          const res = await forgotPasswordRequest(forgotIdentifier);
                          setForgotInfo(res.message);
                          setForgotStep("verify");
                        } catch (err: any) {
                          setForgotError(err?.message || "Failed to send OTP.");
                        } finally {
                          setForgotBusy(false);
                        }
                      }}
                    />
                  </>
                ) : (
                  <>
                    <FieldBox
                      icon={<KeyRound size={18} color={palette.mutedForeground} />}
                      placeholder={isMarathi ? "६-अंकी OTP" : "6-digit Email OTP"}
                      value={forgotOtp}
                      onChangeText={(t) => setForgotOtp(t.replace(/\D/g, "").slice(0, 6))}
                      keyboardType="phone-pad"
                      autoCapitalize="none"
                    />
                    <FieldBox
                      icon={<Lock size={18} color={palette.mutedForeground} />}
                      placeholder={
                        isMarathi ? "नवीन पासवर्ड (किमान ६ अक्षरे)" : "New Password (min 6 chars)"
                      }
                      value={forgotNewPassword}
                      onChangeText={setForgotNewPassword}
                      secureTextEntry={!showForgotPass}
                      right={
                        <Pressable
                          onPress={() => setShowForgotPass(!showForgotPass)}
                          style={{ padding: 6 }}
                          accessibilityLabel={showForgotPass ? "Hide password" : "Show password"}
                        >
                          {showForgotPass ? (
                            <EyeOff size={18} color={palette.mutedForeground} />
                          ) : (
                            <Eye size={18} color={palette.mutedForeground} />
                          )}
                        </Pressable>
                      }
                    />
                    <ClayButton
                      title={
                        forgotBusy
                          ? isMarathi
                            ? "बदलत आहे..."
                            : "Resetting..."
                          : isMarathi
                            ? "पासवर्ड बदला"
                            : "Reset Password"
                      }
                      color={palette.secondary}
                      loading={forgotBusy}
                      disabled={forgotOtp.length < 6 || forgotNewPassword.length < 6}
                      onPress={async () => {
                        setForgotBusy(true);
                        setForgotError(null);
                        try {
                          const res = await resetPasswordConfirm(
                            forgotIdentifier,
                            forgotOtp,
                            forgotNewPassword,
                          );
                          setIdentifier(forgotIdentifier.trim());
                          setPassword("");
                          setForgotOtp("");
                          setForgotNewPassword("");
                          setForgotInfo(res.message);
                          setForgotStep(null);
                        } catch (err: any) {
                          setForgotError(err?.message || "Unable to reset password.");
                        } finally {
                          setForgotBusy(false);
                        }
                      }}
                    />
                  </>
                )}

                <Pressable
                  onPress={() => {
                    setForgotStep(null);
                    setForgotError(null);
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
                    {isMarathi ? "लॉगिनवर परत जा" : "Back to Sign In"}
                  </Text>
                </Pressable>
              </View>
            </ClayCard>
          ) : pendingMfaTicket ? (
            <ClayCard padding={20}>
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
                  ? "Authenticator अ‍ॅपमधील ६-अंकी कोड किंवा बॅकअप कोड प्रविष्ट करा."
                  : "Enter the 6-digit code from your authenticator app or a recovery code."}
              </Text>

              {forgotInfo && !forgotStep ? (
                <View
                  style={{
                    marginTop: 14,
                    backgroundColor: `${palette.success}16`,
                    borderWidth: 1,
                    borderColor: `${palette.success}40`,
                    borderRadius: 12,
                    padding: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <CheckCircle2 size={18} color={palette.success} />
                  <Text
                    style={{ color: palette.success, fontSize: 13, fontWeight: "700", flex: 1 }}
                  >
                    {forgotInfo}
                  </Text>
                </View>
              ) : null}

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

              <View style={{ marginTop: 18, gap: 14 }}>
                <FieldBox
                  icon={<KeyRound size={18} color={palette.mutedForeground} />}
                  placeholder={isMarathi ? "६-अंकी कोड" : "6-digit code"}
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
                        ? "सत्यापित करा"
                        : "Verify & Sign In"
                  }
                  color={palette.secondary}
                  loading={authLoading}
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
            <ClayCard padding={20}>
              {/* Login / Register Segment */}
              <View
                style={{
                  flexDirection: "row",
                  backgroundColor: palette.muted,
                  padding: 4,
                  borderRadius: 14,
                  gap: 4,
                  marginBottom: 20,
                }}
              >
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
                        minHeight: 44,
                        borderRadius: 11,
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

              <Text style={{ fontSize: 22, fontWeight: "800", color: palette.foreground }}>
                {isRegister
                  ? isMarathi
                    ? "नवीन खाते तयार करा"
                    : "Create Your Account"
                  : isMarathi
                    ? "खात्यात लॉगिन करा"
                    : "Sign In to Attempt"}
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
                    ? "सराव परीक्षा व निकाल पाहण्यासाठी तुमची माहिती भरा."
                    : "Register once to save your exam attempts and scorecards."
                  : isMarathi
                    ? "ईमेल किंवा मोबाईल क्रमांकाने प्रवेश करा."
                    : "Enter your email or mobile number and password."}
              </Text>

              {forgotInfo && !forgotStep ? (
                <View
                  style={{
                    marginTop: 14,
                    backgroundColor: `${palette.success}16`,
                    borderWidth: 1,
                    borderColor: `${palette.success}40`,
                    borderRadius: 12,
                    padding: 12,
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <CheckCircle2 size={18} color={palette.success} />
                  <Text
                    style={{ color: palette.success, fontSize: 13, fontWeight: "700", flex: 1 }}
                  >
                    {forgotInfo}
                  </Text>
                </View>
              ) : null}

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

              <View style={{ marginTop: 18, gap: 14 }}>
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

                {!isRegister ? (
                  <Pressable
                    onPress={() => {
                      clearAuthError();
                      setForgotError(null);
                      setForgotInfo(null);
                      setForgotIdentifier(identifier);
                      setForgotStep("request");
                    }}
                    style={{ alignSelf: "flex-end", paddingVertical: 4, paddingHorizontal: 2 }}
                  >
                    <Text style={{ fontSize: 13, fontWeight: "700", color: palette.primary }}>
                      {isMarathi ? "पासवर्ड विसरलात?" : "Forgot Password?"}
                    </Text>
                  </Pressable>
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
                          : "Create Account"
                        : isMarathi
                          ? "लॉगिन करा"
                          : "Sign In"
                  }
                  color={palette.secondary}
                  loading={authLoading}
                  onPress={() => {
                    if (isRegister) {
                      register({
                        name,
                        email: identifier,
                        phone,
                        password,
                        targetExam: "Police Bharti",
                      });
                    } else {
                      login(identifier, password);
                    }
                  }}
                  style={{ marginTop: 4 }}
                />

                {!isRegister && biometricAvailable ? (
                  <Pressable
                    disabled={authLoading}
                    onPress={() => void loginWithBiometric()}
                    style={{
                      minHeight: 48,
                      borderRadius: 14,
                      borderWidth: 1.5,
                      borderColor: biometricPasskeyEmail ? palette.primary : palette.border,
                      backgroundColor: biometricPasskeyEmail
                        ? `${palette.primary}12`
                        : palette.background,
                      flexDirection: "row",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 8,
                      paddingHorizontal: 14,
                    }}
                  >
                    <Fingerprint size={19} color={palette.primary} />
                    <Text style={{ fontSize: 14, fontWeight: "800", color: palette.primary }}>
                      {biometricPasskeyEmail
                        ? isMarathi
                          ? `${biometricLabelMr} ने लॉगिन करा`
                          : `Sign in with ${biometricLabelEn}`
                        : isMarathi
                          ? "बायोमेट्रिक / पासकी सेटअप पहा"
                          : "Fingerprint / Passkey Sign In"}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </ClayCard>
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
        minHeight: 52,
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
