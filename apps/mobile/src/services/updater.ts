import { Linking, Platform } from "react-native";
import * as Application from "expo-application";
import { File, Paths } from "expo-file-system";
import * as IntentLauncher from "expo-intent-launcher";
import * as Updates from "expo-updates";

export function getInstalledVersionInfo() {
  const code = Number(Application.nativeBuildVersion || "1") || 1;
  const name = Application.nativeApplicationVersion || "1.0.0";
  return { versionCode: code, versionName: name };
}

export async function checkOtaUpdateSilently(): Promise<boolean> {
  if (__DEV__) return false;
  try {
    const check = await Updates.checkForUpdateAsync();
    if (check.isAvailable) {
      await Updates.fetchUpdateAsync();
      await Updates.reloadAsync();
      return true;
    }
  } catch {}
  return false;
}

export async function downloadAndInstallApk(
  apkUrl: string,
  onProgress: (percent: number) => void,
): Promise<{ fileUri: string; openedInBrowser?: boolean }> {
  if (Platform.OS !== "android") {
    throw new Error("APK installation is only supported on Android devices.");
  }

  const sep = apkUrl.includes("?") ? "&" : "?";
  const cacheBustedUrl = `${apkUrl}${sep}t=${Date.now()}`;
  const dest = new File(Paths.cache, "mahaexam-latest.apk");

  let lastError: unknown = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      if (dest.exists) {
        try {
          dest.delete();
        } catch {}
      }
      onProgress(1);
      const task = File.createDownloadTask(cacheBustedUrl, dest, {
        headers: {
          "Accept-Encoding": "identity",
          Connection: "close",
        },
        onProgress: ({ bytesWritten, totalBytes }) => {
          if (totalBytes > 0) {
            onProgress(Math.min(100, Math.round((bytesWritten * 100) / totalBytes)));
          }
        },
      });

      const downloadedFile = await task.downloadAsync();
      const target = downloadedFile || dest;
      const uriToOpen = target.contentUri || target.uri;

      await IntentLauncher.startActivityAsync("android.intent.action.VIEW", {
        data: uriToOpen,
        flags: 1 | 268435456, // FLAG_GRANT_READ_URI_PERMISSION | FLAG_ACTIVITY_NEW_TASK
        type: "application/vnd.android.package-archive",
      });

      return { fileUri: uriToOpen };
    } catch (err) {
      lastError = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 800));
      }
    }
  }

  // Fallback to Android system browser / DownloadManager when in-app HTTP socket aborts
  const canOpen = await Linking.canOpenURL(apkUrl).catch(() => false);
  if (canOpen) {
    onProgress(100);
    await Linking.openURL(apkUrl);
    return { fileUri: apkUrl, openedInBrowser: true };
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Unable to download APK update. Please try again.");
}
