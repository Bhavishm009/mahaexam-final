import AsyncStorage from "@react-native-async-storage/async-storage";
import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import { Platform } from "react-native";
import type { AppVersionManifestDto } from "@mahaexam/shared";
import { api } from "./api";
import { CHANNELS, getNotificationPermissionStatus, showLocalNotification } from "./notifications";
import { storage } from "./storage";
import { getInstalledVersionInfo } from "./updater";

const TASK = "mahaexam-check-release";
const LAST_NOTIFIED = "mahaexam_last_notified_release";
let notifying: Promise<void> | null = null;

export function notifyForAvailableUpdate(manifest: AppVersionManifestDto): Promise<void> {
  if (notifying) return notifying;
  notifying = (async () => {
    if (!manifest.updateAvailable || !(await getNotificationPermissionStatus())) return;
    const last = Number((await AsyncStorage.getItem(LAST_NOTIFIED)) || 0);
    if (last >= manifest.latestVersionCode) return;
    const language = await storage.getLanguage();
    const shown = await showLocalNotification({
      title:
        language === "mr"
          ? `MahaExam नवीन अपडेट (v${manifest.latestVersionName})`
          : `MahaExam Update Ready (v${manifest.latestVersionName})`,
      body:
        language === "mr"
          ? manifest.releaseNotesMr || manifest.releaseNotes
          : manifest.releaseNotes,
      channelId: CHANNELS.UPDATES,
      tab: "updates",
    });
    if (shown) await AsyncStorage.setItem(LAST_NOTIFIED, String(manifest.latestVersionCode));
  })().finally(() => {
    notifying = null;
  });
  return notifying;
}

TaskManager.defineTask(TASK, async () => {
  try {
    const manifest = await api.checkAppVersion(getInstalledVersionInfo().versionCode);
    await notifyForAvailableUpdate(manifest);
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

export async function registerReleaseChecks() {
  if (Platform.OS !== "android") return;
  try {
    if (!(await TaskManager.isTaskRegisteredAsync(TASK))) {
      await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 60 });
    }
  } catch {}
}
