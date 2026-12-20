import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { razorpayRequest } from "@/lib/razorpay";
import { distributedRateLimit } from "@/lib/rate-limit";

const ALLOWED_BUYER_ROLES = ["STUDENT", "SUPER_ADMIN", "ADMIN", "COACHING_ADMIN", "TEACHER"];

export async function POST(request) {
  const s = await getSessionFromRequest(request);
  if (!s || !s.sub || !ALLOWED_BUYER_ROLES.includes(s.role)) {
    return NextResponse.json({ error: "Student login required" }, { status: 401 });
  }
  const rl = await distributedRateLimit(`rzp-order:${s.sub}`, 20, 60000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Too many payment attempts. Please wait a minute." },
      { status: 429 },
    );
  }
  try {
    const { examId } = await request.json();
    if (!examId) {
      return NextResponse.json({ error: "Exam ID is required" }, { status: 400 });
    }
    const exam = await prisma.exam.findFirst({
      where: { OR: [{ id: examId }, { slug: examId }] },
      select: {
        id: true,
        slug: true,
        title: true,
        price: true,
        isFree: true,
        organizationId: true,
        status: true,
      },
    });
    if (!exam) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 });
    }
    const price = Number(exam.price || 0);
    if (exam.isFree || price <= 0) {
      return NextResponse.json({ error: "This exam is free" }, { status: 400 });
    }
    const existing = await prisma.examPurchase.findUnique({
      where: { userId_examId: { userId: s.sub, examId: exam.id } },
    });
    if (existing?.status === "PAID") {
      return NextResponse.json({ alreadyPurchased: true, examId: exam.id });
    }
    const receipt = `EX-${exam.id.slice(-8)}-${s.sub.slice(-8)}-${Date.now()}`.slice(0, 40);
    const order = await razorpayRequest("/orders", {
      method: "POST",
      body: JSON.stringify({
        amount: Math.round(price * 100),
        currency: "INR",
        receipt,
        notes: { examId: exam.id, userId: s.sub },
      }),
    });
    const saved = await prisma.paymentOrder.create({
      data: {
        userId: s.sub,
        examId: exam.id,
        organizationId: exam.organizationId,
        providerOrderId: order.id,
        amount: order.amount,
        currency: order.currency,
        receipt,
        notes: { examTitle: exam.title },
      },
    });
    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      paymentOrderId: saved.id,
      examId: exam.id,
      examTitle: exam.title,
      userName: s.name || "MahaExam Student",
      userEmail: s.email || "",
    });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
