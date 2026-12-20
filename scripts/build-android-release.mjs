import { spawnSync } from "node:child_process";
import { copyFileSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { fileHash, mobileSourceHash } from "./mobile-release-hash.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const android = path.join(root, "apps/mobile/android");
const downloads = path.join(root, "apps/web/public/downloads");
const manifestPath = path.join(downloads, "version.json");
const config = JSON.parse(readFileSync(path.join(root, "apps/mobile/app.json"), "utf8")).expo;
const gradle = readFileSync(path.join(android, "app/build.gradle"), "utf8");
const code = Number(gradle.match(/versionCode\s+(\d+)/)?.[1]);
const name = gradle.match(/versionName\s+["']([^"']+)["']/)?.[1];
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
if (!code || !name || code !== config.android.versionCode || name !== config.version) {
  throw new Error("Android Gradle and app.json versions must match.");
}
if (code <= manifest.latestVersionCode) {
  throw new Error("Increase the Android version code before publishing a new release.");
}
const windows = process.platform === "win32";
const build = spawnSync(
  windows ? process.env.ComSpec || "cmd.exe" : "./gradlew",
  windows ? ["/d", "/c", "gradlew.bat", ":app:assembleRelease"] : [":app:assembleRelease"],
  {
    cwd: android,
    stdio: "inherit",
  },
);
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status || 1);
const apk = path.join(android, "app/build/outputs/apk/release/app-release.apk");
const size = statSync(apk).size;
copyFileSync(apk, path.join(downloads, "mahaexam-latest.apk"));
writeFileSync(
  manifestPath,
  JSON.stringify(
    {
      ...manifest,
      latestVersionCode: code,
      latestVersionName: name,
      fileSizeBytes: size,
      mobileSourceHash: mobileSourceHash(root),
      apkSha256: fileHash(apk),
      publishedAt: new Date().toISOString(),
      releaseNotes: process.env.ANDROID_RELEASE_NOTES || `MahaExam ${name}: New Android release.`,
      releaseNotesMr:
        process.env.ANDROID_RELEASE_NOTES_MR || `MahaExam ${name}: नवीन अँड्रॉइड आवृत्ती.`,
    },
    null,
    2,
  ) + "\n",
);
console.log(
  "Release APK and version manifest updated in apps/web/public/downloads. Deploy the web app to publish.",
);
