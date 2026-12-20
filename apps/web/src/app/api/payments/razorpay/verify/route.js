import { NextResponse } from "next/server";
import { getSessionFromRequest } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { verifyCheckoutSignature, razorpayRequest } from "@/lib/razorpay";

const ALLOWED_BUYER_ROLES = ["STUDENT", "SUPER_ADMIN", "ADMIN", "COACHING_ADMIN", "TEACHER"];

export async function POST(request) {
  const s = await getSessionFromRequest(request);
  if (!s || !s.sub || !ALLOWED_BUYER_ROLES.includes(s.role)) {
    return NextResponse.json({ error: "Student login required" }, { status: 401 });
  }
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = await request.json();
    if (!verifyCheckoutSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
      return NextResponse.json({ error: "Invalid payment signature" }, { status: 400 });
    }
    const po = await prisma.paymentOrder.findUnique({
      where: { providerOrderId: razorpay_order_id },
    });
    if (!po || po.userId !== s.sub) {
      return NextResponse.json({ error: "Payment order not found" }, { status: 404 });
    }
    const payment = await razorpayRequest(`/payments/${razorpay_payment_id}`);
    if (payment.order_id !== razorpay_order_id) {
      return NextResponse.json({ error: "Order mismatch" }, { status: 400 });
    }
    if (!["captured", "authorized"].includes(payment.status)) {
      return NextResponse.json({ error: `Payment status: ${payment.status}` }, { status: 400 });
    }
    const result = await prisma.$transaction(async (tx) => {
      const updated = await tx.paymentOrder.update({
        where: { id: po.id },
        data: {
          providerPaymentId: razorpay_payment_id,
          status: payment.status === "captured" ? "CAPTURED" : "AUTHORIZED",
          paidAt: payment.status === "captured" ? new Date() : null,
        },
      });
      if (["captured", "authorized"].includes(payment.status) && po.examId) {
        await tx.examPurchase.upsert({
          where: { userId_examId: { userId: s.sub, examId: po.examId } },
          update: {
            paymentOrderId: po.id,
            status: "PAID",
            amount: po.amount,
            currency: po.currency,
          },
          create: {
            userId: s.sub,
            examId: po.examId,
            paymentOrderId: po.id,
            status: "PAID",
            amount: po.amount,
            currency: po.currency,
          },
        });
        await tx.examEntitlement.upsert({
          where: { studentId_examId: { studentId: s.sub, examId: po.examId } },
          update: {
            status: "ACTIVE",
            source: "PAYMENT",
          },
          create: {
            studentId: s.sub,
            examId: po.examId,
            status: "ACTIVE",
            source: "PAYMENT",
          },
        });
      }
      return updated;
    });
    return NextResponse.json({ success: true, status: result.status, examId: po.examId });
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }
}
