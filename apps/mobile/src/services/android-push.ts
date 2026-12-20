import Constants from "expo-constants";
import * as Notifications from "expo-notifications";
import { Platform } from "react-native";
import { api } from "./api";
import { getInstalledVersionInfo } from "./updater";
import { getNotificationPermissionStatus } from "./notifications";

export async function registerAndroidPushDevice(): Promise<boolean> {
  if (Platform.OS !== "android" || !(await getNotificationPermissionStatus())) return false;
  try {
    const projectId =
      Constants.easConfig?.projectId ||
      process.env.EXPO_PUBLIC_EAS_PROJECT_ID ||
      (await api.fetchPushProject()).projectId;
    if (!projectId) return false;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await api.registerPushDevice(token, getInstalledVersionInfo().versionCode);
    return true;
  } catch {
    return false;
  }
}
