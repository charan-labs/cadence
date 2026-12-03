import { db, initDb } from './db';
import { hashPassword, signToken, verifyPassword, verifyToken } from './auth';
import {
  getTargetUserSecurity,
  getUserWithPermissionsById,
  hasPermission,
  type AuthenticatedUser,
} from './rbac';

const PORT = Number(Bun.env.PORT ?? 3001);

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS,
    },
  });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidUsername(username: string): boolean {
  return /^[a-z0-9_.-]{3,30}$/.test(username);
}

async function authenticateRequest(
  req: Request
): Promise<AuthenticatedUser | null> {
  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload) return null;

  return getUserWithPermissionsById(payload.sub);
}

const VALID_EVENT_CATEGORIES = new Set([
  'college',
  'work',
  'meetings',
  'personal',
  'clubs',
  'holidays',
]);

await initDb();

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // Health check
    if (url.pathname === '/api/health' && req.method === 'GET') {
      try {
        await db.execute('SELECT 1');
        return jsonResponse({ ok: true, database: 'turso-connected' });
      } catch (err) {
        console.error('Health check failed:', err);
        return jsonResponse({ ok: false, error: 'Database unavailable' }, 500);
      }
    }

    // Register (always assigns the standard non-protected User role from DB)
    if (url.pathname === '/api/auth/register' && req.method === 'POST') {
      try {
        const body = (await req.json()) as {
          fullName?: string;
          username?: string;
          email?: string;
          password?: string;
        };

        const fullName = body.fullName?.trim() ?? '';
        const email = body.email?.trim().toLowerCase() ?? '';
        const rawUsername = body.username?.trim().toLowerCase() ?? '';
        const password = body.password ?? '';

        if (fullName.length < 2) {
          return jsonResponse(
            { error: 'Please enter your full name (at least 2 characters).' },
            400
          );
        }
        if (!isValidEmail(email)) {
          return jsonResponse(
            { error: 'Please enter a valid email address.' },
            400
          );
        }
        if (rawUsername && !isValidUsername(rawUsername)) {
          return jsonResponse(
            {
              error:
                'Username must be 3-30 characters (lowercase letters, numbers, ., _, -).',
            },
            400
          );
        }
        if (password.length < 8) {
          return jsonResponse(
            { error: 'Password must be at least 8 characters long.' },
            400
          );
        }

        const existing = await db.execute({
          sql: rawUsername
            ? 'SELECT id FROM users WHERE email = ? OR username = ?'
            : 'SELECT id FROM users WHERE email = ?',
          args: rawUsername ? [email, rawUsername] : [email],
        });

        if (existing.rows.length > 0) {
          return jsonResponse(
            { error: 'An account with this email or username already exists.' },
            409
          );
        }

        const defaultRoleRes = await db.execute({
          sql: "SELECT id FROM roles WHERE name = 'User' LIMIT 1",
          args: [],
        });
        const defaultRoleRow = defaultRoleRes.rows[0];
        if (!defaultRoleRow) {
          return jsonResponse(
            { error: 'System roles are not initialized yet.' },
            500
          );
        }

        const roleId = String(defaultRoleRow.id);
        const id = crypto.randomUUID();
        const passwordHash = await hashPassword(password);
        const createdAt = new Date().toISOString();

        await db.execute({
          sql: `
            INSERT INTO users (id, full_name, username, email, password_hash, role_id, is_protected, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 0, ?)
          `,
          args: [
            id,
            fullName,
            rawUsername || null,
            email,
            passwordHash,
            roleId,
            createdAt,
          ],
        });

        const user = await getUserWithPermissionsById(id);
        if (!user) {
          return jsonResponse({ error: 'Account creation failed.' }, 500);
        }

        const token = await signToken({
          sub: user.id,
          email: user.email,
          name: user.fullName,
          roleId: user.roleId,
        });

        return jsonResponse({ user, token }, 201);
      } catch (err) {
        console.error('Register error:', err);
        return jsonResponse(
          { error: 'Unable to create account right now. Please try again.' },
          500
        );
      }
    }

    // Login (supports email or username)
    if (url.pathname === '/api/auth/login' && req.method === 'POST') {
      try {
        const body = (await req.json()) as {
          identifier?: string;
          email?: string;
          password?: string;
        };

        const identifier =
          (body.identifier ?? body.email)?.trim().toLowerCase() ?? '';
        const password = body.password ?? '';

        if (!identifier || !password) {
          return jsonResponse(
            { error: 'Email/username and password are required.' },
            400
          );
        }

        const result = await db.execute({
          sql: 'SELECT id, password_hash FROM users WHERE email = ? OR username = ? LIMIT 1',
          args: [identifier, identifier],
        });

        const row = result.rows[0];
        if (!row) {
          return jsonResponse({ error: 'Invalid credentials.' }, 401);
        }

        const isValid = await verifyPassword(
          password,
          String(row.password_hash)
        );
        if (!isValid) {
          return jsonResponse({ error: 'Invalid credentials.' }, 401);
        }

        const user = await getUserWithPermissionsById(String(row.id));
        if (!user) {
          return jsonResponse({ error: 'User account not found.' }, 404);
        }

        const token = await signToken({
          sub: user.id,
          email: user.email,
          name: user.fullName,
          roleId: user.roleId,
        });

        return jsonResponse({ user, token });
      } catch (err) {
        console.error('Login error:', err);
        return jsonResponse(
          { error: 'Unable to sign in right now. Please try again.' },
          500
        );
      }
    }

    // Current user
    if (url.pathname === '/api/auth/me' && req.method === 'GET') {
      const user = await authenticateRequest(req);
      if (!user) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }
      return jsonResponse({ user });
    }

    // ========================================================================
    // USER MANAGEMENT (Developer & Super Admin with strict RBAC scoping)
    // ========================================================================
    if (url.pathname === '/api/users' && req.method === 'GET') {
      const actor = await authenticateRequest(req);
      if (!actor) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }

      const canReadAll = hasPermission(actor, 'users:read:all');
      const canReadAdmins = hasPermission(actor, 'users:read:admins');

      if (!canReadAll && !canReadAdmins) {
        return jsonResponse(
          { error: 'Forbidden: insufficient permissions to view users.' },
          403
        );
      }

      // Super Admin can only view Admin & User accounts (never Developer or other Super Admins)
      const sql = canReadAll
        ? `
          SELECT u.id, u.full_name, u.username, u.email, u.is_protected, u.created_at,
                 r.id AS role_id, r.name AS role_name, r.rank AS role_rank
          FROM users u
          JOIN roles r ON r.id = u.role_id
          ORDER BY r.rank DESC, u.created_at ASC
        `
        : `
          SELECT u.id, u.full_name, u.username, u.email, u.is_protected, u.created_at,
                 r.id AS role_id, r.name AS role_name, r.rank AS role_rank
          FROM users u
          JOIN roles r ON r.id = u.role_id
          WHERE r.name IN ('Admin', 'User') AND u.is_protected = 0
          ORDER BY r.rank DESC, u.created_at ASC
        `;

      const res = await db.execute(sql);

      const users = res.rows.map((r) => ({
        id: String(r.id),
        fullName: String(r.full_name),
        username: r.username ? String(r.username) : null,
        email: String(r.email),
        roleId: String(r.role_id),
        role: String(r.role_name),
        roleRank: Number(r.role_rank),
        isProtected: Number(r.is_protected) === 1,
        createdAt: String(r.created_at),
      }));

      return jsonResponse({ users });
    }

    // Promote / demote user role: PATCH /api/users/:id/role
    if (
      url.pathname.startsWith('/api/users/') &&
      url.pathname.endsWith('/role') &&
      req.method === 'PATCH'
    ) {
      const actor = await authenticateRequest(req);
      if (!actor) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }

      const targetId = url.pathname
        .slice('/api/users/'.length, -'/role'.length)
        .trim();

      const target = await getTargetUserSecurity(targetId);
      if (!target.exists) {
        return jsonResponse({ error: 'User not found.' }, 404);
      }
      if (target.isProtected) {
        return jsonResponse(
          {
            error:
              'Forbidden: The Developer account is permanently protected and cannot be modified or demoted.',
          },
          403
        );
      }
      if (target.roleRank >= actor.roleRank) {
        return jsonResponse(
          {
            error:
              'Forbidden: You cannot modify an account with equal or higher rank.',
          },
          403
        );
      }

      const body = (await req.json()) as { roleName?: string };
      const roleName = body.roleName?.trim() ?? '';

      const roleRes = await db.execute({
        sql: 'SELECT id, name, rank, is_protected FROM roles WHERE name = ? LIMIT 1',
        args: [roleName],
      });
      const roleRow = roleRes.rows[0];
      if (!roleRow) {
        return jsonResponse({ error: 'Invalid role specified.' }, 400);
      }
      if (Number(roleRow.is_protected) === 1) {
        return jsonResponse(
          {
            error:
              'Forbidden: The protected Developer role cannot be assigned.',
          },
          403
        );
      }

      const targetRoleName = String(roleRow.name);
      const canPromoteSuperAdmin = hasPermission(
        actor,
        'users:promote:super_admin'
      );
      const canPromoteAdmin = hasPermission(actor, 'users:promote:admin');

      if (targetRoleName === 'Super Admin' && !canPromoteSuperAdmin) {
        return jsonResponse(
          {
            error:
              'Forbidden: Only the Developer can promote or demote Super Admin accounts.',
          },
          403
        );
      }

      if (
        (targetRoleName === 'Admin' || targetRoleName === 'User') &&
        !canPromoteAdmin &&
        !canPromoteSuperAdmin
      ) {
        return jsonResponse(
          { error: 'Forbidden: insufficient permissions to change roles.' },
          403
        );
      }

      await db.execute({
        sql: 'UPDATE users SET role_id = ? WHERE id = ?',
        args: [String(roleRow.id), targetId],
      });

      const updated = await getUserWithPermissionsById(targetId);
      return jsonResponse({ user: updated });
    }

    // Delete user: DELETE /api/users/:id
    if (
      url.pathname.startsWith('/api/users/') &&
      !url.pathname.endsWith('/role') &&
      req.method === 'DELETE'
    ) {
      const actor = await authenticateRequest(req);
      if (!actor) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }

      const targetId = url.pathname.slice('/api/users/'.length).trim();
      const target = await getTargetUserSecurity(targetId);
      if (!target.exists) {
        return jsonResponse({ error: 'User not found.' }, 404);
      }
      if (target.isProtected) {
        return jsonResponse(
          {
            error:
              'Forbidden: The Developer account is permanently protected and cannot be deleted or removed.',
          },
          403
        );
      }
      if (target.roleRank >= actor.roleRank) {
        return jsonResponse(
          {
            error:
              'Forbidden: You cannot delete an account with equal or higher rank.',
          },
          403
        );
      }

      const canDeleteSuperAdmin = hasPermission(
        actor,
        'users:delete:super_admin'
      );
      const canDeleteAdmin = hasPermission(actor, 'users:delete:admin');

      if (target.roleName === 'Super Admin' && !canDeleteSuperAdmin) {
        return jsonResponse(
          {
            error:
              'Forbidden: Only the Developer can delete Super Admin accounts.',
          },
          403
        );
      }

      if (
        (target.roleName === 'Admin' || target.roleName === 'User') &&
        !canDeleteAdmin &&
        !canDeleteSuperAdmin
      ) {
        return jsonResponse(
          { error: 'Forbidden: insufficient permissions to delete accounts.' },
          403
        );
      }

      await db.execute({
        sql: 'DELETE FROM users WHERE id = ?',
        args: [targetId],
      });

      return jsonResponse({ ok: true, deletedUserId: targetId });
    }

    // ========================================================================
    // ROLES & PERMISSIONS MANAGEMENT
    // ========================================================================
    if (url.pathname === '/api/roles' && req.method === 'GET') {
      const actor = await authenticateRequest(req);
      if (!actor) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }

      const canManageAll = hasPermission(actor, 'permissions:manage:all');
      const canManageAdmin = hasPermission(actor, 'permissions:manage:admin');

      if (!canManageAll && !canManageAdmin) {
        return jsonResponse(
          { error: 'Forbidden: insufficient permissions to view roles.' },
          403
        );
      }

      const rolesSql = canManageAll
        ? 'SELECT id, name, rank, is_protected FROM roles ORDER BY rank DESC'
        : "SELECT id, name, rank, is_protected FROM roles WHERE name = 'Admin'";

      const rolesRes = await db.execute(rolesSql);
      const permsSql = canManageAll
        ? 'SELECT id, key, description FROM permissions ORDER BY key ASC'
        : "SELECT id, key, description FROM permissions WHERE key LIKE 'events:%' ORDER BY key ASC";
      const permsRes = await db.execute(permsSql);

      const rpRes = await db.execute(
        'SELECT role_id, permission_id FROM role_permissions'
      );

      const rolePermMap = new Map<string, string[]>();
      for (const row of rpRes.rows) {
        const rId = String(row.role_id);
        const pId = String(row.permission_id);
        const list = rolePermMap.get(rId) ?? [];
        list.push(pId);
        rolePermMap.set(rId, list);
      }

      const roles = rolesRes.rows.map((r) => ({
        id: String(r.id),
        name: String(r.name),
        rank: Number(r.rank),
        isProtected: Number(r.is_protected) === 1,
        permissionIds: rolePermMap.get(String(r.id)) ?? [],
      }));

      const permissions = permsRes.rows.map((p) => ({
        id: String(p.id),
        key: String(p.key),
        description: String(p.description),
      }));

      return jsonResponse({ roles, permissions });
    }

    // Update role permissions: PATCH /api/roles/:roleId/permissions
    if (
      url.pathname.startsWith('/api/roles/') &&
      url.pathname.endsWith('/permissions') &&
      req.method === 'PATCH'
    ) {
      const actor = await authenticateRequest(req);
      if (!actor) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }

      const roleId = url.pathname
        .slice('/api/roles/'.length, -'/permissions'.length)
        .trim();

      const roleRes = await db.execute({
        sql: 'SELECT id, name, is_protected FROM roles WHERE id = ? LIMIT 1',
        args: [roleId],
      });
      const roleRow = roleRes.rows[0];
      if (!roleRow) {
        return jsonResponse({ error: 'Role not found.' }, 404);
      }

      if (Number(roleRow.is_protected) === 1) {
        return jsonResponse(
          {
            error:
              'Forbidden: Developer role permissions are permanently protected.',
          },
          403
        );
      }

      const roleName = String(roleRow.name);
      const canManageAll = hasPermission(actor, 'permissions:manage:all');
      const canManageAdmin = hasPermission(actor, 'permissions:manage:admin');

      if (roleName === 'Admin') {
        if (!canManageAll && !canManageAdmin) {
          return jsonResponse({ error: 'Forbidden.' }, 403);
        }
      } else if (!canManageAll) {
        return jsonResponse(
          {
            error:
              'Forbidden: Only the Developer can modify permissions for this role.',
          },
          403
        );
      }

      const body = (await req.json()) as { permissionIds?: string[] };
      const requestedIds = Array.isArray(body.permissionIds)
        ? body.permissionIds
        : [];

      // Super Admin can only toggle event-scoped permissions for Admin (cannot escalate Admin to user/role management)
      const validPermsRes = await db.execute(
        canManageAll
          ? 'SELECT id FROM permissions'
          : "SELECT id FROM permissions WHERE key LIKE 'events:%'"
      );
      const allowedSet = new Set(validPermsRes.rows.map((r) => String(r.id)));
      const filteredIds = requestedIds.filter((id) => allowedSet.has(id));

      await db.execute({
        sql: 'DELETE FROM role_permissions WHERE role_id = ?',
        args: [roleId],
      });

      for (const permId of filteredIds) {
        await db.execute({
          sql: 'INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)',
          args: [roleId, permId],
        });
      }

      return jsonResponse({ ok: true, roleId, permissionIds: filteredIds });
    }

    // ========================================================================
    // CALENDAR EVENTS (RBAC enforced)
    // ========================================================================
    if (url.pathname === '/api/events' && req.method === 'GET') {
      const actor = await authenticateRequest(req);
      if (!actor) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }
      if (!hasPermission(actor, 'events:read')) {
        return jsonResponse(
          { error: 'Forbidden: missing events:read permission.' },
          403
        );
      }

      const res = await db.execute(`
        SELECT id, title, description, category, event_date, start_time, end_time, is_all_day, color, location, created_by, created_at, updated_at
        FROM calendar_events
        ORDER BY event_date ASC, start_time ASC
      `);

      const events = res.rows.map((r) => ({
        id: String(r.id),
        title: String(r.title),
        description: String(r.description),
        category: String(r.category),
        eventDate: String(r.event_date),
        startTime: String(r.start_time),
        endTime: String(r.end_time),
        isAllDay: Number(r.is_all_day) === 1,
        color: String(r.color ?? ''),
        location: String(r.location),
        createdBy: String(r.created_by),
        createdAt: String(r.created_at),
        updatedAt: String(r.updated_at),
      }));

      return jsonResponse({ events });
    }

    if (url.pathname === '/api/events' && req.method === 'POST') {
      const actor = await authenticateRequest(req);
      if (!actor) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }
      if (!hasPermission(actor, 'events:create')) {
        return jsonResponse(
          { error: 'Forbidden: missing events:create permission.' },
          403
        );
      }

      const body = (await req.json()) as {
        title?: string;
        description?: string;
        category?: string;
        eventDate?: string;
        startTime?: string;
        endTime?: string;
        isAllDay?: boolean;
        color?: string;
        location?: string;
      };

      const title = body.title?.trim() ?? '';
      const description = body.description?.trim() ?? '';
      const category = body.category?.trim().toLowerCase() ?? 'college';
      const eventDate = body.eventDate?.trim() ?? '';
      const isAllDay = Boolean(body.isAllDay);
      const startTime = isAllDay ? '00:00' : (body.startTime?.trim() ?? '');
      const endTime = isAllDay ? '23:59' : (body.endTime?.trim() ?? '');
      const color = body.color?.trim() ?? '';
      const location = body.location?.trim() ?? '';

      if (title.length < 2) {
        return jsonResponse(
          { error: 'Event title must be at least 2 characters.' },
          400
        );
      }
      if (!VALID_EVENT_CATEGORIES.has(category)) {
        return jsonResponse({ error: 'Invalid event category.' }, 400);
      }
      if (!eventDate || (!isAllDay && (!startTime || !endTime))) {
        return jsonResponse(
          { error: 'Event date, start time, and end time are required.' },
          400
        );
      }

      const id = crypto.randomUUID();
      const now = new Date().toISOString();

      await db.execute({
        sql: `
          INSERT INTO calendar_events
            (id, title, description, category, event_date, start_time, end_time, is_all_day, color, location, created_by, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          id,
          title,
          description,
          category,
          eventDate,
          startTime,
          endTime,
          isAllDay ? 1 : 0,
          color,
          location,
          actor.id,
          now,
          now,
        ],
      });

      return jsonResponse(
        {
          event: {
            id,
            title,
            description,
            category,
            eventDate,
            startTime,
            endTime,
            isAllDay,
            color,
            location,
            createdBy: actor.id,
            createdAt: now,
            updatedAt: now,
          },
        },
        201
      );
    }

    if (url.pathname.startsWith('/api/events/') && req.method === 'PATCH') {
      const actor = await authenticateRequest(req);
      if (!actor) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }
      if (!hasPermission(actor, 'events:update')) {
        return jsonResponse(
          { error: 'Forbidden: missing events:update permission.' },
          403
        );
      }

      const eventId = url.pathname.slice('/api/events/'.length).trim();
      const existingRes = await db.execute({
        sql: 'SELECT * FROM calendar_events WHERE id = ? LIMIT 1',
        args: [eventId],
      });
      const existing = existingRes.rows[0];
      if (!existing) {
        return jsonResponse({ error: 'Event not found.' }, 404);
      }

      const body = (await req.json()) as {
        title?: string;
        description?: string;
        category?: string;
        eventDate?: string;
        startTime?: string;
        endTime?: string;
        isAllDay?: boolean;
        color?: string;
        location?: string;
      };

      const title = body.title?.trim() ?? String(existing.title);
      const description =
        body.description !== undefined
          ? body.description.trim()
          : String(existing.description);
      const category =
        body.category?.trim().toLowerCase() ?? String(existing.category);
      const eventDate = body.eventDate?.trim() ?? String(existing.event_date);
      const isAllDay =
        body.isAllDay !== undefined
          ? Boolean(body.isAllDay)
          : Number(existing.is_all_day) === 1;
      const startTime = isAllDay
        ? '00:00'
        : (body.startTime?.trim() ?? String(existing.start_time));
      const endTime = isAllDay
        ? '23:59'
        : (body.endTime?.trim() ?? String(existing.end_time));
      const color =
        body.color !== undefined
          ? body.color.trim()
          : String(existing.color ?? '');
      const location =
        body.location !== undefined
          ? body.location.trim()
          : String(existing.location);

      if (title.length < 2 || !VALID_EVENT_CATEGORIES.has(category)) {
        return jsonResponse({ error: 'Invalid event fields.' }, 400);
      }

      const now = new Date().toISOString();
      await db.execute({
        sql: `
          UPDATE calendar_events
          SET title = ?, description = ?, category = ?, event_date = ?, start_time = ?, end_time = ?, is_all_day = ?, color = ?, location = ?, updated_at = ?
          WHERE id = ?
        `,
        args: [
          title,
          description,
          category,
          eventDate,
          startTime,
          endTime,
          isAllDay ? 1 : 0,
          color,
          location,
          now,
          eventId,
        ],
      });

      return jsonResponse({
        event: {
          id: eventId,
          title,
          description,
          category,
          eventDate,
          startTime,
          endTime,
          isAllDay,
          color,
          location,
          createdBy: String(existing.created_by),
          createdAt: String(existing.created_at),
          updatedAt: now,
        },
      });
    }

    if (url.pathname.startsWith('/api/events/') && req.method === 'DELETE') {
      const actor = await authenticateRequest(req);
      if (!actor) {
        return jsonResponse({ error: 'Unauthorized.' }, 401);
      }
      if (!hasPermission(actor, 'events:delete')) {
        return jsonResponse(
          { error: 'Forbidden: missing events:delete permission.' },
          403
        );
      }

      const eventId = url.pathname.slice('/api/events/'.length).trim();
      await db.execute({
        sql: 'DELETE FROM calendar_events WHERE id = ?',
        args: [eventId],
      });

      return jsonResponse({ ok: true, deletedEventId: eventId });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  },
});

console.log(`Cadence Bun API listening on http://localhost:${server.port}`);
