import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendOtpEmail } from "@/lib/email-service";
import { distributedRateLimit } from "@/lib/rate-limit";
import { redisGet, redisSet } from "@/lib/redis";
import { findUserByResetIdentifier, hashResetOtp, maskEmail } from "@/lib/password-reset";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const identifier = String(body.identifier || body.email || body.phone || "").trim();
    if (!identifier) {
      return NextResponse.json(
        { error: "कृपया ईमेल पत्ता किंवा मोबाईल क्रमांक प्रविष्ट करा." },
        { status: 400 },
      );
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const [ipLimit, idLimit] = await Promise.all([
      distributedRateLimit(`pwd-forgot-ip:${ip}`, 10, 300000),
      distributedRateLimit(`pwd-forgot-id:${identifier.toLowerCase()}`, 3, 180000),
    ]);
    if (!ipLimit.ok || !idLimit.ok) {
      return NextResponse.json(
        { error: "खूप जास्त प्रयत्न झाले आहेत. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा." },
        { status: 429 },
      );
    }

    const user = await findUserByResetIdentifier(identifier);
    if (user && user.status === "ACTIVE" && user.email) {
      const cleanEmail = user.email.toLowerCase().trim();
      const redisKey = `pwd_reset:${cleanEmail}`;
      const existing = await redisGet(redisKey);

      if (existing && Date.now() - Number(existing.createdAt || 0) < 45000) {
        const waitSecs = Math.ceil((45000 - (Date.now() - Number(existing.createdAt || 0))) / 1000);
        return NextResponse.json(
          { error: `कृपया ${waitSecs} सेकंद प्रतीक्षा करा.` },
          { status: 429 },
        );
      }

      const otp = String(crypto.randomInt(100000, 999999));
      await redisSet(
        redisKey,
        {
          userId: user.id,
          email: cleanEmail,
          otpHash: hashResetOtp(cleanEmail, otp),
          createdAt: Date.now(),
          expiresAt: Date.now() + 10 * 60 * 1000,
          attempts: 0,
        },
        600,
      );

      const mailRes = await sendOtpEmail({
        to: cleanEmail,
        otp,
        userName: user.name || "MahaExam User",
      });

      await prisma.emailDelivery
        .create({
          data: {
            userId: user.id,
            email: cleanEmail,
            template: "PASSWORD_RESET_OTP",
            subject: `${otp} हा तुमचा MahaExam पासवर्ड रिसेट OTP आहे`,
            status: mailRes?.success ? "SENT" : "FAILED",
            sentAt: new Date(),
          },
        })
        .catch(() => {});

      if (!mailRes?.success && process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "ईमेल पाठवण्यात अडचण आली. कृपया थोड्या वेळाने प्रयत्न करा." },
          { status: 503 },
        );
      }

      return NextResponse.json({
        success: true,
        maskedEmail: maskEmail(cleanEmail),
        expiresInMinutes: 10,
        message: `तुमच्या ईमेलवर (${maskEmail(cleanEmail)}) ६-अंकी OTP पाठवण्यात आला आहे.`,
      });
    }

    return NextResponse.json({
      success: true,
      expiresInMinutes: 10,
      message: "जर खाते नोंदणीकृत असेल तर ६-अंकी OTP तुमच्या ईमेलवर पाठवण्यात आला आहे.",
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: "OTP पाठवताना तांत्रिक अडचण आली. कृपया पुन्हा प्रयत्न करा." },
      { status: 500 },
    );
  }
}
