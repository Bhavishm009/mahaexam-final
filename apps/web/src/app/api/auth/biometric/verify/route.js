import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { COOKIE, createSessionToken, sessionCookieOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { distributedRateLimit } from "@/lib/rate-limit";
import { redisDel, redisGet } from "@/lib/redis";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const credentialId = String(body.credentialId || "").trim();
    const challenge = String(body.challenge || "").trim();
    const deviceToken = String(body.deviceToken || "").trim();

    if (!credentialId || !challenge || !deviceToken) {
      return NextResponse.json({ error: "Missing biometric verification proof" }, { status: 400 });
    }

    const rl = await distributedRateLimit(`bio-verify:${credentialId}`, 15, 60000);
    if (!rl.ok) {
      return NextResponse.json({ error: "Too many biometric login attempts" }, { status: 429 });
    }

    const chalKey = `bio_chal:${credentialId}:${challenge}`;
    const chalData = await redisGet(chalKey);
    if (!chalData) {
      return NextResponse.json(
        { error: "Biometric session challenge expired. Please try again." },
        { status: 401 },
      );
    }
    await redisDel(chalKey);

    const passkey = await prisma.passkeyCredential.findUnique({
      where: { credentialId },
      include: {
        user: {
          include: { organization: true },
        },
      },
    });

    if (!passkey || !passkey.user || passkey.user.id !== chalData.userId) {
      return NextResponse.json({ error: "Biometric passkey not registered" }, { status: 401 });
    }

    const expectedBuf = Buffer.from(passkey.publicKey || "", "hex");
    const candidateBuf = crypto.createHash("sha256").update(deviceToken).digest();
    const proofValid =
      expectedBuf.length === candidateBuf.length &&
      expectedBuf.length > 0 &&
      crypto.timingSafeEqual(expectedBuf, candidateBuf);

    if (!proofValid) {
      return NextResponse.json({ error: "Invalid biometric credential proof" }, { status: 401 });
    }

    if (passkey.user.status !== "ACTIVE") {
      return NextResponse.json({ error: "Account is suspended" }, { status: 403 });
    }

    await prisma.user
      .update({ where: { id: passkey.user.id }, data: { lastLoginAt: new Date() } })
      .catch(() => {});

    const user = {
      id: passkey.user.id,
      name: passkey.user.name,
      email: passkey.user.email,
      phone: passkey.user.phone,
      role: passkey.user.role,
      organizationId: passkey.user.organizationId,
      organizationName: passkey.user.organization?.name || null,
    };

    const token = await createSessionToken(user);
    const response = NextResponse.json({ success: true, user, token });
    response.cookies.set(COOKIE, token, sessionCookieOptions());
    return response;
  } catch (err) {
    console.error("Biometric verify error:", err);
    return NextResponse.json({ error: err.message || "Biometric sign-in failed" }, { status: 500 });
  }
}
