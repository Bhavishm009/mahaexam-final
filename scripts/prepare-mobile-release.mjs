import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const configPath = path.join(root, "apps/mobile/app.json");
const gradlePath = path.join(root, "apps/mobile/android/app/build.gradle");
const manifest = JSON.parse(
  readFileSync(path.join(root, "apps/web/public/downloads/version.json"), "utf8"),
);
const config = JSON.parse(readFileSync(configPath, "utf8"));
let gradle = readFileSync(gradlePath, "utf8");
if (config.expo.android.versionCode <= manifest.latestVersionCode) {
  const nextCode = manifest.latestVersionCode + 1;
  const parts = config.expo.version.split(".").map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n)))
    throw new Error("Expected a three-part app version.");
  parts[2]++;
  const version = parts.join(".");
  config.expo.version = version;
  config.expo.android.versionCode = nextCode;
  gradle = gradle
    .replace(/versionCode\s+\d+/, "versionCode " + nextCode)
    .replace(/versionName\s+["'][^"']+["']/, 'versionName "' + version + '"');
  writeFileSync(configPath, JSON.stringify(config, null, 2) + "\n");
  writeFileSync(gradlePath, gradle);
}
const result = spawnSync(process.execPath, [path.join(root, "scripts/build-android-release.mjs")], {
  cwd: root,
  stdio: "inherit",
});
if (result.error) throw result.error;
process.exit(result.status ?? 1);
