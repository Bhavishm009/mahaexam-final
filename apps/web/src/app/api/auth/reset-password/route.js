import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { distributedRateLimit } from "@/lib/rate-limit";
import { redisDel, redisGet, redisSet } from "@/lib/redis";
import { findUserByResetIdentifier, hashResetOtp } from "@/lib/password-reset";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const identifier = String(body.identifier || body.email || body.phone || "").trim();
    const otp = String(body.otp || "").trim();
    const newPassword = String(body.newPassword || "");

    if (!identifier || !otp || !newPassword) {
      return NextResponse.json(
        { error: "ईमेल/मोबाईल, OTP आणि नवीन पासवर्ड आवश्यक आहे." },
        { status: 400 },
      );
    }

    if (newPassword.length < 6) {
      return NextResponse.json(
        { error: "नवीन पासवर्ड किमान ६ अक्षरांचा असावा (Password must be at least 6 chars)." },
        { status: 400 },
      );
    }

    const rl = await distributedRateLimit(`pwd-reset:${identifier.toLowerCase()}`, 8, 300000);
    if (!rl.ok) {
      return NextResponse.json(
        { error: "खूप जास्त चुकीचे प्रयत्न झाले आहेत. कृपया ५ मिनिटांनी प्रयत्न करा." },
        { status: 429 },
      );
    }

    const user = await findUserByResetIdentifier(identifier);
    if (!user || user.status !== "ACTIVE" || !user.email) {
      return NextResponse.json({ error: "अवैध OTP किंवा खाते सापडले नाही." }, { status: 400 });
    }

    const cleanEmail = user.email.toLowerCase().trim();
    const redisKey = `pwd_reset:${cleanEmail}`;
    const record = await redisGet(redisKey);

    if (!record || Date.now() > Number(record.expiresAt || 0)) {
      await redisDel(redisKey);
      return NextResponse.json(
        { error: "OTP सापडला नाही किंवा कालबाह्य झाला आहे. कृपया नवीन OTP मागवा." },
        { status: 400 },
      );
    }

    if (Number(record.attempts || 0) >= 5) {
      await redisDel(redisKey);
      return NextResponse.json(
        { error: "अनेक चुकीचे OTP प्रयत्न. कृपया नवीन OTP मागवा." },
        { status: 429 },
      );
    }

    const expectedHex = Buffer.from(String(record.otpHash || ""), "hex");
    const candidateHex = Buffer.from(hashResetOtp(cleanEmail, otp), "hex");
    const matches =
      expectedHex.length === candidateHex.length &&
      expectedHex.length > 0 &&
      crypto.timingSafeEqual(expectedHex, candidateHex);

    if (!matches) {
      await redisSet(redisKey, { ...record, attempts: Number(record.attempts || 0) + 1 }, 600);
      return NextResponse.json({ error: "अवैध OTP कोड. कृपया पुन्हा तपासा." }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    await redisDel(redisKey);

    return NextResponse.json({
      success: true,
      message: "पासवर्ड यशस्वीरित्या बदलला आहे! आता नवीन पासवर्डने लॉगिन करा.",
    });
  } catch (error) {
    console.error("Reset password error:", error);
    return NextResponse.json(
      { error: "पासवर्ड बदलताना त्रुटी आली. कृपया पुन्हा प्रयत्न करा." },
      { status: 500 },
    );
  }
}
