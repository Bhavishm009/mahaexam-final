import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { sendOtpEmail } from "@/lib/email-service";
import { prisma } from "@/lib/db";
import { redisGet, redisSet } from "@/lib/redis";
import { distributedRateLimit } from "@/lib/rate-limit";

export async function POST(request) {
  try {
    const { email, name = "Student" } = await request.json();

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return NextResponse.json({ error: "Valid email address is required" }, { status: 400 });
    }

    const cleanEmail = email.toLowerCase().trim();
    const rl = await distributedRateLimit(`otp-send:${cleanEmail}`, 3, 180000);
    if (!rl.ok) {
      return NextResponse.json({ error: "कृपया थोड्या वेळाने पुन्हा OTP मागवा." }, { status: 429 });
    }

    const key = `otp_verify:${cleanEmail}`;
    const existing = await redisGet(key);
    if (existing && Date.now() - Number(existing.createdAt || 0) < 45000) {
      const waitSecs = Math.ceil((45000 - (Date.now() - Number(existing.createdAt || 0))) / 1000);
      return NextResponse.json(
        { error: `कृपया ${waitSecs} सेकंद प्रतीक्षा करा.` },
        { status: 429 },
      );
    }

    const otp = String(crypto.randomInt(100000, 999999));
    const expiresAt = Date.now() + 10 * 60 * 1000;

    await redisSet(
      key,
      {
        otp,
        expiresAt,
        createdAt: Date.now(),
        attempts: 0,
      },
      600,
    );

    await sendOtpEmail({
      to: cleanEmail,
      otp,
      userName: name,
    });

    try {
      const user = await prisma.user.findUnique({ where: { email: cleanEmail } });
      await prisma.emailDelivery.create({
        data: {
          userId: user?.id || null,
          email: cleanEmail,
          template: "OTP_VERIFICATION",
          subject: `${otp} हा तुमचा MahaExam पडताळणी OTP आहे`,
          status: "SENT",
          sentAt: new Date(),
        },
      });
    } catch {}

    return NextResponse.json({
      success: true,
      message: "OTP तुमच्या ईमेलवर पाठवण्यात आला आहे.",
      expiresInMinutes: 10,
    });
  } catch (error) {
    console.error("Error sending OTP:", error);
    return NextResponse.json({ error: "Failed to send OTP. Please try again." }, { status: 500 });
  }
}
