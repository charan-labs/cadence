import { db, initDb } from './db';
import { hashPassword } from './auth';

const ROLES = [
  { id: 'role_developer', name: 'Developer', rank: 100, isProtected: 1 },
  { id: 'role_super_admin', name: 'Mgmt', rank: 75, isProtected: 0 },
  { id: 'role_manager', name: 'HOD', rank: 65, isProtected: 0 },
  { id: 'role_admin', name: 'Coordinator / Faculty', rank: 50, isProtected: 0 },
  { id: 'role_user', name: 'Student', rank: 10, isProtected: 0 },
];

const PERMISSIONS = [
  { id: 'perm_users_read_all', key: 'users:read:all', description: 'View complete list of all users' },
  { id: 'perm_users_read_admins', key: 'users:read:admins', description: 'View HOD, Coordinator / Faculty, and Student accounts' },
  { id: 'perm_users_promote_super_admin', key: 'users:promote:super_admin', description: 'Promote or demote users to Mgmt' },
  { id: 'perm_users_promote_admin', key: 'users:promote:admin', description: 'Assign HOD, Coordinator / Faculty, and Student roles' },
  { id: 'perm_users_delete_super_admin', key: 'users:delete:super_admin', description: 'Delete Mgmt accounts' },
  { id: 'perm_users_delete_admin', key: 'users:delete:admin', description: 'Delete HOD, Coordinator / Faculty, and Student accounts' },
  { id: 'perm_permissions_manage_all', key: 'permissions:manage:all', description: 'Manage permissions for all non-protected roles' },
  { id: 'perm_permissions_manage_admin', key: 'permissions:manage:admin', description: 'Manage Admin role permissions' },
  { id: 'perm_events_read', key: 'events:read', description: 'View calendar and scheduled events' },
  { id: 'perm_events_submit', key: 'events:submit', description: 'Submit events for department coordinator approval' },
  { id: 'perm_events_create', key: 'events:create', description: 'Create and publish calendar events directly' },
  { id: 'perm_events_update', key: 'events:update', description: 'Edit and update calendar events' },
  { id: 'perm_events_delete', key: 'events:delete', description: 'Delete calendar events' },
  { id: 'perm_events_approve', key: 'events:approve', description: 'Approve or reject pending department event submissions' },
  { id: 'perm_departments_manage', key: 'departments:manage', description: 'Create, edit, and delete college departments' },
  { id: 'perm_reports_read', key: 'reports:read', description: 'View department-wise and college-wide reports' },
  { id: 'perm_logs_read_all', key: 'logs:read:all', description: 'View complete system activity logs' },
  { id: 'perm_logs_read_admin', key: 'logs:read:admin', description: 'View administrative & event activity logs' },
];

const ROLE_PERMISSION_MAP: Record<string, string[]> = {
  role_developer: PERMISSIONS.map((p) => p.id),
  role_super_admin: [
    'perm_users_read_admins',
    'perm_users_promote_admin',
    'perm_users_delete_admin',
    'perm_logs_read_admin',
    'perm_events_read',
    'perm_events_submit',
    'perm_events_create',
    'perm_events_update',
    'perm_events_delete',
    'perm_events_approve',
    'perm_departments_manage',
    'perm_reports_read',
  ],
  role_manager: [
    'perm_events_read',
    'perm_events_submit',
    'perm_events_create',
    'perm_events_update',
    'perm_events_delete',
    'perm_events_approve',
    'perm_reports_read',
  ],
  role_admin: [
    'perm_events_read',
    'perm_events_submit',
  ],
  role_user: ['perm_events_read'],
};

const DEFAULT_DEPARTMENTS = [
  { id: 'dept_cs', name: 'Computer Science', code: 'CS', color: '#2B59C3' },
  { id: 'dept_ece', name: 'Electronics & Comm', code: 'ECE', color: '#D9822B' },
  { id: 'dept_me', name: 'Mechanical Eng', code: 'ME', color: '#2A6F5B' },
  { id: 'dept_ce', name: 'Civil Eng', code: 'CE', color: '#7C3AED' },
  { id: 'dept_mba', name: 'Business & Mgmt', code: 'MBA', color: '#E85D3F' },
  { id: 'dept_sh', name: 'Sciences & Humanities', code: 'SH', color: '#0D9488' },
];

const SAMPLE_EVENTS = [
  {
    id: 'evt_1',
    title: 'CS 301: Algorithms Lecture',
    description: 'Graph algorithms and dynamic programming review.',
    category: 'college',
    eventDate: '2026-12-07',
    startTime: '09:00',
    endTime: '10:15',
    location: 'Hall 204',
  },
  {
    id: 'evt_2',
    title: 'Annual Tech Symposium Planning',
    description: 'Coordinate student speakers and auditorium AV setup.',
    category: 'college',
    eventDate: '2026-12-08',
    startTime: '14:00',
    endTime: '15:30',
    location: 'Student Union 3B',
  },
  {
    id: 'evt_3',
    title: 'Product Design Sync',
    description: 'Weekly review of calendar dashboard components.',
    category: 'meetings',
    eventDate: '2026-12-09',
    startTime: '11:00',
    endTime: '11:45',
    location: 'Google Meet',
  },
  {
    id: 'evt_4',
    title: 'Finals Study Group: Systems',
    description: 'Past paper walkthrough with lab partners.',
    category: 'college',
    eventDate: '2026-12-10',
    startTime: '16:00',
    endTime: '17:30',
    location: 'Library 3F',
  },
];

async function seed() {
  await initDb();

  for (const role of ROLES) {
    await db.execute({
      sql: `
        INSERT INTO roles (id, name, rank, is_protected)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          rank = excluded.rank,
          is_protected = excluded.is_protected
      `,
      args: [role.id, role.name, role.rank, role.isProtected],
    });
  }

  for (const perm of PERMISSIONS) {
    await db.execute({
      sql: `
        INSERT INTO permissions (id, key, description)
        VALUES (?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          key = excluded.key,
          description = excluded.description
      `,
      args: [perm.id, perm.key, perm.description],
    });
  }

  // Clear stale permissions and apply current role-permission mappings
  for (const [roleId, permIds] of Object.entries(ROLE_PERMISSION_MAP)) {
    await db.execute({
      sql: 'DELETE FROM role_permissions WHERE role_id = ?',
      args: [roleId],
    });
    for (const permId of permIds) {
      await db.execute({
        sql: `
          INSERT OR IGNORE INTO role_permissions (role_id, permission_id)
          VALUES (?, ?)
        `,
        args: [roleId, permId],
      });
    }
  }

  // Seed default college departments & shared department calendars if empty
  const existingDepts = await db.execute('SELECT COUNT(*) as cnt FROM departments');
  if (Number(existingDepts.rows[0]?.cnt ?? 0) === 0) {
    const now = new Date().toISOString();
    for (const dept of DEFAULT_DEPARTMENTS) {
      await db.execute({
        sql: `
          INSERT INTO departments (id, name, code, color, created_at)
          VALUES (?, ?, ?, ?, ?)
        `,
        args: [dept.id, dept.name, dept.code, dept.color, now],
      });
      await db.execute({
        sql: `
          INSERT INTO calendars (
            id, owner_id, name, category, color, group_type, is_visible, department_id, is_department_calendar, created_at
          ) VALUES (?, 'system', ?, 'college', ?, 'other', 1, ?, 1, ?)
        `,
        args: [`cal_${dept.id}`, `${dept.name} (${dept.code})`, dept.color, dept.id, now],
      });
    }
  }

  // Seed sample college & team events if empty
  const existingEvents = await db.execute('SELECT COUNT(*) as cnt FROM calendar_events');
  const eventCount = Number(existingEvents.rows[0]?.cnt ?? 0);
  if (eventCount === 0) {
    const now = new Date().toISOString();
    for (const evt of SAMPLE_EVENTS) {
      await db.execute({
        sql: `
          INSERT INTO calendar_events
            (id, calendar_id, title, description, category, event_date, start_time, end_time, location, department, approval_status, created_by, created_at, updated_at)
          VALUES (?, 'cal_dept_cs', ?, ?, ?, ?, ?, ?, ?, 'Computer Science', 'approved', 'system', ?, ?)
        `,
        args: [
          evt.id,
          evt.title,
          evt.description,
          evt.category,
          evt.eventDate,
          evt.startTime,
          evt.endTime,
          evt.location,
          now,
          now,
        ],
      });
    }
  }

  // Developer credentials are supplied at seed time via environment variables
  const devName = Bun.env.DEV_NAME?.trim();
  const devUsername = Bun.env.DEV_USERNAME?.trim().toLowerCase();
  const devEmail = Bun.env.DEV_EMAIL?.trim().toLowerCase();
  const devPassword = Bun.env.DEV_PASSWORD;

  if (devName && devUsername && devEmail && devPassword) {
    const existing = await db.execute({
      sql: 'SELECT id FROM users WHERE email = ? OR username = ? LIMIT 1',
      args: [devEmail, devUsername],
    });

    if (existing.rows.length === 0) {
      const passwordHash = await hashPassword(devPassword);
      const id = crypto.randomUUID();
      const createdAt = new Date().toISOString();

      await db.execute({
        sql: `
          INSERT INTO users (id, full_name, username, email, password_hash, role_id, is_protected, created_at)
          VALUES (?, ?, ?, ?, ?, 'role_developer', 1, ?)
        `,
        args: [id, devName, devUsername, devEmail, passwordHash, createdAt],
      });
      console.log(`Seeded protected Developer account: ${devUsername} (${devEmail})`);
    } else {
      console.log(`Developer account already exists: ${devUsername} (${devEmail})`);
    }
  } else {
    console.log('Seeded roles, permissions, and sample events.');
  }
}

await seed();
