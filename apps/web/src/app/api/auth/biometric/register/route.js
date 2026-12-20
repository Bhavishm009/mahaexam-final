import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function POST(request) {
  try {
    const session = await getSessionFromRequest(request);
    if (!session?.sub) {
      return NextResponse.json({ error: "Login required" }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const credentialId = String(body.credentialId || "").trim();
    const deviceToken = String(body.deviceToken || "").trim();
    const deviceName = String(body.deviceName || "Android Device")
      .trim()
      .slice(0, 60);

    if (!credentialId || !deviceToken || deviceToken.length < 32) {
      return NextResponse.json({ error: "Invalid biometric device key payload" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { id: session.sub },
      select: { id: true, status: true },
    });
    if (!user || user.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Session expired or account not found. Please sign out and sign in again." },
        { status: 401 },
      );
    }

    const publicKeyHash = crypto.createHash("sha256").update(deviceToken).digest("hex");

    const saved = await prisma.passkeyCredential.upsert({
      where: { credentialId },
      update: {
        userId: session.sub,
        publicKey: publicKeyHash,
        deviceType: `android_biometric:${deviceName}`,
        backedUp: false,
        transports: JSON.stringify(["internal"]),
      },
      create: {
        userId: session.sub,
        credentialId,
        publicKey: publicKeyHash,
        deviceType: `android_biometric:${deviceName}`,
        backedUp: false,
        transports: JSON.stringify(["internal"]),
      },
    });

    return NextResponse.json({
      success: true,
      credentialId: saved.credentialId,
      message: "Biometric Passkey enabled on this Android device!",
    });
  } catch (err) {
    console.error("Biometric register error:", err);
    return NextResponse.json({ error: err.message || "Registration failed" }, { status: 500 });
  }
}
