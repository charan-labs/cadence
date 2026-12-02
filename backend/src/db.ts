import { createClient } from '@libsql/client/http';

const rawUrl = Bun.env.TURSO_DATABASE_URL;
const authToken = Bun.env.TURSO_AUTH_TOKEN;

if (!rawUrl || !authToken) {
  throw new Error(
    'Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN in backend/.env'
  );
}

const url = rawUrl.startsWith('libsql://')
  ? rawUrl.replace('libsql://', 'https://')
  : rawUrl;

export const db = createClient({
  url,
  authToken,
});

export async function initDb(): Promise<void> {
  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);
}
