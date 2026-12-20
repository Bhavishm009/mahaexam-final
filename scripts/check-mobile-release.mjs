import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fileHash, mobileSourceHash } from "./mobile-release-hash.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(
  readFileSync(path.join(root, "apps/web/public/downloads/version.json"), "utf8"),
);
const config = JSON.parse(readFileSync(path.join(root, "apps/mobile/app.json"), "utf8")).expo;
if (
  manifest.latestVersionCode !== config.android.versionCode ||
  manifest.latestVersionName !== config.version ||
  manifest.mobileSourceHash !== mobileSourceHash(root) ||
  manifest.apkSha256 !== fileHash(path.join(root, "apps/web/public/downloads/mahaexam-latest.apk"))
) {
  console.error(
    "Android release is out of date. Run npm run mobile:release and commit the APK and version manifest with the mobile changes.",
  );
  process.exit(1);
}
console.log("Android release matches the mobile source and APK.");
