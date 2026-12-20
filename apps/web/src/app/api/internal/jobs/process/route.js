import crypto from "node:crypto";
import { jwtVerify } from "jose";
import { NextResponse } from "next/server";
import { processPendingJobs } from "@/lib/job-queue";

async function verifyQStashSignature(signature, rawBody) {
  if (!signature) return false;
  const keys = [
    process.env.QSTASH_CURRENT_SIGNING_KEY?.trim(),
    process.env.QSTASH_NEXT_SIGNING_KEY?.trim(),
  ].filter(Boolean);
  if (keys.length === 0) return false;

  const bodyHash = crypto.createHash("sha256").update(rawBody).digest("base64url");
  for (const key of keys) {
    try {
      const { payload } = await jwtVerify(signature, new TextEncoder().encode(key));
      if (payload?.iss === "Upstash" && (!payload?.body || payload.body === bodyHash)) {
        return true;
      }
    } catch {}
  }
  return false;
}

export async function POST(request) {
  const expected = process.env.INTERNAL_CRON_SECRET;
  const auth = request.headers.get("authorization") || "";
  const cronOk = Boolean(expected && auth === `Bearer ${expected}`);

  let qstashOk = false;
  if (!cronOk) {
    const rawBody = await request.text();
    qstashOk = await verifyQStashSignature(request.headers.get("upstash-signature"), rawBody);
  }

  if (!cronOk && !qstashOk) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const results = await processPendingJobs(50);
  return NextResponse.json({ processed: results.length, results });
}
