import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { api } from "./api";
import { storage } from "./storage";
import { getInstalledVersionInfo } from "./updater";
import { getNotificationPermissionStatus } from "./notifications";

export async function registerAndroidPushDevice(authToken?: string | null): Promise<boolean> {
  if (Platform.OS !== "android") return false;
  try {
    const installKey = await storage.getOrCreateInstallKey();
    const notificationsEnabled = await getNotificationPermissionStatus();
    const { versionCode, versionName } = getInstalledVersionInfo();

    let expoToken: string | null = null;
    if (notificationsEnabled) {
      const projectId =
        Constants.easConfig?.projectId ||
        process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
        (await api.fetchPushProject().catch(() => ({ projectId: null }))).projectId;
      if (projectId) {
        try {
          const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
          if (data) expoToken = data;
        } catch {
          expoToken = null;
        }
      }
    }

    await api.registerPushDevice(
      {
        token: expoToken || installKey,
        installKey,
        versionCode,
        versionName,
        pushProvider: expoToken ? "EXPO" : "INSTALL_SYNC",
        notificationsEnabled,
        deviceName: Constants.deviceName || "Android Device",
      },
      authToken,
    );
    return true;
  } catch {
    return false;
  }
}
