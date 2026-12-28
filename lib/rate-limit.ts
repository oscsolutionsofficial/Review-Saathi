import { createHash } from "node:crypto";

const buckets = new Map<string, { count: number; resetAt: number }>();

const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.replace(/\/$/, "");
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

function allowRequest(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  // Forget finished windows, so many visitors cannot fill the memory.
  if (buckets.size > 5000) for (const [name, bucket] of buckets) if (bucket.resetAt <= now) buckets.delete(name);
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) { buckets.set(key, { count: 1, resetAt: now + windowMs }); return true; }
  if (current.count >= limit) return false;
  current.count += 1;
  return true;
}

/** Check a bucket without consuming an attempt. */
function isRequestAllowed(key: string, limit: number) {
  const current = buckets.get(key);
  return !current || current.resetAt <= Date.now() || current.count < limit;
}

/** Consume one attempt. Call this only after the protected operation fails. */
export async function recordRequestDistributed(key: string, windowMs: number) {
  if (!redisUrl || !redisToken) {
    allowRequest(key, Number.MAX_SAFE_INTEGER, windowMs);
    return;
  }
  try {
    const response = await fetch(`${redisUrl}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${redisToken}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", key], ["EXPIRE", key, Math.ceil(windowMs / 1000)]]),
      cache: "no-store",
    });
    if (!response.ok) allowRequest(key, Number.MAX_SAFE_INTEGER, windowMs);
  } catch {
    allowRequest(key, Number.MAX_SAFE_INTEGER, windowMs);
  }
}

/** Check a distributed bucket without consuming an attempt. */
export async function isRequestAllowedDistributed(key: string, limit: number) {
  if (!redisUrl || !redisToken) return isRequestAllowed(key, limit);
  try {
    const response = await fetch(`${redisUrl}/get/${encodeURIComponent(key)}`, {
      headers: { Authorization: `Bearer ${redisToken}` },
      cache: "no-store",
    });
    if (!response.ok) return isRequestAllowed(key, limit);
    const result = await response.json() as { result?: string | number | null };
    return Number(result?.result ?? 0) < limit;
  } catch {
    return isRequestAllowed(key, limit);
  }
}

export async function allowRequestDistributed(key: string, limit: number, windowMs: number) {
  if (!redisUrl || !redisToken) return allowRequest(key, limit, windowMs);
  try {
    const response = await fetch(`${redisUrl}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${redisToken}`, "Content-Type": "application/json" },
      body: JSON.stringify([["INCR", key], ["EXPIRE", key, Math.ceil(windowMs / 1000)]]),
      cache: "no-store",
    });
    if (!response.ok) return allowRequest(key, limit, windowMs);
    const result = await response.json() as Array<{ result?: number }>;
    return Number(result?.[0]?.result ?? limit + 1) <= limit;
  } catch {
    return allowRequest(key, limit, windowMs);
  }
}

export function requestIp(request: Request) {
  return request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

export function rateLimitHash(value: string) {
  return createHash("sha256").update(value.trim().toLowerCase()).digest("hex");
}
