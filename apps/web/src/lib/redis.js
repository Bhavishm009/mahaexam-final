import crypto from "node:crypto";

const memoryCache = globalThis.__mahaExamMemoryCache || new Map();
globalThis.__mahaExamMemoryCache = memoryCache;
const MAX_LOCAL_CACHE_ENTRIES = 500;

function getRedisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

export function isRedisConfigured() {
  return Boolean(getRedisConfig());
}

export function isQStashConfigured() {
  return Boolean(process.env.QSTASH_TOKEN?.trim());
}

function pruneLocalCacheIfNeeded() {
  if (memoryCache.size < MAX_LOCAL_CACHE_ENTRIES) return;
  const now = Date.now();
  for (const [k, entry] of memoryCache.entries()) {
    if (!entry || entry.expiresAt <= now) {
      memoryCache.delete(k);
    }
    if (memoryCache.size < MAX_LOCAL_CACHE_ENTRIES * 0.8) break;
  }
  if (memoryCache.size >= MAX_LOCAL_CACHE_ENTRIES) {
    const oldestKey = memoryCache.keys().next().value;
    if (oldestKey !== undefined) memoryCache.delete(oldestKey);
  }
}

async function upstashCommand(commandArgs) {
  const cfg = getRedisConfig();
  if (!cfg) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1800);
  try {
    const res = await fetch(cfg.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commandArgs),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.result ?? null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function upstashPipeline(commands) {
  const cfg = getRedisConfig();
  if (!cfg) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1800);
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(commands),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function redisGet(key) {
  const cachedLocal = memoryCache.get(key);
  if (cachedLocal && cachedLocal.expiresAt > Date.now()) {
    return cachedLocal.value;
  }

  const raw = await upstashCommand(["GET", key]);
  if (raw === null || raw === undefined) return null;

  try {
    const parsed = JSON.parse(raw);
    pruneLocalCacheIfNeeded();
    memoryCache.set(key, { value: parsed, expiresAt: Date.now() + 15000 });
    return parsed;
  } catch {
    return raw;
  }
}

export async function redisSet(key, value, ttlSeconds = 60) {
  const safeTtl = Math.max(1, Math.min(Number(ttlSeconds || 60), 300));
  const serialized = typeof value === "string" ? value : JSON.stringify(value);
  pruneLocalCacheIfNeeded();
  memoryCache.set(key, {
    value,
    expiresAt: Date.now() + Math.min(safeTtl, 45) * 1000,
  });

  if (isRedisConfigured()) {
    await upstashCommand(["SET", key, serialized, "EX", String(safeTtl)]);
  }
  return true;
}

export async function redisDel(...keys) {
  for (const key of keys) {
    memoryCache.delete(key);
  }
  if (keys.length > 0 && isRedisConfigured()) {
    await upstashCommand(["DEL", ...keys]);
  }
}

const inflightLoads = globalThis.__mahaExamInflightLoads || new Map();
globalThis.__mahaExamInflightLoads = inflightLoads;

export async function cacheGetOrSet(key, ttlSeconds, loader) {
  const existing = await redisGet(key);
  if (existing !== null && existing !== undefined) {
    return { data: existing, cacheHit: true };
  }

  let promise = inflightLoads.get(key);
  const isLeader = !promise;
  if (!promise) {
    promise = (async () => {
      try {
        const fresh = await loader();
        if (fresh !== null && fresh !== undefined) {
          await redisSet(key, fresh, ttlSeconds);
          await redisSet(
            `${key}:stale`,
            fresh,
            Math.min(Math.max(Number(ttlSeconds || 60) * 2, 60), 180),
          );
        }
        return fresh;
      } catch (err) {
        const stale = await redisGet(`${key}:stale`);
        if (stale !== null && stale !== undefined) {
          return stale;
        }
        throw err;
      } finally {
        inflightLoads.delete(key);
      }
    })();
    inflightLoads.set(key, promise);
  }

  const data = await promise;
  return { data, cacheHit: !isLeader };
}

export async function redisIncrWithTtl(key, windowMs) {
  const windowSeconds = Math.max(1, Math.ceil(windowMs / 1000));
  const results = await upstashPipeline([
    ["INCR", key],
    ["PTTL", key],
  ]);
  if (!Array.isArray(results) || results.length < 2) return null;

  const count = Number(results[0]?.result ?? 0);
  const pttl = Number(results[1]?.result ?? -1);
  if (pttl < 0) {
    await upstashCommand(["EXPIRE", key, String(windowSeconds)]);
  }
  return {
    count,
    resetInMs: pttl > 0 ? pttl : windowSeconds * 1000,
  };
}

export async function qstashPublish(targetPath, payload, { delaySeconds = 0, dedupKey } = {}) {
  const token = process.env.QSTASH_TOKEN?.trim();
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://mahaexam-final.vercel.app").replace(
    /\/+$/,
    "",
  );
  if (!token) {
    return { queued: false, driver: "inline" };
  }

  const destinationUrl = targetPath.startsWith("http")
    ? targetPath
    : `${baseUrl}${targetPath.startsWith("/") ? targetPath : `/${targetPath}`}`;
  const qstashBase = (process.env.QSTASH_URL || "https://qstash.upstash.io").replace(/\/+$/, "");
  const qstashEndpoint = `${qstashBase}/v2/publish/${destinationUrl}`;

  const headers = {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "Upstash-Retries": "3",
  };
  if (delaySeconds > 0) {
    headers["Upstash-Delay"] = `${Math.floor(delaySeconds)}s`;
  }
  if (dedupKey) {
    headers["Upstash-Deduplication-Id"] = dedupKey;
  } else {
    headers["Upstash-Deduplication-Id"] = crypto
      .createHash("sha256")
      .update(`${targetPath}:${JSON.stringify(payload)}`)
      .digest("hex")
      .slice(0, 32);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2000);
  try {
    const res = await fetch(qstashEndpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) {
      return { queued: false, driver: "qstash_error", status: res.status };
    }
    const body = await res.json();
    return { queued: true, driver: "qstash", messageId: body?.messageId || null };
  } catch {
    return { queued: false, driver: "qstash_timeout" };
  } finally {
    clearTimeout(timeout);
  }
}
