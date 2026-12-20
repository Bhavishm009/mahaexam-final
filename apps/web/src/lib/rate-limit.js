import { redisIncrWithTtl } from "@/lib/redis";

const memory = globalThis.__mahaExamRateLimit || new Map();
globalThis.__mahaExamRateLimit = memory;
const MAX_LOCAL_RATE_LIMIT_KEYS = 2000;

function pruneMemoryMap(now) {
  if (memory.size < MAX_LOCAL_RATE_LIMIT_KEYS) return;
  for (const [k, v] of memory.entries()) {
    if (!v || now > v.resetAt) {
      memory.delete(k);
    }
    if (memory.size < MAX_LOCAL_RATE_LIMIT_KEYS * 0.75) break;
  }
  if (memory.size >= MAX_LOCAL_RATE_LIMIT_KEYS) {
    const oldest = memory.keys().next().value;
    if (oldest !== undefined) memory.delete(oldest);
  }
}

export function rateLimit(key, limit = 60, windowMs = 60000) {
  const now = Date.now();
  pruneMemoryMap(now);
  const current = memory.get(key);
  if (!current || now > current.resetAt) {
    memory.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, allowed: true, remaining: Math.max(0, limit - 1), resetInMs: windowMs };
  }
  current.count += 1;
  const ok = current.count <= limit;
  return {
    ok,
    allowed: ok,
    remaining: Math.max(0, limit - current.count),
    resetInMs: Math.max(0, current.resetAt - now),
  };
}

export async function distributedRateLimit(key, limit = 60, windowMs = 60000) {
  const redisResult = await redisIncrWithTtl(`rl:${key}`, windowMs);
  if (redisResult) {
    const ok = redisResult.count <= limit;
    return {
      ok,
      allowed: ok,
      remaining: Math.max(0, limit - redisResult.count),
      resetInMs: redisResult.resetInMs,
    };
  }
  return rateLimit(key, limit, windowMs);
}
