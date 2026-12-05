import { db } from './db';

const rawJwtSecret = Bun.env.JWT_SECRET?.trim();
if (!rawJwtSecret || rawJwtSecret.length < 16) {
  throw new Error(
    'Missing or weak JWT_SECRET environment variable (must be at least 16 characters).'
  );
}
const JWT_SECRET = rawJwtSecret;

const DEFAULT_JWT_TTL_SECONDS = Number(
  Bun.env.JWT_TTL_SECONDS ?? 60 * 60 * 24
);

export interface TokenPayload {
  jti: string;
  sub: string;
  email: string;
  name: string;
  roleId: string;
  role: string;
  permissions: string[];
  iat: number;
  exp: number;
}

function toBase64Url(input: Uint8Array | string): string {
  const bytes =
    typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLength = (4 - (padded.length % 4)) % 4;
  return atob(padded + '='.repeat(padLength));
}

async function getSigningKey(): Promise<CryptoKey> {
  const keyData = new TextEncoder().encode(JWT_SECRET);
  return crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export async function signToken(
  payload: Omit<TokenPayload, 'jti' | 'iat' | 'exp'>,
  ttlSeconds = DEFAULT_JWT_TTL_SECONDS
): Promise<{ token: string; jti: string; expiresAt: number }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const jti = crypto.randomUUID();
  const expiresAt = nowSec + ttlSeconds;

  const header = toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const fullPayload: TokenPayload = {
    ...payload,
    jti,
    iat: nowSec,
    exp: expiresAt,
  };
  const body = toBase64Url(JSON.stringify(fullPayload));
  const data = `${header}.${body}`;

  const key = await getSigningKey();
  const signature = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(data)
  );
  const token = `${data}.${toBase64Url(new Uint8Array(signature))}`;

  // Track issued token so we can blacklist it until its expiration if permissions change
  await purgeExpiredTokenRecords(nowSec);
  await db.execute({
    sql: `
      INSERT INTO issued_tokens (jti, user_id, role_id, expires_at, created_at)
      VALUES (?, ?, ?, ?, ?)
    `,
    args: [
      jti,
      payload.sub,
      payload.roleId,
      expiresAt,
      new Date().toISOString(),
    ],
  });

  return { token, jti, expiresAt };
}

export async function verifyToken(token: string): Promise<TokenPayload | null> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const data = `${header}.${body}`;

    const key = await getSigningKey();
    const sigStr = fromBase64Url(sig);
    const sigBytes = new Uint8Array(sigStr.length);
    for (let i = 0; i < sigStr.length; i++) {
      sigBytes[i] = sigStr.charCodeAt(i);
    }

    const isValid = await crypto.subtle.verify(
      'HMAC',
      key,
      sigBytes,
      new TextEncoder().encode(data)
    );
    if (!isValid) return null;

    const decoded = JSON.parse(fromBase64Url(body)) as TokenPayload;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!decoded.exp || decoded.exp <= nowSec || !decoded.jti) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export async function purgeExpiredTokenRecords(
  nowSec = Math.floor(Date.now() / 1000)
): Promise<void> {
  await db.execute({
    sql: 'DELETE FROM jwt_blacklist WHERE expires_at <= ?',
    args: [nowSec],
  });
  await db.execute({
    sql: 'DELETE FROM issued_tokens WHERE expires_at <= ?',
    args: [nowSec],
  });
}

export async function isTokenBlacklisted(jti: string): Promise<boolean> {
  const nowSec = Math.floor(Date.now() / 1000);
  const res = await db.execute({
    sql: 'SELECT jti FROM jwt_blacklist WHERE jti = ? AND expires_at > ? LIMIT 1',
    args: [jti, nowSec],
  });
  return res.rows.length > 0;
}

export async function blacklistTokenByJti(
  jti: string,
  userId: string,
  expiresAt: number,
  reason = 'logout'
): Promise<void> {
  const nowSec = Math.floor(Date.now() / 1000);
  if (expiresAt <= nowSec) return;

  await db.execute({
    sql: `
      INSERT OR IGNORE INTO jwt_blacklist (jti, user_id, expires_at, reason, created_at)
      VALUES (?, ?, ?, ?, ?)
    `,
    args: [jti, userId, expiresAt, reason, new Date().toISOString()],
  });
  await db.execute({
    sql: 'DELETE FROM issued_tokens WHERE jti = ?',
    args: [jti],
  });
}

export async function blacklistTokensByRole(
  roleId: string,
  reason = 'role_permissions_updated'
): Promise<number> {
  const nowSec = Math.floor(Date.now() / 1000);
  await purgeExpiredTokenRecords(nowSec);

  const active = await db.execute({
    sql: 'SELECT jti, user_id, expires_at FROM issued_tokens WHERE role_id = ? AND expires_at > ?',
    args: [roleId, nowSec],
  });

  const nowIso = new Date().toISOString();
  for (const row of active.rows) {
    await db.execute({
      sql: `
        INSERT OR IGNORE INTO jwt_blacklist (jti, user_id, expires_at, reason, created_at)
        VALUES (?, ?, ?, ?, ?)
      `,
      args: [
        String(row.jti),
        String(row.user_id),
        Number(row.expires_at),
        reason,
        nowIso,
      ],
    });
  }

  await db.execute({
    sql: 'DELETE FROM issued_tokens WHERE role_id = ?',
    args: [roleId],
  });

  return active.rows.length;
}

export async function blacklistTokensByUser(
  userId: string,
  reason = 'user_role_changed'
): Promise<number> {
  const nowSec = Math.floor(Date.now() / 1000);
  await purgeExpiredTokenRecords(nowSec);

  const active = await db.execute({
    sql: 'SELECT jti, user_id, expires_at FROM issued_tokens WHERE user_id = ? AND expires_at > ?',
    args: [userId, nowSec],
  });

  const nowIso = new Date().toISOString();
  for (const row of active.rows) {
    await db.execute({
      sql: `
        INSERT OR IGNORE INTO jwt_blacklist (jti, user_id, expires_at, reason, created_at)
        VALUES (?, ?, ?, ?, ?)
      `,
      args: [
        String(row.jti),
        String(row.user_id),
        Number(row.expires_at),
        reason,
        nowIso,
      ],
    });
  }

  await db.execute({
    sql: 'DELETE FROM issued_tokens WHERE user_id = ?',
    args: [userId],
  });

  return active.rows.length;
}

export async function hashPassword(password: string): Promise<string> {
  return Bun.password.hash(password, {
    algorithm: 'argon2id',
  });
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return Bun.password.verify(password, hash);
}
