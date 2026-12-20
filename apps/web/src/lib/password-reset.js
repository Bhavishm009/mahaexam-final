import crypto from "node:crypto";
import { prisma } from "@/lib/db";

export function hashResetOtp(email, otp) {
  const secret = process.env.AUTH_SECRET || "mahaexam-reset-secret";
  return crypto.createHmac("sha256", secret).update(`${email}:${otp}`).digest("hex");
}

export function maskEmail(email) {
  const [local, domain] = String(email || "").split("@");
  if (!local || !domain) return "";
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export async function findUserByResetIdentifier(rawIdentifier) {
  const identifier = String(rawIdentifier || "").trim();
  if (!identifier) return null;

  const numericOnly = identifier.replace(/\D/g, "");
  const cleanPhone =
    numericOnly.length === 10
      ? numericOnly
      : numericOnly.length === 12 && numericOnly.startsWith("91")
        ? numericOnly.slice(2)
        : null;

  return prisma.user.findFirst({
    where: {
      OR: [
        { email: { equals: identifier, mode: "insensitive" } },
        ...(cleanPhone
          ? [{ phone: cleanPhone }, { phone: identifier }, { phone: `+91${cleanPhone}` }]
          : [{ phone: identifier }]),
      ],
    },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      status: true,
    },
  });
}
