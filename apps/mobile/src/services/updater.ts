import { Platform } from "react-native";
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
): Promise<{ fileUri: string }> {
  if (Platform.OS !== "android") {
    throw new Error("APK installation is only supported on Android devices.");
  }
  const dest = new File(Paths.cache, "mahaexam-latest.apk");
  if (dest.exists) {
    try {
      dest.delete();
    } catch {}
  }
  const task = File.createDownloadTask(apkUrl, dest, {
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
}
