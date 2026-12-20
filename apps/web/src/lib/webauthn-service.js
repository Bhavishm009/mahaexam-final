import crypto from "crypto";
import { prisma } from "@/lib/db";
import { createSessionToken } from "@/lib/auth";
import { redisDel, redisGet, redisSet } from "@/lib/redis";

const RP_NAME = "MahaExam Platform";

async function consumeChallengeIfPresent(clientDataB64, expectedType) {
  if (!clientDataB64) return;
  let parsed;
  try {
    const jsonStr = Buffer.from(clientDataB64, "base64").toString("utf8");
    parsed = JSON.parse(jsonStr);
  } catch {
    throw new Error("Invalid WebAuthn clientDataJSON");
  }
  if (expectedType && parsed?.type !== expectedType) {
    throw new Error("Invalid WebAuthn ceremony type");
  }
  if (parsed?.challenge) {
    const key = `webauthn_chal:${parsed.challenge}`;
    const saved = await redisGet(key);
    if (!saved) {
      throw new Error("Passkey challenge expired. Please retry.");
    }
    await redisDel(key);
  }
}

export async function createPasskeyRegistrationOptions(user, origin) {
  const challenge = crypto.randomBytes(32).toString("base64url");
  await redisSet(`webauthn_chal:${challenge}`, { userId: user.id, kind: "register" }, 300);
  const userId = Buffer.from(user.id).toString("base64url");
  const hostname = new URL(origin || "http://localhost:3000").hostname;

  return {
    challenge,
    rp: {
      name: RP_NAME,
      id: hostname === "localhost" ? "localhost" : hostname,
    },
    user: {
      id: userId,
      name: user.email || user.name,
      displayName: user.name,
    },
    pubKeyCredParams: [
      { alg: -7, type: "public-key" }, // ES256
      { alg: -257, type: "public-key" }, // RS256
    ],
    authenticatorSelection: {
      authenticatorAttachment: "platform", // Fingerprint / Touch ID / Face ID / Windows Hello
      userVerification: "preferred",
      residentKey: "preferred",
    },
    timeout: 60000,
    attestation: "none",
  };
}

export async function savePasskeyCredential(userId, credentialData) {
  const { id, rawId, response } = credentialData;
  await consumeChallengeIfPresent(response?.clientDataJSON, "webauthn.create");

  const credentialId = id || rawId;
  if (!credentialId) {
    throw new Error("Invalid passkey payload: missing credential ID");
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, status: true },
  });
  if (!user || user.status !== "ACTIVE") {
    const err = new Error("Session expired or account not found. Please sign in again.");
    err.status = 401;
    throw err;
  }

  const publicKey = response?.publicKey || Buffer.from(rawId || id).toString("base64");

  const credential = await prisma.passkeyCredential.upsert({
    where: { credentialId },
    update: {
      userId,
      publicKey,
      transports: JSON.stringify(response?.transports || ["internal"]),
    },
    create: {
      userId,
      credentialId,
      publicKey,
      deviceType: "platform_biometric",
      backedUp: true,
      transports: JSON.stringify(response?.transports || ["internal"]),
    },
  });

  return credential;
}

export async function createPasskeyLoginOptions(origin, identifier) {
  const challenge = crypto.randomBytes(32).toString("base64url");
  await redisSet(`webauthn_chal:${challenge}`, { kind: "login" }, 300);
  const hostname = new URL(origin || "http://localhost:3000").hostname;

  let allowCredentials = [];
  const loginIdentifier = (identifier || "").trim();
  if (loginIdentifier) {
    const numericOnly = loginIdentifier.replace(/\D/g, "");
    const cleanPhone =
      numericOnly.length === 10
        ? numericOnly
        : numericOnly.length === 12 && numericOnly.startsWith("91")
          ? numericOnly.slice(2)
          : null;

    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: { equals: loginIdentifier, mode: "insensitive" } },
          ...(cleanPhone
            ? [{ phone: cleanPhone }, { phone: loginIdentifier }, { phone: `+91${cleanPhone}` }]
            : [{ phone: loginIdentifier }]),
        ],
      },
      include: { passkeys: true },
    });
    if (user && user.passkeys && user.passkeys.length > 0) {
      allowCredentials = user.passkeys
        .filter((p) => !String(p.deviceType || "").startsWith("android_biometric"))
        .map((p) => ({
          id: p.credentialId,
          type: "public-key",
        }));
    }
  }

  return {
    challenge,
    rpId: hostname === "localhost" ? "localhost" : hostname,
    allowCredentials,
    userVerification: "preferred",
    timeout: 60000,
  };
}

export async function verifyPasskeyLoginAndCreateSession(credentialData) {
  const { id, rawId, response } = credentialData;
  await consumeChallengeIfPresent(response?.clientDataJSON, "webauthn.get");

  const credentialId = id || rawId;

  if (!credentialId) {
    throw new Error("Invalid credential data");
  }

  // Look up passkey in DB
  const passkey = await prisma.passkeyCredential.findFirst({
    where: {
      OR: [{ credentialId }, ...(rawId ? [{ credentialId: rawId }] : [])],
    },
    include: {
      user: {
        include: { organization: true },
      },
    },
  });

  if (!passkey || !passkey.user) {
    throw new Error("No registered biometric credential found for this device");
  }

  const user = passkey.user;
  if (user.status === "SUSPENDED") {
    throw new Error("Your account is suspended. Please contact support.");
  }

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  // Create JWT session
  const token = await createSessionToken({
    id: user.id,
    sub: user.id,
    email: user.email,
    role: user.role,
    organizationId: user.organizationId,
    name: user.name,
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      organizationId: user.organizationId,
      organizationName: user.organization?.name,
    },
    token,
  };
}
