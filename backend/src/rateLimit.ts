import { CORS_HEADERS } from './http';

function envInt(name: string, fallback: number): number {
  const raw = Number(Bun.env[name]);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : fallback;
}

export function getRateLimitConfig() {
  return {
    authWindowMs: envInt('RATE_LIMIT_AUTH_WINDOW_SECONDS', 900) * 1000,
    authIpMax: envInt('RATE_LIMIT_AUTH_IP_MAX', 10),
    authAccountMax: envInt('RATE_LIMIT_AUTH_ACCOUNT_MAX', 5),
    authBackoffBaseSec: envInt('RATE_LIMIT_AUTH_BACKOFF_BASE_SECONDS', 2),
    authBackoffMaxSec: envInt('RATE_LIMIT_AUTH_BACKOFF_MAX_SECONDS', 300),
    publicWindowMs: envInt('RATE_LIMIT_PUBLIC_WINDOW_SECONDS', 60) * 1000,
    publicMax: envInt('RATE_LIMIT_PUBLIC_MAX', 60),
    apiWindowMs: envInt('RATE_LIMIT_API_WINDOW_SECONDS', 60) * 1000,
    apiMax: envInt('RATE_LIMIT_API_MAX', 300),
  };
}

interface SlidingBucket {
  timestamps: number[];
}

interface AuthBackoffBucket {
  failures: number;
  windowStart: number;
  blockedUntil: number;
}

const slidingBuckets = new Map<string, SlidingBucket>();
const authBackoffBuckets = new Map<string, AuthBackoffBucket>();

export function getClientIp(req: Request): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) {
    const first = fwd.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get('x-real-ip')?.trim();
  return realIp || 'unknown';
}

export function checkSlidingWindowLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  const bucket = slidingBuckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);

  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    slidingBuckets.set(key, bucket);
    return { allowed: false, retryAfterSeconds };
  }

  bucket.timestamps.push(now);
  slidingBuckets.set(key, bucket);
  return { allowed: true };
}

export function checkAuthBackoff(
  key: string
): { allowed: true } | { allowed: false; retryAfterSeconds: number } {
  const cfg = getRateLimitConfig();
  const now = Date.now();
  const bucket = authBackoffBuckets.get(key);
  if (!bucket) return { allowed: true };

  if (now - bucket.windowStart > cfg.authWindowMs) {
    authBackoffBuckets.delete(key);
    return { allowed: true };
  }

  if (now < bucket.blockedUntil) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((bucket.blockedUntil - now) / 1000)
    );
    return { allowed: false, retryAfterSeconds };
  }

  return { allowed: true };
}

export function recordAuthFailure(key: string, maxBeforeBackoff: number): void {
  const cfg = getRateLimitConfig();
  const now = Date.now();
  const existing = authBackoffBuckets.get(key);
  const bucket: AuthBackoffBucket =
    existing && now - existing.windowStart <= cfg.authWindowMs
      ? existing
      : { failures: 0, windowStart: now, blockedUntil: 0 };

  bucket.failures += 1;
  if (bucket.failures >= maxBeforeBackoff) {
    const exponent = bucket.failures - maxBeforeBackoff;
    const delaySec = Math.min(
      cfg.authBackoffMaxSec,
      cfg.authBackoffBaseSec * Math.pow(2, exponent)
    );
    bucket.blockedUntil = now + delaySec * 1000;
  }

  authBackoffBuckets.set(key, bucket);
}

export function resetAuthBackoff(key: string): void {
  authBackoffBuckets.delete(key);
}

export function rateLimitResponse(
  retryAfterSeconds: number,
  message = 'Too many requests. Please try again later.'
): Response {
  return new Response(
    JSON.stringify({
      error: `${message} Retry in ${retryAfterSeconds}s.`,
      retryAfterSeconds,
    }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(retryAfterSeconds),
        ...CORS_HEADERS,
      },
    }
  );
}
