import { db } from '../db';
import { jsonResponse } from '../http';
import { recordAuditLog } from '../audit';
import { hasPermission, isCentralAdmin, type AuthenticatedUser } from '../rbac';

const DEFAULT_CALENDAR_SEED = [
  { name: 'College Classes', category: 'college', color: '#D9822B', groupType: 'my' },
  { name: 'Work & Sprints', category: 'work', color: '#2B59C3', groupType: 'my' },
  { name: 'Team Meetings', category: 'meetings', color: '#2A6F5B', groupType: 'my' },
  { name: 'Personal & Life', category: 'personal', color: '#E85D3F', groupType: 'my' },
  { name: 'Campus Clubs', category: 'clubs', color: '#7C3AED', groupType: 'other' },
  { name: 'Academic Holidays', category: 'holidays', color: '#0D9488', groupType: 'other' },
];

const VALID_SHARE_PERMISSIONS = new Set([
  'view_only',
  'view_details',
  'make_changes',
  'manage_sharing',
]);

async function ensureUserCalendars(userId: string): Promise<void> {
  const existing = await db.execute({
    sql: 'SELECT COUNT(*) as cnt FROM calendars WHERE owner_id = ?',
    args: [userId],
  });
  if (Number(existing.rows[0]?.cnt ?? 0) > 0) return;

  const now = new Date().toISOString();
  for (const item of DEFAULT_CALENDAR_SEED) {
    await db.execute({
      sql: `
        INSERT INTO calendars (id, owner_id, name, category, color, group_type, is_visible, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 1, ?)
      `,
      args: [
        crypto.randomUUID(),
        userId,
        item.name,
        item.category,
        item.color,
        item.groupType,
        now,
      ],
    });
  }
}

export async function handleCalendarsRoutes(
  req: Request,
  url: URL,
  actor: AuthenticatedUser
): Promise<Response | null> {
  if (url.pathname === '/api/calendars' && req.method === 'GET') {
    await ensureUserCalendars(actor.id);

    const ownRes = await db.execute({
      sql: `
        SELECT id, owner_id, name, category, color, group_type, is_visible, created_at
        FROM calendars
        WHERE owner_id = ?
        ORDER BY group_type ASC, created_at ASC
      `,
      args: [actor.id],
    });

    const sharedRes = await db.execute({
      sql: `
        SELECT c.id, c.owner_id, c.name, c.category, c.color, c.is_visible, c.created_at,
               cs.permission_level, u.full_name AS owner_name
        FROM calendar_shares cs
        JOIN calendars c ON c.id = cs.calendar_id
        JOIN users u ON u.id = c.owner_id
        WHERE cs.shared_with_user_id = ?
      `,
      args: [actor.id],
    });

    const deptRes = await db.execute(`
      SELECT c.id, c.owner_id, c.name, c.category, c.color, c.is_visible,
             c.department_id, c.created_at, d.name AS dept_name, d.code AS dept_code
      FROM calendars c
      LEFT JOIN departments d ON d.id = c.department_id
      WHERE c.is_department_calendar = 1
      ORDER BY d.name ASC, c.name ASC
    `);

    const centralAdmin = isCentralAdmin(actor);
    const canApprove = hasPermission(actor, 'events:approve');
    const canSubmit = hasPermission(actor, 'events:submit');

    const calendars = [
      ...deptRes.rows.map((r) => {
        const deptName = String(r.dept_name ?? r.name);
        const isOwnDept =
          deptName.toLowerCase() === actor.department.toLowerCase();
        const permissionLevel = centralAdmin
          ? 'owner'
          : isOwnDept && canApprove
          ? 'owner'
          : isOwnDept && canSubmit
          ? 'submit'
          : 'view_only';
        return {
          id: String(r.id),
          ownerId: String(r.owner_id),
          name: String(r.name),
          category: String(r.category),
          color: String(r.color),
          groupType: 'department' as const,
          isVisible: Number(r.is_visible) === 1,
          permissionLevel,
          isDepartmentCalendar: true,
          departmentId: String(r.department_id ?? ''),
          departmentName: deptName,
          sharedBy: null,
          createdAt: String(r.created_at),
        };
      }),
      ...ownRes.rows.map((r) => ({
        id: String(r.id),
        ownerId: String(r.owner_id),
        name: String(r.name),
        category: String(r.category),
        color: String(r.color),
        groupType: String(r.group_type) as 'my' | 'other',
        isVisible: Number(r.is_visible) === 1,
        permissionLevel: 'owner',
        isDepartmentCalendar: false,
        departmentId: '',
        departmentName: '',
        sharedBy: null,
        createdAt: String(r.created_at),
      })),
      ...sharedRes.rows.map((r) => ({
        id: String(r.id),
        ownerId: String(r.owner_id),
        name: `${String(r.name)} (${String(r.owner_name)})`,
        category: String(r.category),
        color: String(r.color),
        groupType: 'shared' as const,
        isVisible: Number(r.is_visible) === 1,
        permissionLevel: String(r.permission_level),
        isDepartmentCalendar: false,
        departmentId: '',
        departmentName: '',
        sharedBy: String(r.owner_name),
        createdAt: String(r.created_at),
      })),
    ];

    return jsonResponse({ calendars });
  }

  if (url.pathname === '/api/calendars' && req.method === 'POST') {
    const body = (await req.json()) as {
      name?: string;
      category?: string;
      color?: string;
      groupType?: 'my' | 'other';
    };
    const name = body.name?.trim() ?? '';
    const category = body.category?.trim().toLowerCase() ?? 'personal';
    const color = body.color?.trim() || '#2B59C3';
    const groupType = body.groupType === 'other' ? 'other' : 'my';

    if (name.length < 2) {
      return jsonResponse({ error: 'Calendar name must be at least 2 characters.' }, 400);
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await db.execute({
      sql: `
        INSERT INTO calendars (id, owner_id, name, category, color, group_type, is_visible, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 1, ?)
      `,
      args: [id, actor.id, name, category, color, groupType, now],
    });

    await recordAuditLog({
      actorId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      actionType: 'calendar:create',
      targetType: 'calendar',
      targetId: id,
      targetLabel: name,
      updatedValues: { category, color, groupType },
    });

    return jsonResponse(
      {
        calendar: {
          id,
          ownerId: actor.id,
          name,
          category,
          color,
          groupType,
          isVisible: true,
          permissionLevel: 'owner',
          sharedBy: null,
          createdAt: now,
        },
      },
      201
    );
  }

  // Update calendar color, visibility, or name
  if (
    url.pathname.startsWith('/api/calendars/') &&
    !url.pathname.includes('/share') &&
    req.method === 'PATCH'
  ) {
    const calId = url.pathname.slice('/api/calendars/'.length).trim();
    const existing = await db.execute({
      sql: 'SELECT * FROM calendars WHERE id = ? AND owner_id = ? LIMIT 1',
      args: [calId, actor.id],
    });
    const row = existing.rows[0];
    if (!row) {
      return jsonResponse({ error: 'Calendar not found.' }, 404);
    }

    const body = (await req.json()) as {
      name?: string;
      color?: string;
      isVisible?: boolean;
    };

    const name = body.name?.trim() ?? String(row.name);
    const color = body.color?.trim() ?? String(row.color);
    const isVisible =
      body.isVisible !== undefined ? (body.isVisible ? 1 : 0) : Number(row.is_visible);

    await db.execute({
      sql: 'UPDATE calendars SET name = ?, color = ?, is_visible = ? WHERE id = ?',
      args: [name, color, isVisible, calId],
    });

    return jsonResponse({
      calendar: {
        id: calId,
        ownerId: actor.id,
        name,
        category: String(row.category),
        color,
        groupType: String(row.group_type),
        isVisible: isVisible === 1,
      },
    });
  }

  // Delete owned calendar
  if (
    url.pathname.startsWith('/api/calendars/') &&
    !url.pathname.includes('/share') &&
    req.method === 'DELETE'
  ) {
    const calId = url.pathname.slice('/api/calendars/'.length).trim();
    const existing = await db.execute({
      sql: 'SELECT id, name FROM calendars WHERE id = ? AND owner_id = ? LIMIT 1',
      args: [calId, actor.id],
    });
    if (existing.rows.length === 0) {
      return jsonResponse({ error: 'Calendar not found or not owned by you.' }, 404);
    }
    const calName = String(existing.rows[0].name);

    await db.execute({
      sql: 'DELETE FROM calendar_shares WHERE calendar_id = ?',
      args: [calId],
    });
    await db.execute({
      sql: 'DELETE FROM calendars WHERE id = ? AND owner_id = ?',
      args: [calId, actor.id],
    });

    await recordAuditLog({
      actorId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      actionType: 'calendar:delete',
      targetType: 'calendar',
      targetId: calId,
      targetLabel: calName,
      previousValues: { name: calName },
    });

    return jsonResponse({ ok: true, deletedCalendarId: calId });
  }

  // Get shares for a calendar
  if (
    url.pathname.startsWith('/api/calendars/') &&
    url.pathname.endsWith('/shares') &&
    req.method === 'GET'
  ) {
    const calId = url.pathname
      .slice('/api/calendars/'.length, -'/shares'.length)
      .trim();

    const res = await db.execute({
      sql: `
        SELECT cs.id, cs.permission_level, cs.created_at, u.id AS user_id, u.full_name, u.email
        FROM calendar_shares cs
        JOIN users u ON u.id = cs.shared_with_user_id
        WHERE cs.calendar_id = ?
      `,
      args: [calId],
    });

    const shares = res.rows.map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      fullName: String(r.full_name),
      email: String(r.email),
      permissionLevel: String(r.permission_level),
      createdAt: String(r.created_at),
    }));

    return jsonResponse({ shares });
  }

  // Share calendar with another user
  if (
    url.pathname.startsWith('/api/calendars/') &&
    url.pathname.endsWith('/share') &&
    req.method === 'POST'
  ) {
    const calId = url.pathname
      .slice('/api/calendars/'.length, -'/share'.length)
      .trim();

    const body = (await req.json()) as {
      email?: string;
      permissionLevel?: string;
    };
    const email = body.email?.trim().toLowerCase() ?? '';
    const permissionLevel = body.permissionLevel?.trim() ?? 'view_details';

    if (!VALID_SHARE_PERMISSIONS.has(permissionLevel)) {
      return jsonResponse({ error: 'Invalid sharing permission level.' }, 400);
    }

    const calRes = await db.execute({
      sql: 'SELECT owner_id FROM calendars WHERE id = ? LIMIT 1',
      args: [calId],
    });
    const calRow = calRes.rows[0];
    if (!calRow) {
      return jsonResponse({ error: 'Calendar not found.' }, 404);
    }

    const isOwner = String(calRow.owner_id) === actor.id;
    if (!isOwner) {
      const shareMgr = await db.execute({
        sql: "SELECT id FROM calendar_shares WHERE calendar_id = ? AND shared_with_user_id = ? AND permission_level = 'manage_sharing'",
        args: [calId, actor.id],
      });
      if (shareMgr.rows.length === 0) {
        return jsonResponse({ error: 'Forbidden: cannot share this calendar.' }, 403);
      }
    }

    const targetRes = await db.execute({
      sql: 'SELECT id, full_name, email FROM users WHERE email = ? LIMIT 1',
      args: [email],
    });
    const targetUser = targetRes.rows[0];
    if (!targetUser) {
      return jsonResponse({ error: 'No user found with that email.' }, 404);
    }

    const shareId = crypto.randomUUID();
    const now = new Date().toISOString();
    await db.execute({
      sql: `
        INSERT INTO calendar_shares (id, calendar_id, shared_with_user_id, permission_level, created_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(calendar_id, shared_with_user_id) DO UPDATE SET
          permission_level = excluded.permission_level
      `,
      args: [shareId, calId, String(targetUser.id), permissionLevel, now],
    });

    return jsonResponse(
      {
        share: {
          id: shareId,
          userId: String(targetUser.id),
          fullName: String(targetUser.full_name),
          email: String(targetUser.email),
          permissionLevel,
          createdAt: now,
        },
      },
      201
    );
  }

  // Remove share
  if (
    url.pathname.startsWith('/api/calendars/') &&
    url.pathname.includes('/shares/') &&
    req.method === 'DELETE'
  ) {
    const parts = url.pathname.split('/');
    const shareId = parts[parts.length - 1];
    await db.execute({
      sql: 'DELETE FROM calendar_shares WHERE id = ?',
      args: [shareId],
    });
    return jsonResponse({ ok: true });
  }

  return null;
}
