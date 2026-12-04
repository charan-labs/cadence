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
  if (!columns.has('department')) {
    await db.execute(
      "ALTER TABLE users ADD COLUMN department TEXT NOT NULL DEFAULT 'General'"
    );
  }
  if (!columns.has('designation')) {
    await db.execute(
      "ALTER TABLE users ADD COLUMN designation TEXT NOT NULL DEFAULT 'Faculty'"
    );
  }
  if (!columns.has('is_verified')) {
    await db.execute(
      'ALTER TABLE users ADD COLUMN is_verified INTEGER NOT NULL DEFAULT 1'
    );
  }

  // College Departments
  await db.execute(`
    CREATE TABLE IF NOT EXISTS departments (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      code TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL DEFAULT '#2B59C3',
      created_at TEXT NOT NULL
    )
  `);

  // Dynamic Calendars
  await db.execute(`
    CREATE TABLE IF NOT EXISTS calendars (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      color TEXT NOT NULL,
      group_type TEXT NOT NULL DEFAULT 'my',
      is_visible INTEGER NOT NULL DEFAULT 1,
      department_id TEXT NOT NULL DEFAULT '',
      is_department_calendar INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    )
  `);

  const calInfo = await db.execute('PRAGMA table_info(calendars)');
  const calCols = new Set(calInfo.rows.map((r) => String(r.name)));
  if (!calCols.has('department_id')) {
    await db.execute(
      "ALTER TABLE calendars ADD COLUMN department_id TEXT NOT NULL DEFAULT ''"
    );
  }
  if (!calCols.has('is_department_calendar')) {
    await db.execute(
      'ALTER TABLE calendars ADD COLUMN is_department_calendar INTEGER NOT NULL DEFAULT 0'
    );
  }

  // Calendar Sharing & Permissions
  await db.execute(`
    CREATE TABLE IF NOT EXISTS calendar_shares (
      id TEXT PRIMARY KEY,
      calendar_id TEXT NOT NULL,
      shared_with_user_id TEXT NOT NULL,
      permission_level TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(calendar_id, shared_with_user_id)
    )
  `);

  // Calendar Events
  await db.execute(`
    CREATE TABLE IF NOT EXISTS calendar_events (
      id TEXT PRIMARY KEY,
      calendar_id TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      event_type TEXT NOT NULL DEFAULT 'event',
      event_date TEXT NOT NULL,
      start_time TEXT NOT NULL,
      end_time TEXT NOT NULL,
      is_all_day INTEGER NOT NULL DEFAULT 0,
      color TEXT NOT NULL DEFAULT '',
      location TEXT NOT NULL DEFAULT '',
      attachments_json TEXT NOT NULL DEFAULT '[]',
      recurrence_rule TEXT NOT NULL DEFAULT 'none',
      recurrence_interval INTEGER NOT NULL DEFAULT 1,
      reminders_json TEXT NOT NULL DEFAULT '[10]',
      google_event_id TEXT NOT NULL DEFAULT '',
      created_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  const evtInfo = await db.execute('PRAGMA table_info(calendar_events)');
  const evtCols = new Set(evtInfo.rows.map((r) => String(r.name)));
  const evtMigrations: Array<[string, string]> = [
    ['calendar_id', "ALTER TABLE calendar_events ADD COLUMN calendar_id TEXT NOT NULL DEFAULT ''"],
    ['event_type', "ALTER TABLE calendar_events ADD COLUMN event_type TEXT NOT NULL DEFAULT 'event'"],
    ['is_all_day', 'ALTER TABLE calendar_events ADD COLUMN is_all_day INTEGER NOT NULL DEFAULT 0'],
    ['color', "ALTER TABLE calendar_events ADD COLUMN color TEXT NOT NULL DEFAULT ''"],
    ['attachments_json', "ALTER TABLE calendar_events ADD COLUMN attachments_json TEXT NOT NULL DEFAULT '[]'"],
    ['recurrence_rule', "ALTER TABLE calendar_events ADD COLUMN recurrence_rule TEXT NOT NULL DEFAULT 'none'"],
    ['recurrence_interval', 'ALTER TABLE calendar_events ADD COLUMN recurrence_interval INTEGER NOT NULL DEFAULT 1'],
    ['reminders_json', "ALTER TABLE calendar_events ADD COLUMN reminders_json TEXT NOT NULL DEFAULT '[10]'"],
    ['google_event_id', "ALTER TABLE calendar_events ADD COLUMN google_event_id TEXT NOT NULL DEFAULT ''"],
    ['status', "ALTER TABLE calendar_events ADD COLUMN status TEXT NOT NULL DEFAULT 'upcoming'"],
    ['department', "ALTER TABLE calendar_events ADD COLUMN department TEXT NOT NULL DEFAULT 'General'"],
    ['approval_status', "ALTER TABLE calendar_events ADD COLUMN approval_status TEXT NOT NULL DEFAULT 'approved'"],
    ['reviewed_by', "ALTER TABLE calendar_events ADD COLUMN reviewed_by TEXT NOT NULL DEFAULT ''"],
    ['reviewed_at', "ALTER TABLE calendar_events ADD COLUMN reviewed_at TEXT NOT NULL DEFAULT ''"],
    ['rejection_reason', "ALTER TABLE calendar_events ADD COLUMN rejection_reason TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [col, sql] of evtMigrations) {
    if (!evtCols.has(col)) {
      await db.execute(sql);
    }
  }

  // Event Participants & RSVP
  await db.execute(`
    CREATE TABLE IF NOT EXISTS event_participants (
      id TEXT PRIMARY KEY,
      event_id TEXT NOT NULL,
      email TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      UNIQUE(event_id, email)
    )
  `);

  // Tasks & Personal Planning
  await db.execute(`
    CREATE TABLE IF NOT EXISTS tasks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      due_date TEXT NOT NULL,
      due_time TEXT NOT NULL DEFAULT '',
      reminder_minutes INTEGER NOT NULL DEFAULT 15,
      completed INTEGER NOT NULL DEFAULT 0,
      category TEXT NOT NULL DEFAULT 'personal',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  // User Customization & Notification Preferences
  await db.execute(`
    CREATE TABLE IF NOT EXISTS user_preferences (
      user_id TEXT PRIMARY KEY,
      theme TEXT NOT NULL DEFAULT 'light',
      week_starts_on INTEGER NOT NULL DEFAULT 0,
      hide_weekends INTEGER NOT NULL DEFAULT 0,
      show_declined INTEGER NOT NULL DEFAULT 1,
      density TEXT NOT NULL DEFAULT 'comfortable',
      working_hours_start TEXT NOT NULL DEFAULT '09:00',
      working_hours_end TEXT NOT NULL DEFAULT '17:00',
      timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
      browser_notifications INTEGER NOT NULL DEFAULT 1,
      email_reminders INTEGER NOT NULL DEFAULT 1,
      daily_agenda INTEGER NOT NULL DEFAULT 1,
      weekly_agenda INTEGER NOT NULL DEFAULT 0
    )
  `);

  // Google Calendar Integration state
  await db.execute(`
    CREATE TABLE IF NOT EXISTS google_integrations (
      user_id TEXT PRIMARY KEY,
      google_email TEXT NOT NULL DEFAULT '',
      access_token TEXT NOT NULL DEFAULT '',
      calendar_id TEXT NOT NULL DEFAULT 'primary',
      sync_enabled INTEGER NOT NULL DEFAULT 0,
      last_synced_at TEXT NOT NULL DEFAULT '',
      last_error TEXT NOT NULL DEFAULT ''
    )
  `);

  // Email OTP Verification during registration
  await db.execute(`
    CREATE TABLE IF NOT EXISTS email_otps (
      email TEXT PRIMARY KEY,
      otp_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      resend_count INTEGER NOT NULL DEFAULT 0,
      last_sent_at TEXT NOT NULL,
      pending_payload_json TEXT NOT NULL
    )
  `);

  // Email Notifications & Event Reminders Log
  await db.execute(`
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      recipient_user_id TEXT NOT NULL,
      recipient_email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'info',
      related_event_id TEXT NOT NULL DEFAULT '',
      is_read INTEGER NOT NULL DEFAULT 0,
      email_status TEXT NOT NULL DEFAULT 'sent',
      created_at TEXT NOT NULL
    )
  `);

  // Saved Filter Presets
  await db.execute(`
    CREATE TABLE IF NOT EXISTS saved_filters (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      filter_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  // Immutable Activity Logs & Audit History
  await db.execute(`
    CREATE TABLE IF NOT EXISTS activity_logs (
      id TEXT PRIMARY KEY,
      actor_id TEXT NOT NULL,
      actor_name TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action_type TEXT NOT NULL,
      target_type TEXT NOT NULL,
      target_id TEXT NOT NULL,
      target_label TEXT NOT NULL,
      previous_values TEXT NOT NULL DEFAULT '{}',
      updated_values TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TRIGGER IF NOT EXISTS prevent_activity_log_update
    BEFORE UPDATE ON activity_logs
    BEGIN
      SELECT RAISE(ABORT, 'Activity logs are immutable and cannot be edited');
    END;
  `);

  await db.execute(`
    CREATE TRIGGER IF NOT EXISTS prevent_activity_log_delete
    BEFORE DELETE ON activity_logs
    BEGIN
      SELECT RAISE(ABORT, 'Activity logs are immutable and cannot be deleted');
    END;
  `);

  // Issued Tokens & Expiration-Based JWT Blacklist
  await db.execute(`
    CREATE TABLE IF NOT EXISTS issued_tokens (
      jti TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      role_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  await db.execute(`
    CREATE TABLE IF NOT EXISTS jwt_blacklist (
      jti TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      reason TEXT NOT NULL DEFAULT 'permission_change',
      created_at TEXT NOT NULL
    )
  `);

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
