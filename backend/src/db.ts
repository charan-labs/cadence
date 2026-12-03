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
    CREATE TABLE IF NOT EXISTS roles (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      rank INTEGER NOT NULL,
      is_protected INTEGER NOT NULL DEFAULT 0
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS permissions (
      id TEXT PRIMARY KEY,
      key TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS role_permissions (
      role_id TEXT NOT NULL,
      permission_id TEXT NOT NULL,
      PRIMARY KEY (role_id, permission_id),
      FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
      FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      username TEXT UNIQUE,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role_id TEXT NOT NULL DEFAULT 'role_user',
      is_protected INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (role_id) REFERENCES roles(id)
    )
  `);

  // Safely migrate existing users table if columns were added after initial creation
  const tableInfo = await db.execute('PRAGMA table_info(users)');
  const columns = new Set(tableInfo.rows.map((r) => String(r.name)));

  if (!columns.has('username')) {
    await db.execute('ALTER TABLE users ADD COLUMN username TEXT');
    await db.execute(
      'CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users(username)'
    );
  }
  if (!columns.has('role_id')) {
    await db.execute(
      "ALTER TABLE users ADD COLUMN role_id TEXT NOT NULL DEFAULT 'role_user'"
    );
  }
  if (!columns.has('is_protected')) {
    await db.execute(
      'ALTER TABLE users ADD COLUMN is_protected INTEGER NOT NULL DEFAULT 0'
    );
  }

  await db.execute(`
    CREATE TABLE IF NOT EXISTS calendar_events (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      event_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      is_all_day INTEGER NOT NULL DEFAULT 0,
      color TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  const evtInfo = await db.execute('PRAGMA table_info(calendar_events)');
  const evtCols = new Set(evtInfo.rows.map((r) => String(r.name)));
  if (!evtCols.has('is_all_day')) {
    await db.execute(
      'ALTER TABLE calendar_events ADD COLUMN is_all_day INTEGER NOT NULL DEFAULT 0'
    );
  }
  if (!evtCols.has('color')) {
    await db.execute(
      "ALTER TABLE calendar_events ADD COLUMN color TEXT NOT NULL DEFAULT ''"
    );
  }

  // Database-level permanent protection triggers for protected Developer accounts
  await db.execute(`
    CREATE TRIGGER IF NOT EXISTS prevent_protected_user_delete
    BEFORE DELETE ON users
    WHEN OLD.is_protected = 1
    BEGIN
      SELECT RAISE(ABORT, 'Protected Developer account cannot be deleted');
    END;
  `);

  await db.execute(`
    CREATE TRIGGER IF NOT EXISTS prevent_protected_user_update
    BEFORE UPDATE ON users
    WHEN OLD.is_protected = 1
    BEGIN
      SELECT RAISE(ABORT, 'Protected Developer account cannot be modified or downgraded');
    END;
  `);
}
