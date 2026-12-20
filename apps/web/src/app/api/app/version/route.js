import { announceRelease } from "@/lib/release-announcement";
import { cacheGetOrSet } from "@/lib/redis";
import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { getSessionFromRequest } from "@/lib/auth";
import { getBaseUrl } from "@/lib/base-url";
import bundledManifest from "../../../../../public/downloads/version.json";

export const dynamic = "force-dynamic";

function readReleaseManifest() {
  const baseUrl = getBaseUrl();
  const manifestPath = path.join(process.cwd(), "public", "downloads", "version.json");
  let fileManifest = bundledManifest;
  try {
    if (fs.existsSync(manifestPath)) {
      fileManifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    }
  } catch {}

  return {
    appId: "com.mahaexam.app",
    latestVersionCode: Number(
      process.env.ANDROID_LATEST_VERSION_CODE || fileManifest.latestVersionCode || 1,
    ),
    latestVersionName:
      process.env.ANDROID_LATEST_VERSION_NAME || fileManifest.latestVersionName || "1.0.0",
    minSupportedVersionCode: Number(
      process.env.ANDROID_MIN_VERSION_CODE || fileManifest.minSupportedVersionCode || 1,
    ),
    forceUpdate: process.env.ANDROID_FORCE_UPDATE === "true" || Boolean(fileManifest.forceUpdate),
    apkUrl:
      process.env.ANDROID_APK_URL ||
      fileManifest.apkUrl ||
      `${baseUrl}/downloads/mahaexam-latest.apk`,
    releaseNotes:
      fileManifest.releaseNotes ||
      "MahaExam Android release with real exam bank, instant notifications, role-based access, and auto-update support.",
    releaseNotesMr:
      fileManifest.releaseNotesMr ||
      "अस्सल सराव प्रश्नसंच, त्वरित नोटिफिकेशन्स, भूमिका व परवानग्या आणि ऑटो-अपडेट सुविधेसह महाएक्झाम अँड्रॉइड अ‍ॅप.",
    fileSizeBytes: Number(fileManifest.fileSizeBytes || 0),
    publishedAt: fileManifest.publishedAt || new Date().toISOString(),
  };
}

export async function GET(request) {
  const started = performance.now();
  const { searchParams } = new URL(request.url);
  const currentCode = Number(searchParams.get("versionCode") || 0);
  const manifest = readReleaseManifest();
  void cacheGetOrSet(`release_announce_v1:${manifest.latestVersionCode}`, 120, async () => {
    await announceRelease(manifest).catch(() => null);
    return { ok: true };
  }).catch(() => {});
  const updateAvailable = currentCode > 0 && manifest.latestVersionCode > currentCode;
  const forceRequired =
    manifest.forceUpdate || (currentCode > 0 && currentCode < manifest.minSupportedVersionCode);

  return NextResponse.json(
    {
      ...manifest,
      currentVersionCode: currentCode || null,
      updateAvailable,
      forceUpdate: forceRequired,
    },
    {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=120",
        "Server-Timing": `version;dur=${(performance.now() - started).toFixed(1)}`,
      },
    },
  );
}

export async function POST(request) {
  const session = await getSessionFromRequest(request);
  if (!session || session.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "Super Admin access required" }, { status: 403 });
  }
  try {
    const body = await request.json();
    const manifestDir = path.join(process.cwd(), "public", "downloads");
    fs.mkdirSync(manifestDir, { recursive: true });
    const manifestPath = path.join(manifestDir, "version.json");
    const existing = readReleaseManifest();
    const updated = {
      ...existing,
      latestVersionCode: Number(body.latestVersionCode || existing.latestVersionCode),
      latestVersionName: body.latestVersionName || existing.latestVersionName,
      minSupportedVersionCode: Number(
        body.minSupportedVersionCode || existing.minSupportedVersionCode,
      ),
      forceUpdate: typeof body.forceUpdate === "boolean" ? body.forceUpdate : existing.forceUpdate,
      apkUrl: body.apkUrl || existing.apkUrl,
      releaseNotes: body.releaseNotes || existing.releaseNotes,
      releaseNotesMr: body.releaseNotesMr || existing.releaseNotesMr,
      fileSizeBytes: Number(body.fileSizeBytes ?? existing.fileSizeBytes),
      publishedAt: new Date().toISOString(),
    };
    fs.writeFileSync(manifestPath, JSON.stringify(updated, null, 2));
    const announcement =
      updated.latestVersionCode > existing.latestVersionCode
        ? await announceRelease(updated).catch(() => ({ failed: true }))
        : null;
    return NextResponse.json({ success: true, manifest: updated, announcement });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
}
