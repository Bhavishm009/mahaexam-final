import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import * as LocalAuthentication from "expo-local-authentication";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const BIOMETRIC_CRED_KEY = "mahaexam_biometric_passkey_v1";
const BIOMETRIC_APPLOCK_KEY = "mahaexam_biometric_applock_v1";

export type StoredBiometricCredential = {
  credentialId: string;
  deviceToken: string;
  email: string;
  userName: string;
  registeredAt: string;
};

export async function getBiometricCapabilities(): Promise<{
  supported: boolean;
  enrolled: boolean;
  labelEn: string;
  labelMr: string;
}> {
  if (Platform.OS === "web") {
    return {
      supported: false,
      enrolled: false,
      labelEn: "Biometric",
      labelMr: "बायोमेट्रिक",
    };
  }
  try {
    const [hasHardware, isEnrolled, types] = await Promise.all([
      LocalAuthentication.hasHardwareAsync(),
      LocalAuthentication.isEnrolledAsync(),
      LocalAuthentication.supportedAuthenticationTypesAsync(),
    ]);
    const hasFace = types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION);
    const hasFinger = types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT);
    const labelEn =
      hasFinger && hasFace
        ? "Fingerprint / Face Unlock"
        : hasFace
          ? "Face Unlock"
          : "Fingerprint / Passkey";
    const labelMr =
      hasFinger && hasFace
        ? "फिंगरप्रिंट / फेस लॉक"
        : hasFace
          ? "फेस लॉक"
          : "फिंगरप्रिंट / बायोमेट्रिक";
    return {
      supported: hasHardware,
      enrolled: hasHardware && isEnrolled,
      labelEn,
      labelMr,
    };
  } catch {
    return {
      supported: false,
      enrolled: false,
      labelEn: "Biometric",
      labelMr: "बायोमेट्रिक",
    };
  }
}

export async function authenticateBiometric(
  promptMessage: string,
  cancelLabel = "Cancel",
): Promise<{ ok: boolean; error?: string }> {
  try {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage,
      cancelLabel,
      fallbackLabel: "Use Device PIN",
      disableDeviceFallback: false,
    });
    if (result.success) {
      return { ok: true };
    }
    return {
      ok: false,
      error:
        result.error === "user_cancel" || result.error === "system_cancel"
          ? "Cancelled"
          : "Biometric verification failed.",
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Biometric prompt unavailable.",
    };
  }
}

export async function createBiometricKeyMaterial(): Promise<{
  credentialId: string;
  deviceToken: string;
}> {
  const randomBytes = await Crypto.getRandomBytesAsync(32);
  const hex = Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  const credentialId = `android-pk-${Crypto.randomUUID()}`;
  const deviceToken = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `${credentialId}:${hex}:${Date.now()}`,
  );
  return { credentialId, deviceToken };
}

export async function getSavedBiometricCredential(): Promise<StoredBiometricCredential | null> {
  try {
    const raw = await SecureStore.getItemAsync(BIOMETRIC_CRED_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredBiometricCredential;
    if (!parsed?.credentialId || !parsed?.deviceToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveBiometricCredential(cred: StoredBiometricCredential): Promise<void> {
  await SecureStore.setItemAsync(BIOMETRIC_CRED_KEY, JSON.stringify(cred));
}

export async function clearBiometricCredential(): Promise<void> {
  await SecureStore.deleteItemAsync(BIOMETRIC_CRED_KEY).catch(() => {});
  await AsyncStorage.removeItem(BIOMETRIC_APPLOCK_KEY).catch(() => {});
}

export async function getBiometricAppLock(): Promise<boolean> {
  try {
    return (await AsyncStorage.getItem(BIOMETRIC_APPLOCK_KEY)) === "true";
  } catch {
    return false;
  }
}

export async function setBiometricAppLock(enabled: boolean): Promise<void> {
  await AsyncStorage.setItem(BIOMETRIC_APPLOCK_KEY, enabled ? "true" : "false");
}
