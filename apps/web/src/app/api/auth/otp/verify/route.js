import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { createSessionToken, sessionCookieOptions, COOKIE } from "@/lib/auth";
import { redisDel, redisGet, redisSet } from "@/lib/redis";

export async function POST(request) {
  try {
    const { email, otp, autoLogin = false } = await request.json();

    if (!email || !otp) {
      return NextResponse.json({ error: "Email and OTP are required" }, { status: 400 });
    }

    const cleanEmail = email.toLowerCase().trim();
    const cleanOtp = String(otp).trim();
    const key = `otp_verify:${cleanEmail}`;

    const record = await redisGet(key);
    if (!record) {
      return NextResponse.json(
        { error: "OTP सापडला नाही किंवा कालबाह्य झाला आहे. कृपया नवीन OTP मागवा." },
        { status: 400 },
      );
    }

    if (Date.now() > Number(record.expiresAt || 0)) {
      await redisDel(key);
      return NextResponse.json({ error: "OTP कालबाह्य (expired) झाला आहे." }, { status: 400 });
    }

    if (Number(record.attempts || 0) >= 5) {
      await redisDel(key);
      return NextResponse.json(
        { error: "अनेक चुकीचे प्रयत्न झाले आहेत. कृपया नवीन OTP मागवा." },
        { status: 429 },
      );
    }

    if (record.otp !== cleanOtp) {
      await redisSet(key, { ...record, attempts: Number(record.attempts || 0) + 1 }, 600);
      return NextResponse.json({ error: "अवैध OTP कोड. कृपया पुन्हा तपासा." }, { status: 400 });
    }

    await redisDel(key);

    const user = await prisma.user.findUnique({
      where: { email: cleanEmail },
      include: { organization: true },
    });

    const response = NextResponse.json({
      success: true,
      verified: true,
      user: user
        ? {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            organizationId: user.organizationId,
          }
        : null,
    });

    if (autoLogin && user) {
      const token = await createSessionToken(user);
      response.cookies.set(COOKIE, token, sessionCookieOptions());
    }

    return response;
  } catch (error) {
    console.error("Error verifying OTP:", error);
    return NextResponse.json({ error: "Failed to verify OTP." }, { status: 500 });
  }
}
