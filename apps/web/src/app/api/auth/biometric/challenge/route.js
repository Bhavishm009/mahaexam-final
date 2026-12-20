import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { distributedRateLimit } from "@/lib/rate-limit";
import { redisSet } from "@/lib/redis";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const credentialId = String(body.credentialId || "").trim();
    if (!credentialId) {
      return NextResponse.json({ error: "Biometric credentialId required" }, { status: 400 });
    }

    const rl = await distributedRateLimit(`bio-chal:${credentialId}`, 20, 60000);
    if (!rl.ok) {
      return NextResponse.json({ error: "Too many biometric attempts" }, { status: 429 });
    }

    const passkey = await prisma.passkeyCredential.findUnique({
      where: { credentialId },
      select: { id: true, user: { select: { id: true, status: true } } },
    });

    if (!passkey || !passkey.user || passkey.user.status !== "ACTIVE") {
      return NextResponse.json(
        { error: "Biometric passkey not found on server. Please sign in with password." },
        { status: 404 },
      );
    }

    const challenge = crypto.randomBytes(32).toString("base64url");
    await redisSet(`bio_chal:${credentialId}:${challenge}`, { userId: passkey.user.id }, 90);

    return NextResponse.json({ success: true, challenge });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Challenge failed" }, { status: 500 });
  }
}
