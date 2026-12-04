import { db } from '../db';
import { jsonResponse } from '../http';
import { hasPermission, isCentralAdmin, type AuthenticatedUser } from '../rbac';

export async function handleTasksAndPrefsRoutes(
  req: Request,
  url: URL,
  actor: AuthenticatedUser
): Promise<Response | null> {
  // ========================================================================
  // TASKS & PERSONAL PLANNING
  // ========================================================================
  if (url.pathname === '/api/tasks' && req.method === 'GET') {
    const res = await db.execute({
      sql: 'SELECT * FROM tasks WHERE user_id = ? ORDER BY completed ASC, due_date ASC, due_time ASC',
      args: [actor.id],
    });

    const tasks = res.rows.map((r) => ({
      id: String(r.id),
      title: String(r.title),
      notes: String(r.notes ?? ''),
      dueDate: String(r.due_date),
      dueTime: String(r.due_time ?? ''),
      reminderMinutes: Number(r.reminder_minutes ?? 15),
      completed: Number(r.completed) === 1,
      category: String(r.category ?? 'personal'),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    }));

    return jsonResponse({ tasks });
  }

  if (url.pathname === '/api/tasks' && req.method === 'POST') {
    const body = (await req.json()) as {
      title?: string;
      notes?: string;
      dueDate?: string;
      dueTime?: string;
      reminderMinutes?: number;
      category?: string;
    };

    const title = body.title?.trim() ?? '';
    if (title.length < 2) {
      return jsonResponse({ error: 'Task title is required.' }, 400);
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const dueDate = body.dueDate?.trim() || now.slice(0, 10);
    const dueTime = body.dueTime?.trim() ?? '';
    const notes = body.notes?.trim() ?? '';
    const reminderMinutes = Number(body.reminderMinutes ?? 15);
    const category = body.category?.trim() || 'personal';

    await db.execute({
      sql: `
        INSERT INTO tasks (id, user_id, title, notes, due_date, due_time, reminder_minutes, completed, category, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)
      `,
      args: [
        id,
        actor.id,
        title,
        notes,
        dueDate,
        dueTime,
        reminderMinutes,
        category,
        now,
        now,
      ],
    });

    return jsonResponse(
      {
        task: {
          id,
          title,
          notes,
          dueDate,
          dueTime,
          reminderMinutes,
          completed: false,
          category,
          createdAt: now,
          updatedAt: now,
        },
      },
      201
    );
  }

  if (url.pathname.startsWith('/api/tasks/') && req.method === 'PATCH') {
    const taskId = url.pathname.slice('/api/tasks/'.length).trim();
    const existingRes = await db.execute({
      sql: 'SELECT * FROM tasks WHERE id = ? AND user_id = ? LIMIT 1',
      args: [taskId, actor.id],
    });
    const existing = existingRes.rows[0];
    if (!existing) {
      return jsonResponse({ error: 'Task not found.' }, 404);
    }

    const body = (await req.json()) as {
      title?: string;
      notes?: string;
      dueDate?: string;
      dueTime?: string;
      reminderMinutes?: number;
      completed?: boolean;
      category?: string;
    };

    const title = body.title?.trim() ?? String(existing.title);
    const notes =
      body.notes !== undefined
        ? body.notes.trim()
        : String(existing.notes ?? '');
    const dueDate = body.dueDate?.trim() ?? String(existing.due_date);
    const dueTime =
      body.dueTime !== undefined
        ? body.dueTime.trim()
        : String(existing.due_time ?? '');
    const reminderMinutes =
      body.reminderMinutes ?? Number(existing.reminder_minutes ?? 15);
    const completed =
      body.completed !== undefined
        ? body.completed
          ? 1
          : 0
        : Number(existing.completed);
    const category = body.category?.trim() ?? String(existing.category);
    const now = new Date().toISOString();

    await db.execute({
      sql: `
        UPDATE tasks
        SET title = ?, notes = ?, due_date = ?, due_time = ?, reminder_minutes = ?, completed = ?, category = ?, updated_at = ?
        WHERE id = ? AND user_id = ?
      `,
      args: [
        title,
        notes,
        dueDate,
        dueTime,
        reminderMinutes,
        completed,
        category,
        now,
        taskId,
        actor.id,
      ],
    });

    return jsonResponse({
      task: {
        id: taskId,
        title,
        notes,
        dueDate,
        dueTime,
        reminderMinutes,
        completed: completed === 1,
        category,
        createdAt: String(existing.created_at),
        updatedAt: now,
      },
    });
  }

  if (url.pathname.startsWith('/api/tasks/') && req.method === 'DELETE') {
    const taskId = url.pathname.slice('/api/tasks/'.length).trim();
    await db.execute({
      sql: 'DELETE FROM tasks WHERE id = ? AND user_id = ?',
      args: [taskId, actor.id],
    });
    return jsonResponse({ ok: true });
  }

  // ========================================================================
  // USER PREFERENCES (Theme, Working Hours, Week Start, Timezone, Notifications)
  // ========================================================================
  if (url.pathname === '/api/preferences' && req.method === 'GET') {
    let res = await db.execute({
      sql: 'SELECT * FROM user_preferences WHERE user_id = ? LIMIT 1',
      args: [actor.id],
    });

    if (res.rows.length === 0) {
      await db.execute({
        sql: 'INSERT INTO user_preferences (user_id) VALUES (?)',
        args: [actor.id],
      });
      res = await db.execute({
        sql: 'SELECT * FROM user_preferences WHERE user_id = ? LIMIT 1',
        args: [actor.id],
      });
    }

    const r = res.rows[0];
    return jsonResponse({
      preferences: {
        theme: String(r.theme),
        weekStartsOn: Number(r.week_starts_on),
        hideWeekends: Number(r.hide_weekends) === 1,
        showDeclined: Number(r.show_declined) === 1,
        density: String(r.density),
        workingHoursStart: String(r.working_hours_start),
        workingHoursEnd: String(r.working_hours_end),
        timezone: String(r.timezone),
        browserNotifications: Number(r.browser_notifications) === 1,
        emailReminders: Number(r.email_reminders) === 1,
        dailyAgenda: Number(r.daily_agenda) === 1,
        weeklyAgenda: Number(r.weekly_agenda) === 1,
      },
    });
  }

  if (url.pathname === '/api/preferences' && req.method === 'PATCH') {
    const body = (await req.json()) as Record<string, unknown>;

    await db.execute({
      sql: 'INSERT OR IGNORE INTO user_preferences (user_id) VALUES (?)',
      args: [actor.id],
    });

    const curRes = await db.execute({
      sql: 'SELECT * FROM user_preferences WHERE user_id = ? LIMIT 1',
      args: [actor.id],
    });
    const cur = curRes.rows[0];

    const theme = body.theme === 'dark' ? 'dark' : body.theme === 'light' ? 'light' : String(cur.theme);
    const weekStartsOn = body.weekStartsOn === 1 ? 1 : body.weekStartsOn === 0 ? 0 : Number(cur.week_starts_on);
    const hideWeekends = body.hideWeekends !== undefined ? (body.hideWeekends ? 1 : 0) : Number(cur.hide_weekends);
    const showDeclined = body.showDeclined !== undefined ? (body.showDeclined ? 1 : 0) : Number(cur.show_declined);
    const density = body.density === 'compact' ? 'compact' : body.density === 'comfortable' ? 'comfortable' : String(cur.density);
    const workingHoursStart = typeof body.workingHoursStart === 'string' ? body.workingHoursStart : String(cur.working_hours_start);
    const workingHoursEnd = typeof body.workingHoursEnd === 'string' ? body.workingHoursEnd : String(cur.working_hours_end);
    const timezone = typeof body.timezone === 'string' ? body.timezone : String(cur.timezone);
    const browserNotifications = body.browserNotifications !== undefined ? (body.browserNotifications ? 1 : 0) : Number(cur.browser_notifications);
    const emailReminders = body.emailReminders !== undefined ? (body.emailReminders ? 1 : 0) : Number(cur.email_reminders);
    const dailyAgenda = body.dailyAgenda !== undefined ? (body.dailyAgenda ? 1 : 0) : Number(cur.daily_agenda);
    const weeklyAgenda = body.weeklyAgenda !== undefined ? (body.weeklyAgenda ? 1 : 0) : Number(cur.weekly_agenda);

    await db.execute({
      sql: `
        UPDATE user_preferences
        SET theme = ?, week_starts_on = ?, hide_weekends = ?, show_declined = ?,
            density = ?, working_hours_start = ?, working_hours_end = ?, timezone = ?,
            browser_notifications = ?, email_reminders = ?, daily_agenda = ?, weekly_agenda = ?
        WHERE user_id = ?
      `,
      args: [
        theme,
        weekStartsOn,
        hideWeekends,
        showDeclined,
        density,
        workingHoursStart,
        workingHoursEnd,
        timezone,
        browserNotifications,
        emailReminders,
        dailyAgenda,
        weeklyAgenda,
        actor.id,
      ],
    });

    return jsonResponse({
      preferences: {
        theme,
        weekStartsOn,
        hideWeekends: hideWeekends === 1,
        showDeclined: showDeclined === 1,
        density,
        workingHoursStart,
        workingHoursEnd,
        timezone,
        browserNotifications: browserNotifications === 1,
        emailReminders: emailReminders === 1,
        dailyAgenda: dailyAgenda === 1,
        weeklyAgenda: weeklyAgenda === 1,
      },
    });
  }

  // ========================================================================
  // DASHBOARD ANALYTICS
  // ========================================================================
  if (url.pathname === '/api/analytics' && req.method === 'GET') {
    if (!hasPermission(actor, 'events:read')) {
      return jsonResponse({ error: 'Forbidden.' }, 403);
    }

    const centralAdmin = isCentralAdmin(actor);
    const isStudentOrViewer = actor.role === 'Student';

    const eventsRes = centralAdmin
      ? await db.execute(
          'SELECT id, title, category, department, approval_status, event_date, start_time, end_time, updated_at FROM calendar_events ORDER BY updated_at DESC'
        )
      : isStudentOrViewer
      ? await db.execute(
          "SELECT id, title, category, department, approval_status, event_date, start_time, end_time, updated_at FROM calendar_events WHERE approval_status = 'approved' ORDER BY updated_at DESC"
        )
      : await db.execute({
          sql: 'SELECT id, title, category, department, approval_status, event_date, start_time, end_time, updated_at FROM calendar_events WHERE LOWER(department) = LOWER(?) ORDER BY updated_at DESC',
          args: [actor.department],
        });

    const tasksRes = await db.execute({
      sql: 'SELECT completed FROM tasks WHERE user_id = ?',
      args: [actor.id],
    });
    const deptsRes = centralAdmin
      ? await db.execute(
          'SELECT id, name, code, color FROM departments ORDER BY name ASC'
        )
      : await db.execute({
          sql: 'SELECT id, name, code, color FROM departments WHERE LOWER(name) = LOWER(?) ORDER BY name ASC',
          args: [actor.department],
        });
    const usersRes = centralAdmin
      ? await db.execute(`
          SELECT u.id, u.full_name, u.department, u.is_verified, r.name AS role_name
          FROM users u
          JOIN roles r ON r.id = u.role_id
        `)
      : isStudentOrViewer
      ? { rows: [] }
      : await db.execute({
          sql: `
            SELECT u.id, u.full_name, u.department, u.is_verified, r.name AS role_name
            FROM users u
            JOIN roles r ON r.id = u.role_id
            WHERE LOWER(u.department) = LOWER(?)
          `,
          args: [actor.department],
        });

    const todayStr = new Date().toISOString().slice(0, 10);
    const monthPrefix = todayStr.slice(0, 7);

    let todayCount = 0;
    let monthCount = 0;
    let totalApproved = 0;
    let totalPending = 0;
    let totalRejected = 0;
    const byCategory: Record<string, number> = {};

    const deptMap = new Map<
      string,
      {
        department: string;
        code: string;
        color: string;
        hodName: string;
        totalEvents: number;
        approvedEvents: number;
        pendingEvents: number;
        rejectedEvents: number;
        memberCount: number;
      }
    >();

    for (const d of deptsRes.rows) {
      const name = String(d.name);
      deptMap.set(name.toLowerCase(), {
        department: name,
        code: String(d.code),
        color: String(d.color),
        hodName: 'Unassigned',
        totalEvents: 0,
        approvedEvents: 0,
        pendingEvents: 0,
        rejectedEvents: 0,
        memberCount: 0,
      });
    }

    let verifiedUsers = 0;
    let pendingUsers = 0;
    for (const u of usersRes.rows) {
      if (Number(u.is_verified ?? 1) === 1) verifiedUsers++;
      else pendingUsers++;

      const deptKey = String(u.department ?? '').toLowerCase();
      const entry = deptMap.get(deptKey);
      if (entry) {
        entry.memberCount++;
        if (String(u.role_name) === 'HOD') {
          entry.hodName = String(u.full_name);
        }
      }
    }

    for (const r of eventsRes.rows) {
      const d = String(r.event_date);
      const c = String(r.category);
      const approval = String(r.approval_status ?? 'approved');
      const deptKey = String(r.department ?? '').toLowerCase();
      if (d === todayStr) todayCount++;
      if (d.startsWith(monthPrefix)) monthCount++;
      byCategory[c] = (byCategory[c] ?? 0) + 1;
      if (approval === 'approved') totalApproved++;
      else if (approval === 'pending') totalPending++;
      else if (approval === 'rejected') totalRejected++;

      const entry = deptMap.get(deptKey);
      if (entry) {
        entry.totalEvents++;
        if (approval === 'approved') entry.approvedEvents++;
        else if (approval === 'pending') entry.pendingEvents++;
        else if (approval === 'rejected') entry.rejectedEvents++;
      }
    }

    const totalTasks = tasksRes.rows.length;
    const completedTasks = tasksRes.rows.filter(
      (t) => Number(t.completed) === 1
    ).length;

    const recentEvents = eventsRes.rows.slice(0, 5).map((r) => ({
      id: String(r.id),
      title: String(r.title),
      category: String(r.category),
      eventDate: String(r.event_date),
      startTime: String(r.start_time),
      updatedAt: String(r.updated_at),
    }));

    return jsonResponse({
      analytics: {
        totalEvents: eventsRes.rows.length,
        todayEvents: todayCount,
        monthEvents: monthCount,
        byCategory,
        totalTasks,
        completedTasks,
        recentEvents,
        ...(isStudentOrViewer
          ? {}
          : {
              collegeSummary: {
                totalApproved,
                totalPending,
                totalRejected,
                totalDepartments: deptsRes.rows.length,
                verifiedUsers,
                pendingUsers,
              },
              departmentReports: Array.from(deptMap.values()),
            }),
      },
    });
  }

  if (url.pathname === '/api/reports/export' && req.method === 'GET') {
    if (!hasPermission(actor, 'events:read') || actor.role === 'Student') {
      return jsonResponse({ error: 'Forbidden.' }, 403);
    }

    const centralAdmin = isCentralAdmin(actor);
    const eventsRes = centralAdmin
      ? await db.execute(
          'SELECT title, department, category, approval_status, event_date, start_time, end_time, location FROM calendar_events ORDER BY department ASC, event_date ASC'
        )
      : await db.execute({
          sql: 'SELECT title, department, category, approval_status, event_date, start_time, end_time, location FROM calendar_events WHERE LOWER(department) = LOWER(?) ORDER BY event_date ASC',
          args: [actor.department],
        });
    const esc = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = [
      'Department',
      'Title',
      'Category',
      'Approval Status',
      'Date',
      'Start Time',
      'End Time',
      'Location',
    ]
      .map(esc)
      .join(',');
    const rows = eventsRes.rows.map((r) =>
      [
        r.department,
        r.title,
        r.category,
        r.approval_status,
        r.event_date,
        r.start_time,
        r.end_time,
        r.location,
      ]
        .map(esc)
        .join(',')
    );
    const csv = '\uFEFF' + [header, ...rows].join('\r\n');
    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="college-department-report.csv"',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  return null;
}
