import { db } from '../db';
import { jsonResponse } from '../http';
import { recordAuditLog } from '../audit';
import { hasPermission, isCentralAdmin, type AuthenticatedUser } from '../rbac';
import { PATTERNS, parseValidatedJson } from '../validate';

export async function listAllDepartments() {
  const res = await db.execute(
    'SELECT id, name, code, color, created_at FROM departments ORDER BY name ASC'
  );
  return res.rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    code: String(r.code),
    color: String(r.color),
    createdAt: String(r.created_at),
  }));
}

export async function handleDepartmentsRoutes(
  req: Request,
  url: URL,
  actor: AuthenticatedUser
): Promise<Response | null> {
  if (url.pathname === '/api/departments' && req.method === 'GET') {
    const departments = await listAllDepartments();
    return jsonResponse({ departments });
  }

  if (url.pathname === '/api/departments' && req.method === 'POST') {
    if (!isCentralAdmin(actor) && !hasPermission(actor, 'departments:manage')) {
      return jsonResponse(
        { error: 'Forbidden: only the Central Administrator can create departments.' },
        403
      );
    }

    const parsed = await parseValidatedJson<{
      name: string;
      code: string;
      color?: string;
    }>(req, {
      name: { type: 'string', required: true, minLength: 2, maxLength: 80 },
      code: { type: 'string', required: true, minLength: 2, maxLength: 16 },
      color: {
        type: 'string',
        pattern: PATTERNS.hexColor,
        patternMessage: 'Color must be a 6-digit hex code like #2B59C3.',
      },
    });
    if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400);

    const name = parsed.data.name;
    const code = parsed.data.code.toUpperCase();
    const color = parsed.data.color || '#2B59C3';

    const dup = await db.execute({
      sql: 'SELECT id FROM departments WHERE LOWER(name) = LOWER(?) OR LOWER(code) = LOWER(?) LIMIT 1',
      args: [name, code],
    });
    if (dup.rows.length > 0) {
      return jsonResponse(
        { error: 'A department with this name or code already exists.' },
        409
      );
    }

    const id = `dept_${crypto.randomUUID().slice(0, 8)}`;
    const calId = `cal_${id}`;
    const now = new Date().toISOString();

    await db.execute({
      sql: 'INSERT INTO departments (id, name, code, color, created_at) VALUES (?, ?, ?, ?, ?)',
      args: [id, name, code, color, now],
    });

    await db.execute({
      sql: `
        INSERT INTO calendars (
          id, owner_id, name, category, color, group_type, is_visible, department_id, is_department_calendar, created_at
        ) VALUES (?, 'system', ?, 'college', ?, 'other', 1, ?, 1, ?)
      `,
      args: [calId, `${name} (${code})`, color, id, now],
    });

    await recordAuditLog({
      actorId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      actionType: 'department:create',
      targetType: 'department',
      targetId: id,
      targetLabel: `${name} (${code})`,
      updatedValues: { name, code, color },
    });

    return jsonResponse(
      { department: { id, name, code, color, createdAt: now } },
      201
    );
  }

  if (url.pathname.startsWith('/api/departments/') && req.method === 'PATCH') {
    if (!isCentralAdmin(actor) && !hasPermission(actor, 'departments:manage')) {
      return jsonResponse(
        { error: 'Forbidden: only the Central Administrator can edit departments.' },
        403
      );
    }

    const deptId = url.pathname.slice('/api/departments/'.length).trim();
    const existingRes = await db.execute({
      sql: 'SELECT * FROM departments WHERE id = ? LIMIT 1',
      args: [deptId],
    });
    const existing = existingRes.rows[0];
    if (!existing) {
      return jsonResponse({ error: 'Department not found.' }, 404);
    }

    const parsed = await parseValidatedJson<{
      name?: string;
      code?: string;
      color?: string;
    }>(req, {
      name: { type: 'string', minLength: 2, maxLength: 80 },
      code: { type: 'string', minLength: 2, maxLength: 16 },
      color: {
        type: 'string',
        pattern: PATTERNS.hexColor,
        patternMessage: 'Color must be a 6-digit hex code like #2B59C3.',
      },
    });
    if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400);

    const oldName = String(existing.name);
    const name = parsed.data.name || oldName;
    const code = (parsed.data.code || String(existing.code)).toUpperCase();
    const color = parsed.data.color || String(existing.color);

    await db.execute({
      sql: 'UPDATE departments SET name = ?, code = ?, color = ? WHERE id = ?',
      args: [name, code, color, deptId],
    });

    await db.execute({
      sql: 'UPDATE calendars SET name = ?, color = ? WHERE department_id = ? AND is_department_calendar = 1',
      args: [`${name} (${code})`, color, deptId],
    });

    if (oldName !== name) {
      await db.execute({
        sql: 'UPDATE users SET department = ? WHERE department = ?',
        args: [name, oldName],
      });
      await db.execute({
        sql: 'UPDATE calendar_events SET department = ? WHERE department = ?',
        args: [name, oldName],
      });
    }

    await recordAuditLog({
      actorId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      actionType: 'department:update',
      targetType: 'department',
      targetId: deptId,
      targetLabel: `${name} (${code})`,
      previousValues: { name: oldName, code: String(existing.code), color: String(existing.color) },
      updatedValues: { name, code, color },
    });

    return jsonResponse({
      department: {
        id: deptId,
        name,
        code,
        color,
        createdAt: String(existing.created_at),
      },
    });
  }

  if (url.pathname.startsWith('/api/departments/') && req.method === 'DELETE') {
    if (!isCentralAdmin(actor) && !hasPermission(actor, 'departments:manage')) {
      return jsonResponse(
        { error: 'Forbidden: only the Central Administrator can delete departments.' },
        403
      );
    }

    const deptId = url.pathname.slice('/api/departments/'.length).trim();
    const existingRes = await db.execute({
      sql: 'SELECT * FROM departments WHERE id = ? LIMIT 1',
      args: [deptId],
    });
    const existing = existingRes.rows[0];
    if (!existing) {
      return jsonResponse({ error: 'Department not found.' }, 404);
    }

    await db.execute({
      sql: 'DELETE FROM calendars WHERE department_id = ? AND is_department_calendar = 1',
      args: [deptId],
    });
    await db.execute({
      sql: 'DELETE FROM departments WHERE id = ?',
      args: [deptId],
    });

    await recordAuditLog({
      actorId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      actionType: 'department:delete',
      targetType: 'department',
      targetId: deptId,
      targetLabel: String(existing.name),
    });

    return jsonResponse({ ok: true, deletedDepartmentId: deptId });
  }

  return null;
}
