import { db } from '../db';
import { jsonResponse } from '../http';
import { hasPermission, isCentralAdmin, type AuthenticatedUser } from '../rbac';

function parseJsonObj(raw: unknown): Record<string, unknown> {
  try {
    const parsed = JSON.parse(String(raw ?? '{}'));
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

function escapeCsvCell(value: unknown): string {
  const s = String(value ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export async function handleAuditAndPeopleRoutes(
  req: Request,
  url: URL,
  actor: AuthenticatedUser
): Promise<Response | null> {
  // ========================================================================
  // ACTIVITY LOGS & AUDIT HISTORY (Read-only, RBAC-enforced)
  // ========================================================================
  if (
    (url.pathname === '/api/logs' || url.pathname === '/api/logs/export') &&
    req.method === 'GET'
  ) {
    const canReadAll = hasPermission(actor, 'logs:read:all');
    const canReadAdmin = hasPermission(actor, 'logs:read:admin');
    const canReadDept = hasPermission(actor, 'events:approve');

    if (!canReadAll && !canReadAdmin && !canReadDept) {
      return jsonResponse(
        { error: 'Forbidden: insufficient permissions to view activity logs.' },
        403
      );
    }

    const q = url.searchParams.get('q')?.trim().toLowerCase() ?? '';
    const actionType = url.searchParams.get('actionType')?.trim() ?? '';
    const role = url.searchParams.get('role')?.trim() ?? '';
    const deptFilter = url.searchParams.get('department')?.trim().toLowerCase() ?? '';
    const from = url.searchParams.get('from')?.trim() ?? '';
    const to = url.searchParams.get('to')?.trim() ?? '';

    const res = await db.execute(`
      SELECT a.*, COALESCE(u.department, '') AS actor_department
      FROM activity_logs a
      LEFT JOIN users u ON u.id = a.actor_id
      ORDER BY a.created_at DESC
      LIMIT 500
    `);

    const logs = res.rows
      .map((r) => {
        const previousValues = parseJsonObj(r.previous_values);
        const updatedValues = parseJsonObj(r.updated_values);
        const rawDept =
          (typeof updatedValues.department === 'string' && updatedValues.department) ||
          (typeof previousValues.department === 'string' && previousValues.department) ||
          String(r.actor_department ?? '') ||
          'System';
        return {
          id: String(r.id),
          actorId: String(r.actor_id),
          actorName: String(r.actor_name),
          actorRole: String(r.actor_role),
          department: rawDept,
          actionType: String(r.action_type),
          targetType: String(r.target_type),
          targetId: String(r.target_id),
          targetLabel: String(r.target_label),
          previousValues,
          updatedValues,
          createdAt: String(r.created_at),
        };
      })
      .filter((log) => {
        // Super Admin cannot view Developer-only system/permission logs
        if (!canReadAll && log.actorRole === 'Developer' && log.targetType === 'role') {
          return false;
        }
        // HOD (Manager) sees only their own department logs
        if (!canReadAll && !canReadAdmin && canReadDept) {
          if (log.department.toLowerCase() !== actor.department.toLowerCase()) {
            return false;
          }
        }
        if (deptFilter && log.department.toLowerCase() !== deptFilter) return false;
        if (actionType && log.actionType !== actionType) return false;
        if (role && log.actorRole !== role) return false;
        const logDate = log.createdAt.slice(0, 10);
        if (from && logDate < from) return false;
        if (to && logDate > to) return false;
        if (q) {
          const hay =
            `${log.actorName} ${log.actorRole} ${log.department} ${log.actionType} ${log.targetLabel} ${log.createdAt}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

    if (url.pathname === '/api/logs/export') {
      const header = [
        'Timestamp',
        'Department',
        'Actor Name',
        'Actor Role',
        'Action',
        'Target Type',
        'Target',
        'Previous Values',
        'Updated Values',
      ]
        .map(escapeCsvCell)
        .join(',');

      const rows = logs.map((l) =>
        [
          l.createdAt,
          l.department,
          l.actorName,
          l.actorRole,
          l.actionType,
          l.targetType,
          l.targetLabel,
          JSON.stringify(l.previousValues),
          JSON.stringify(l.updatedValues),
        ]
          .map(escapeCsvCell)
          .join(',')
      );

      const csv = '\uFEFF' + [header, ...rows].join('\r\n');
      return new Response(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition':
            'attachment; filename="cadence-activity-logs.csv"',
          'Access-Control-Allow-Origin': '*',
        },
      });
    }

    return jsonResponse({ logs });
  }

  // ========================================================================
  // INDIVIDUAL PERSON & SCHEDULE COMPARISON (Read-only, RBAC-scoped)
  // ========================================================================
  if (url.pathname === '/api/people' && req.method === 'GET') {
    const centralAdmin = isCentralAdmin(actor);
    const canSeeDeptStaff =
      actor.role === 'HOD' || actor.role === 'Coordinator / Faculty';

    let sql = `
      SELECT u.id, u.full_name, u.username, u.email, u.department, r.name AS role_name
      FROM users u
      JOIN roles r ON r.id = u.role_id
    `;
    const args: string[] = [];

    if (actor.role === 'Developer') {
      sql += ' ORDER BY r.rank DESC, u.full_name ASC';
    } else if (centralAdmin) {
      sql += " WHERE r.name != 'Developer' ORDER BY r.rank DESC, u.full_name ASC";
    } else if (canSeeDeptStaff) {
      sql +=
        " WHERE r.name != 'Developer' AND LOWER(u.department) = LOWER(?) ORDER BY r.rank DESC, u.full_name ASC";
      args.push(actor.department);
    } else {
      sql += ' WHERE u.id = ?';
      args.push(actor.id);
    }

    const res = await db.execute({ sql, args });
    const people = res.rows.map((r) => ({
      id: String(r.id),
      fullName: String(r.full_name),
      username: r.username ? String(r.username) : null,
      email: String(r.email),
      department: String(r.department ?? 'General'),
      role: String(r.role_name),
    }));

    return jsonResponse({ people });
  }

  if (url.pathname === '/api/people/schedule' && req.method === 'GET') {
    if (!hasPermission(actor, 'events:read')) {
      return jsonResponse({ error: 'Forbidden.' }, 403);
    }

    const idsParam = url.searchParams.get('userIds') ?? '';
    const requestedIds = idsParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (requestedIds.length === 0) {
      return jsonResponse({ schedules: [] });
    }

    // Enforce authorization: regular Users can only view their own schedule; non-Developers cannot inspect Developer
    const safeIds =
      actor.role === 'Student' ? [actor.id] : requestedIds;

    const schedules: Array<{
      person: {
        id: string;
        fullName: string;
        email: string;
        role: string;
        department: string;
      };
      organizedEvents: Array<Record<string, unknown>>;
      participatingEvents: Array<Record<string, unknown>>;
    }> = [];

    for (const uid of safeIds) {
      const uRes = await db.execute({
        sql: `
          SELECT u.id, u.full_name, u.email, u.department, r.name AS role_name
          FROM users u
          JOIN roles r ON r.id = u.role_id
          WHERE u.id = ? LIMIT 1
        `,
        args: [uid],
      });
      const uRow = uRes.rows[0];
      if (!uRow) continue;
      if (String(uRow.role_name) === 'Developer' && actor.role !== 'Developer') {
        continue;
      }
      if (
        !isCentralAdmin(actor) &&
        String(uRow.department ?? '').toLowerCase() !==
          actor.department.toLowerCase()
      ) {
        continue;
      }

      const email = String(uRow.email);
      const orgRes = await db.execute({
        sql: 'SELECT id, title, category, status, event_date, start_time, end_time, is_all_day, location FROM calendar_events WHERE created_by = ? ORDER BY event_date ASC, start_time ASC',
        args: [uid],
      });

      const partRes = await db.execute({
        sql: `
          SELECT e.id, e.title, e.category, e.status, e.event_date, e.start_time, e.end_time, e.is_all_day, e.location, ep.status AS rsvp_status
          FROM event_participants ep
          JOIN calendar_events e ON e.id = ep.event_id
          WHERE ep.email = ?
          ORDER BY e.event_date ASC, e.start_time ASC
        `,
        args: [email],
      });

      schedules.push({
        person: {
          id: String(uRow.id),
          fullName: String(uRow.full_name),
          email,
          role: String(uRow.role_name),
          department: String(uRow.department ?? 'General'),
        },
        organizedEvents: orgRes.rows.map((e) => ({
          id: String(e.id),
          title: String(e.title),
          category: String(e.category),
          status: String(e.status ?? 'upcoming'),
          eventDate: String(e.event_date),
          startTime: String(e.start_time),
          endTime: String(e.end_time),
          isAllDay: Number(e.is_all_day) === 1,
          location: String(e.location ?? ''),
        })),
        participatingEvents: partRes.rows.map((e) => ({
          id: String(e.id),
          title: String(e.title),
          category: String(e.category),
          status: String(e.status ?? 'upcoming'),
          eventDate: String(e.event_date),
          startTime: String(e.start_time),
          endTime: String(e.end_time),
          isAllDay: Number(e.is_all_day) === 1,
          location: String(e.location ?? ''),
          rsvpStatus: String(e.rsvp_status),
        })),
      });
    }

    return jsonResponse({ schedules });
  }

  // ========================================================================
  // SAVED FILTER COMBINATIONS
  // ========================================================================
  if (url.pathname === '/api/filters' && req.method === 'GET') {
    const res = await db.execute({
      sql: 'SELECT id, name, filter_json, created_at FROM saved_filters WHERE user_id = ? ORDER BY created_at DESC',
      args: [actor.id],
    });
    const filters = res.rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      filter: parseJsonObj(r.filter_json),
      createdAt: String(r.created_at),
    }));
    return jsonResponse({ filters });
  }

  if (url.pathname === '/api/filters' && req.method === 'POST') {
    const body = (await req.json()) as {
      name?: string;
      filter?: Record<string, unknown>;
    };
    const name = body.name?.trim() ?? '';
    if (name.length < 2) {
      return jsonResponse({ error: 'Filter name is required.' }, 400);
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await db.execute({
      sql: 'INSERT INTO saved_filters (id, user_id, name, filter_json, created_at) VALUES (?, ?, ?, ?, ?)',
      args: [id, actor.id, name, JSON.stringify(body.filter ?? {}), now],
    });

    return jsonResponse(
      {
        savedFilter: {
          id,
          name,
          filter: body.filter ?? {},
          createdAt: now,
        },
      },
      201
    );
  }

  if (url.pathname.startsWith('/api/filters/') && req.method === 'DELETE') {
    const filterId = url.pathname.slice('/api/filters/'.length).trim();
    await db.execute({
      sql: 'DELETE FROM saved_filters WHERE id = ? AND user_id = ?',
      args: [filterId, actor.id],
    });
    return jsonResponse({ ok: true });
  }

  // ========================================================================
  // RESET PREFERENCES TO DEFAULT
  // ========================================================================
  if (url.pathname === '/api/preferences/reset' && req.method === 'POST') {
    await db.execute({
      sql: 'DELETE FROM user_preferences WHERE user_id = ?',
      args: [actor.id],
    });
    await db.execute({
      sql: 'INSERT INTO user_preferences (user_id) VALUES (?)',
      args: [actor.id],
    });
    return jsonResponse({
      preferences: {
        theme: 'light',
        weekStartsOn: 0,
        hideWeekends: false,
        showDeclined: true,
        density: 'comfortable',
        workingHoursStart: '09:00',
        workingHoursEnd: '17:00',
        timezone: 'Asia/Kolkata',
        browserNotifications: true,
        emailReminders: true,
        dailyAgenda: true,
        weeklyAgenda: false,
      },
    });
  }

  return null;
}
