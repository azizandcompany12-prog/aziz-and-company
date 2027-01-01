import type { IncomingMessage, ServerResponse } from 'http';

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
  source: 'redis' | 'memory';
}

interface MemoryBucket {
  count: number;
  resetAt: number;
}

const MAX_MEMORY_BUCKETS = 10_000;
const REDIS_TIMEOUT_MS = 1_500;
const memoryBuckets = new Map<string, MemoryBucket>();

export function getClientIp(req: IncomingMessage): string {
  const fwd = req.headers['x-forwarded-for'];
  const first = Array.isArray(fwd) ? fwd[0] : typeof fwd === 'string' ? fwd.split(',')[0] : '';
  return (first || req.socket?.remoteAddress || 'unknown').trim().slice(0, 64);
}

function getUpstashConfig(): { url: string; token: string } | null {
  const rawUrl = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!rawUrl || !token) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
  } catch {
    return null;
  }
  return { url: rawUrl, token };
}

function checkMemoryRateLimit(key: string, maxRequests: number, windowMs: number): RateLimitResult {
  const now = Date.now();
  const entry = memoryBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) {
      // Drop expired buckets first; clear only if still saturated
      for (const [k, v] of memoryBuckets) {
        if (now > v.resetAt) memoryBuckets.delete(k);
      }
      if (memoryBuckets.size >= MAX_MEMORY_BUCKETS) memoryBuckets.clear();
    }
    const resetAt = now + windowMs;
    memoryBuckets.set(key, { count: 1, resetAt });
    return {
      allowed: true,
      limit: maxRequests,
      remaining: Math.max(0, maxRequests - 1),
      resetAt,
      source: 'memory',
    };
  }
  entry.count += 1;
  return {
    allowed: entry.count <= maxRequests,
    limit: maxRequests,
    remaining: Math.max(0, maxRequests - entry.count),
    resetAt: entry.resetAt,
    source: 'memory',
  };
}

async function checkUpstashRateLimit(
  cfg: { url: string; token: string },
  key: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult | null> {
  const windowBucket = Math.floor(Date.now() / windowMs);
  const redisKey = `az:rl:${key}:${windowBucket}`;
  const resetAt = (windowBucket + 1) * windowMs;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REDIS_TIMEOUT_MS);
  try {
    const res = await fetch(`${cfg.url}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', redisKey],
        ['PEXPIRE', redisKey, String(windowMs + 5_000)],
      ]),
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Array<{ result?: unknown }>;
    const count = Number(data?.[0]?.result);
    if (!Number.isFinite(count) || count < 1) return null;
    return {
      allowed: count <= maxRequests,
      limit: maxRequests,
      remaining: Math.max(0, maxRequests - count),
      resetAt,
      source: 'redis',
    };
  } catch {
    // Circuit breaker: never block legitimate shoppers if Redis is slow/unreachable
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkRateLimit(
  bucket: string,
  identifier: string,
  maxRequests: number,
  windowMs: number
): Promise<RateLimitResult> {
  const safeKey = `${bucket}:${identifier}`.slice(0, 160);
  const upstash = getUpstashConfig();
  if (upstash) {
    const redisResult = await checkUpstashRateLimit(upstash, safeKey, maxRequests, windowMs);
    if (redisResult) return redisResult;
  }
  return checkMemoryRateLimit(safeKey, maxRequests, windowMs);
}

export function applyRateLimitHeaders(res: ServerResponse, result: RateLimitResult): void {
  res.setHeader('X-RateLimit-Limit', String(result.limit));
  res.setHeader('X-RateLimit-Remaining', String(result.remaining));
  if (!result.allowed) {
    const retryAfterSec = Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
  }
}
