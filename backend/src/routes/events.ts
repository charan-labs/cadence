import { db } from '../db';
import { jsonResponse } from '../http';
import { recordAuditLog } from '../audit';
import { hasPermission, isCentralAdmin, type AuthenticatedUser } from '../rbac';
import { sendNotification } from './notifications';
import { PATTERNS, parseValidatedJson, type FieldRule } from '../validate';

const VALID_CATEGORIES = new Set([
  'college',
  'work',
  'meetings',
  'personal',
  'clubs',
  'holidays',
]);

const VALID_EVENT_TYPES = new Set([
  'event',
  'focus',
  'out_of_office',
  'working_location',
  'appointment',
]);

const VALID_RECURRENCE = new Set([
  'none',
  'daily',
  'weekly',
  'monthly',
  'yearly',
  'custom',
]);

const EVENT_BASE_SCHEMA: Record<string, FieldRule> = {
  calendarId: { type: 'string', maxLength: 100 },
  title: { type: 'string', minLength: 2, maxLength: 140 },
  description: { type: 'string', maxLength: 4000 },
  category: {
    type: 'string',
    enum: ['college', 'work', 'meetings', 'personal', 'clubs', 'holidays'],
  },
  eventType: {
    type: 'string',
    enum: ['event', 'focus', 'out_of_office', 'working_location', 'appointment'],
  },
  eventDate: {
    type: 'string',
    pattern: PATTERNS.ymdDate,
    patternMessage: 'eventDate must be in YYYY-MM-DD format.',
  },
  startTime: {
    type: 'string',
    pattern: PATTERNS.hhmmTime,
    patternMessage: 'startTime must be in HH:MM (24h) format.',
  },
  endTime: {
    type: 'string',
    pattern: PATTERNS.hhmmTime,
    patternMessage: 'endTime must be in HH:MM (24h) format.',
  },
  isAllDay: { type: 'boolean' },
  color: { type: 'string', maxLength: 20 },
  location: { type: 'string', maxLength: 200 },
  attachments: { type: 'array', maxItems: 20, itemType: 'attachment' },
  recurrenceRule: {
    type: 'string',
    enum: ['none', 'daily', 'weekly', 'monthly', 'yearly', 'custom'],
  },
  recurrenceInterval: { type: 'number', integer: true, min: 1, max: 365 },
  reminders: { type: 'array', maxItems: 10, itemType: 'number' },
  participantEmails: { type: 'array', maxItems: 100, itemType: 'string' },
  status: { type: 'string', maxLength: 40 },
  department: { type: 'string', maxLength: 80 },
};

const VALID_RSVP = new Set(['pending', 'accepted', 'declined', 'tentative']);

interface AttachmentInput {
  label: string;
  url: string;
}

function parseJsonArray<T>(raw: unknown, fallback: T[]): T[] {
  try {
    const parsed = JSON.parse(String(raw ?? ''));
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

async function getParticipantsMap(eventIds: string[]) {
  const map = new Map<
    string,
    Array<{ id: string; email: string; status: string }>
  >();
  if (eventIds.length === 0) return map;

  const res = await db.execute(
    'SELECT id, event_id, email, status FROM event_participants'
  );
  for (const r of res.rows) {
    const eId = String(r.event_id);
    const list = map.get(eId) ?? [];
    list.push({
      id: String(r.id),
      email: String(r.email),
      status: String(r.status),
    });
    map.set(eId, list);
  }
  return map;
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

async function findConflicts(
  eventDate: string,
  startTime: string,
  endTime: string,
  isAllDay: boolean,
  excludeEventId?: string
): Promise<Array<{ id: string; title: string; startTime: string; endTime: string }>> {
  if (isAllDay) return [];
  const sMin = toMinutes(startTime);
  const eMin = toMinutes(endTime);

  const res = await db.execute({
    sql: 'SELECT id, title, start_time, end_time, is_all_day FROM calendar_events WHERE event_date = ?',
    args: [eventDate],
  });

  const conflicts: Array<{
    id: string;
    title: string;
    startTime: string;
    endTime: string;
  }> = [];

  for (const r of res.rows) {
    const id = String(r.id);
    if (excludeEventId && id === excludeEventId) continue;
    if (Number(r.is_all_day) === 1) continue;
    const os = toMinutes(String(r.start_time));
    const oe = toMinutes(String(r.end_time));
    if (sMin < oe && eMin > os) {
      conflicts.push({
        id,
        title: String(r.title),
        startTime: String(r.start_time),
        endTime: String(r.end_time),
      });
    }
  }

  return conflicts;
}

function mapEventRow(
  r: Record<string, unknown>,
  participantsMap: Map<
    string,
    Array<{ id: string; email: string; status: string }>
  >
) {
  const id = String(r.id);
  return {
    id,
    calendarId: String(r.calendar_id ?? ''),
    title: String(r.title),
    description: String(r.description ?? ''),
    category: String(r.category),
    eventType: String(r.event_type ?? 'event'),
    eventDate: String(r.event_date),
    startTime: String(r.start_time),
    endTime: String(r.end_time),
    isAllDay: Number(r.is_all_day) === 1,
    color: String(r.color ?? ''),
    location: String(r.location ?? ''),
    attachments: parseJsonArray<AttachmentInput>(r.attachments_json, []),
    recurrenceRule: String(r.recurrence_rule ?? 'none'),
    recurrenceInterval: Number(r.recurrence_interval ?? 1),
    reminders: parseJsonArray<number>(r.reminders_json, [10]),
    googleEventId: String(r.google_event_id ?? ''),
    status: String(r.status ?? 'upcoming'),
    department: String(r.department ?? 'General'),
    approvalStatus: String(r.approval_status ?? 'approved'),
    reviewedBy: String(r.reviewed_by ?? ''),
    reviewedAt: String(r.reviewed_at ?? ''),
    rejectionReason: String(r.rejection_reason ?? ''),
    organizerName: String(r.organizer_name ?? ''),
    participants: participantsMap.get(id) ?? [],
    createdBy: String(r.created_by),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

function canViewEventRow(
  actor: AuthenticatedUser,
  r: Record<string, unknown>
): boolean {
  const approval = String(r.approval_status ?? 'approved');
  if (approval === 'approved') return true;
  if (isCentralAdmin(actor)) return true;
  if (String(r.created_by) === actor.id) return true;
  const evtDept = String(r.department ?? '').toLowerCase();
  if (
    hasPermission(actor, 'events:approve') &&
    evtDept === actor.department.toLowerCase()
  ) {
    return true;
  }
  return false;
}

function canMutateEventRow(
  actor: AuthenticatedUser,
  r: Record<string, unknown>
): boolean {
  if (isCentralAdmin(actor)) return true;
  const evtDept = String(r.department ?? '').toLowerCase();
  const isOwnDept = evtDept === actor.department.toLowerCase();
  if (
    isOwnDept &&
    hasPermission(actor, 'events:approve') &&
    hasPermission(actor, 'events:update')
  ) {
    return true;
  }
  if (
    String(r.created_by) === actor.id &&
    String(r.approval_status ?? 'approved') === 'pending'
  ) {
    return true;
  }
  return false;
}

export async function handleEventsRoutes(
  req: Request,
  url: URL,
  actor: AuthenticatedUser
): Promise<Response | null> {
  // Export ICS
  if (url.pathname === '/api/events/export/ics' && req.method === 'GET') {
    if (!hasPermission(actor, 'events:read')) {
      return jsonResponse({ error: 'Forbidden.' }, 403);
    }

    const res = await db.execute(`
      SELECT e.*, COALESCE(u.full_name, 'System') AS organizer_name
      FROM calendar_events e
      LEFT JOIN users u ON u.id = e.created_by
      ORDER BY e.event_date ASC, e.start_time ASC
    `);

    const lines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Cadence Calendar//EN',
      'CALSCALE:GREGORIAN',
    ];

    for (const r of res.rows) {
      const dateCompact = String(r.event_date).replace(/-/g, '');
      const stCompact = String(r.start_time).replace(/:/g, '') + '00';
      const etCompact = String(r.end_time).replace(/:/g, '') + '00';
      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${String(r.id)}@cadence.app`);
      lines.push(`SUMMARY:${String(r.title).replace(/\n/g, ' ')}`);
      if (r.description) {
        lines.push(`DESCRIPTION:${String(r.description).replace(/\n/g, '\\n')}`);
      }
      if (r.location) {
        lines.push(`LOCATION:${String(r.location).replace(/\n/g, ' ')}`);
      }
      if (Number(r.is_all_day) === 1) {
        lines.push(`DTSTART;VALUE=DATE:${dateCompact}`);
        lines.push(`DTEND;VALUE=DATE:${dateCompact}`);
      } else {
        lines.push(`DTSTART:${dateCompact}T${stCompact}`);
        lines.push(`DTEND:${dateCompact}T${etCompact}`);
      }
      lines.push('END:VEVENT');
    }

    lines.push('END:VCALENDAR');

    return new Response(lines.join('\r\n'), {
      status: 200,
      headers: {
        'Content-Type': 'text/calendar; charset=utf-8',
        'Content-Disposition': 'attachment; filename="cadence-calendar.ics"',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  // Import ICS (with deduplication)
  if (url.pathname === '/api/events/import/ics' && req.method === 'POST') {
    if (!hasPermission(actor, 'events:create')) {
      return jsonResponse({ error: 'Forbidden.' }, 403);
    }

    const parsed = await parseValidatedJson<{ icsContent: string }>(req, {
      icsContent: { type: 'string', required: true, trim: false, minLength: 1, maxLength: 500000 },
    });
    if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400);
    const raw = parsed.data.icsContent;
    const blocks = raw.split('BEGIN:VEVENT').slice(1);
    let importedCount = 0;
    let skippedCount = 0;
    const now = new Date().toISOString();

    for (const block of blocks) {
      const endIdx = block.indexOf('END:VEVENT');
      const chunk = endIdx >= 0 ? block.slice(0, endIdx) : block;

      const summaryMatch = chunk.match(/SUMMARY:(.*)/);
      const dtStartMatch = chunk.match(/DTSTART(?:;[^:]*)?:(\d{8})(?:T(\d{4}))?/);
      const dtEndMatch = chunk.match(/DTEND(?:;[^:]*)?:(\d{8})(?:T(\d{4}))?/);
      const locMatch = chunk.match(/LOCATION:(.*)/);
      const descMatch = chunk.match(/DESCRIPTION:(.*)/);

      if (!summaryMatch || !dtStartMatch) continue;

      const title = summaryMatch[1].trim();
      const d = dtStartMatch[1];
      const eventDate = `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}`;
      const isAllDay = !dtStartMatch[2];
      const startTime = dtStartMatch[2]
        ? `${dtStartMatch[2].slice(0, 2)}:${dtStartMatch[2].slice(2, 4)}`
        : '00:00';
      const endTime = dtEndMatch?.[2]
        ? `${dtEndMatch[2].slice(0, 2)}:${dtEndMatch[2].slice(2, 4)}`
        : isAllDay
        ? '23:59'
        : '10:00';

      // Deduplicate by title + date + start_time
      const dup = await db.execute({
        sql: 'SELECT id FROM calendar_events WHERE title = ? AND event_date = ? AND start_time = ? LIMIT 1',
        args: [title, eventDate, startTime],
      });
      if (dup.rows.length > 0) {
        skippedCount++;
        continue;
      }

      await db.execute({
        sql: `
          INSERT INTO calendar_events
            (id, title, description, category, event_type, event_date, start_time, end_time, is_all_day, location, created_by, created_at, updated_at)
          VALUES (?, ?, ?, 'college', 'event', ?, ?, ?, ?, ?, ?, ?, ?)
        `,
        args: [
          crypto.randomUUID(),
          title,
          descMatch ? descMatch[1].trim() : '',
          eventDate,
          startTime,
          endTime,
          isAllDay ? 1 : 0,
          locMatch ? locMatch[1].trim() : '',
          actor.id,
          now,
          now,
        ],
      });
      importedCount++;
    }

    return jsonResponse({ importedCount, skippedCount });
  }

  // Find suitable meeting time based on participant availability
  if (url.pathname === '/api/events/find-time' && req.method === 'POST') {
    if (!hasPermission(actor, 'events:read')) {
      return jsonResponse({ error: 'Forbidden.' }, 403);
    }

    const parsed = await parseValidatedJson<{
      date: string;
      durationMinutes?: number;
      participantEmails?: string[];
    }>(req, {
      date: {
        type: 'string',
        required: true,
        pattern: PATTERNS.ymdDate,
        patternMessage: 'date must be in YYYY-MM-DD format.',
      },
      durationMinutes: { type: 'number', integer: true, min: 15, max: 240 },
      participantEmails: { type: 'array', maxItems: 50, itemType: 'string' },
    });
    if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400);

    const date = parsed.data.date;
    const duration = parsed.data.durationMinutes ?? 60;

    const eventsRes = await db.execute({
      sql: 'SELECT start_time, end_time, is_all_day FROM calendar_events WHERE event_date = ?',
      args: [date],
    });

    const busyRanges = eventsRes.rows
      .filter((r) => Number(r.is_all_day) === 0)
      .map((r) => ({
        start: toMinutes(String(r.start_time)),
        end: toMinutes(String(r.end_time)),
      }));

    const availableSlots: Array<{ startTime: string; endTime: string }> = [];
    for (let m = 8 * 60; m + duration <= 20 * 60; m += 30) {
      const slotEnd = m + duration;
      const overlaps = busyRanges.some((b) => m < b.end && slotEnd > b.start);
      if (!overlaps) {
        const sh = String(Math.floor(m / 60)).padStart(2, '0');
        const sm = String(m % 60).padStart(2, '0');
        const eh = String(Math.floor(slotEnd / 60)).padStart(2, '0');
        const em = String(slotEnd % 60).padStart(2, '0');
        availableSlots.push({ startTime: `${sh}:${sm}`, endTime: `${eh}:${em}` });
      }
      if (availableSlots.length >= 6) break;
    }

    return jsonResponse({ date, availableSlots });
  }

  // List all events
  if (url.pathname === '/api/events' && req.method === 'GET') {
    if (!hasPermission(actor, 'events:read')) {
      return jsonResponse(
        { error: 'Forbidden: missing events:read permission.' },
        403
      );
    }

    const res = await db.execute(`
      SELECT e.*, COALESCE(u.full_name, 'System') AS organizer_name
      FROM calendar_events e
      LEFT JOIN users u ON u.id = e.created_by
      ORDER BY e.event_date ASC, e.start_time ASC
    `);
    const ids = res.rows.map((r) => String(r.id));
    const participantsMap = await getParticipantsMap(ids);

    const events = res.rows
      .filter((r) => canViewEventRow(actor, r as Record<string, unknown>))
      .map((r) => mapEventRow(r as Record<string, unknown>, participantsMap));
    return jsonResponse({ events });
  }

  // Create or submit event
  if (url.pathname === '/api/events' && req.method === 'POST') {
    const canCreateDirect = hasPermission(actor, 'events:create');
    const canSubmitForApproval = hasPermission(actor, 'events:submit');
    if (!canCreateDirect && !canSubmitForApproval) {
      return jsonResponse(
        { error: 'Forbidden: missing events:create or events:submit permission.' },
        403
      );
    }

    const parsed = await parseValidatedJson<{
      calendarId?: string;
      title: string;
      description?: string;
      category?: string;
      eventType?: string;
      eventDate: string;
      startTime?: string;
      endTime?: string;
      isAllDay?: boolean;
      color?: string;
      location?: string;
      attachments?: AttachmentInput[];
      recurrenceRule?: string;
      recurrenceInterval?: number;
      reminders?: number[];
      participantEmails?: string[];
      status?: string;
      department?: string;
    }>(req, {
      ...EVENT_BASE_SCHEMA,
      title: { type: 'string', required: true, minLength: 2, maxLength: 140 },
      eventDate: {
        type: 'string',
        required: true,
        pattern: PATTERNS.ymdDate,
        patternMessage: 'eventDate must be in YYYY-MM-DD format.',
      },
    });
    if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400);
    const body = parsed.data;

    const title = body.title?.trim() ?? '';
    const description = body.description?.trim() ?? '';
    const category = body.category?.trim().toLowerCase() ?? 'college';
    const eventType = body.eventType?.trim().toLowerCase() ?? 'event';
    const eventDate = body.eventDate?.trim() ?? '';
    const isAllDay = Boolean(body.isAllDay);
    const startTime = isAllDay ? '00:00' : (body.startTime?.trim() ?? '');
    const endTime = isAllDay ? '23:59' : (body.endTime?.trim() ?? '');
    const color = body.color?.trim() ?? '';
    const location = body.location?.trim() ?? '';
    const recurrenceRule = body.recurrenceRule?.trim().toLowerCase() ?? 'none';
    const recurrenceInterval = Math.max(1, body.recurrenceInterval ?? 1);
    const attachments = Array.isArray(body.attachments) ? body.attachments : [];
    const reminders = Array.isArray(body.reminders) ? body.reminders : [10];
    const status = body.status?.trim().toLowerCase() || 'upcoming';
    const requestedDept = body.department?.trim() || actor.department || 'General';
    const centralAdmin = isCentralAdmin(actor);
    if (
      !centralAdmin &&
      requestedDept.toLowerCase() !== actor.department.toLowerCase()
    ) {
      return jsonResponse(
        {
          error: `Forbidden: you can only create or submit events for your own department (${actor.department}).`,
        },
        403
      );
    }
    const department = centralAdmin ? requestedDept : actor.department;
    const canPublishDirectly =
      centralAdmin ||
      (actor.role === 'HOD' && hasPermission(actor, 'events:approve'));
    const approvalStatus = canPublishDirectly ? 'approved' : 'pending';

    let resolvedCalendarId = body.calendarId?.trim() ?? '';
    if (!resolvedCalendarId) {
      const deptCalRes = await db.execute({
        sql: `
          SELECT c.id FROM calendars c
          JOIN departments d ON d.id = c.department_id
          WHERE c.is_department_calendar = 1 AND LOWER(d.name) = LOWER(?)
          LIMIT 1
        `,
        args: [department],
      });
      if (deptCalRes.rows[0]) {
        resolvedCalendarId = String(deptCalRes.rows[0].id);
      }
    }

    if (title.length < 2) {
      return jsonResponse(
        { error: 'Event title must be at least 2 characters.' },
        400
      );
    }
    if (!VALID_CATEGORIES.has(category) || !VALID_EVENT_TYPES.has(eventType)) {
      return jsonResponse({ error: 'Invalid category or event type.' }, 400);
    }
    if (!VALID_RECURRENCE.has(recurrenceRule)) {
      return jsonResponse({ error: 'Invalid recurrence rule.' }, 400);
    }
    if (!eventDate || (!isAllDay && (!startTime || !endTime))) {
      return jsonResponse(
        { error: 'Date, start time, and end time are required.' },
        400
      );
    }

    const conflicts = await findConflicts(
      eventDate,
      startTime,
      endTime,
      isAllDay
    );

    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await db.execute({
      sql: `
        INSERT INTO calendar_events (
          id, calendar_id, title, description, category, event_type,
          event_date, start_time, end_time, is_all_day, color, location,
          attachments_json, recurrence_rule, recurrence_interval, reminders_json,
          status, department, approval_status, created_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        id,
        resolvedCalendarId,
        title,
        description,
        category,
        eventType,
        eventDate,
        startTime,
        endTime,
        isAllDay ? 1 : 0,
        color,
        location,
        JSON.stringify(attachments),
        recurrenceRule,
        recurrenceInterval,
        JSON.stringify(reminders),
        status,
        department,
        approvalStatus,
        actor.id,
        now,
        now,
      ],
    });

    await recordAuditLog({
      actorId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      actionType: 'event:create',
      targetType: 'event',
      targetId: id,
      targetLabel: title,
      updatedValues: {
        category,
        eventDate,
        startTime,
        endTime,
        status,
        department,
      },
    });

    if (approvalStatus === 'pending') {
      const hodsRes = await db.execute({
        sql: `
          SELECT u.id, u.email
          FROM users u
          JOIN roles r ON r.id = u.role_id
          WHERE (r.name = 'HOD' AND LOWER(u.department) = LOWER(?))
             OR r.name = 'Mgmt'
        `,
        args: [department],
      });
      for (const hod of hodsRes.rows) {
        await sendNotification({
          recipientUserId: String(hod.id),
          recipientEmail: String(hod.email),
          subject: `Event Pending HOD Approval: ${title}`,
          message: `${actor.fullName} submitted "${title}" (${eventDate}) for ${department} approval.`,
          type: 'approval',
          relatedEventId: id,
        });
      }
    }

    const participantEmails = Array.isArray(body.participantEmails)
      ? body.participantEmails.map((e) => e.trim().toLowerCase()).filter(Boolean)
      : [];

    const participants: Array<{ id: string; email: string; status: string }> =
      [];
    for (const email of participantEmails) {
      const pId = crypto.randomUUID();
      await db.execute({
        sql: `
          INSERT OR IGNORE INTO event_participants (id, event_id, email, status, created_at)
          VALUES (?, ?, ?, 'pending', ?)
        `,
        args: [pId, id, email, now],
      });
      participants.push({ id: pId, email, status: 'pending' });
    }

    return jsonResponse(
      {
        event: {
          id,
          calendarId: resolvedCalendarId,
          title,
          description,
          category,
          eventType,
          eventDate,
          startTime,
          endTime,
          isAllDay,
          color,
          location,
          attachments,
          recurrenceRule,
          recurrenceInterval,
          reminders,
          googleEventId: '',
          status,
          department,
          approvalStatus,
          reviewedBy: '',
          reviewedAt: '',
          rejectionReason: '',
          organizerName: actor.fullName,
          participants,
          createdBy: actor.id,
          createdAt: now,
          updatedAt: now,
        },
        conflicts,
      },
      201
    );
  }

  // Duplicate event
  if (
    url.pathname.startsWith('/api/events/') &&
    url.pathname.endsWith('/duplicate') &&
    req.method === 'POST'
  ) {
    if (!hasPermission(actor, 'events:create')) {
      return jsonResponse({ error: 'Forbidden.' }, 403);
    }

    const eventId = url.pathname
      .slice('/api/events/'.length, -'/duplicate'.length)
      .trim();
    const res = await db.execute({
      sql: 'SELECT * FROM calendar_events WHERE id = ? LIMIT 1',
      args: [eventId],
    });
    const orig = res.rows[0];
    if (!orig) {
      return jsonResponse({ error: 'Event not found.' }, 404);
    }

    const origDept = String(orig.department ?? '');
    if (
      !isCentralAdmin(actor) &&
      origDept.toLowerCase() !== actor.department.toLowerCase()
    ) {
      return jsonResponse(
        {
          error: `Forbidden: you can only duplicate events on your own department calendar (${actor.department}).`,
        },
        403
      );
    }

    const dupApproval =
      isCentralAdmin(actor) ||
      (actor.role === 'HOD' && hasPermission(actor, 'events:approve'))
        ? 'approved'
        : 'pending';

    const newId = crypto.randomUUID();
    const now = new Date().toISOString();
    await db.execute({
      sql: `
        INSERT INTO calendar_events (
          id, calendar_id, title, description, category, event_type,
          event_date, start_time, end_time, is_all_day, color, location,
          attachments_json, recurrence_rule, recurrence_interval, reminders_json,
          department, approval_status, created_by, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        newId,
        String(orig.calendar_id ?? ''),
        `${String(orig.title)} (Copy)`,
        String(orig.description ?? ''),
        String(orig.category),
        String(orig.event_type ?? 'event'),
        String(orig.event_date),
        String(orig.start_time),
        String(orig.end_time),
        Number(orig.is_all_day ?? 0),
        String(orig.color ?? ''),
        String(orig.location ?? ''),
        String(orig.attachments_json ?? '[]'),
        String(orig.recurrence_rule ?? 'none'),
        Number(orig.recurrence_interval ?? 1),
        String(orig.reminders_json ?? '[10]'),
        origDept || actor.department,
        dupApproval,
        actor.id,
        now,
        now,
      ],
    });

    const newRes = await db.execute({
      sql: 'SELECT * FROM calendar_events WHERE id = ?',
      args: [newId],
    });
    const pMap = await getParticipantsMap([newId]);
    return jsonResponse(
      { event: mapEventRow(newRes.rows[0] as Record<string, unknown>, pMap) },
      201
    );
  }

  // RSVP to event
  if (
    url.pathname.startsWith('/api/events/') &&
    url.pathname.endsWith('/rsvp') &&
    req.method === 'POST'
  ) {
    if (!hasPermission(actor, 'events:read')) {
      return jsonResponse({ error: 'Forbidden.' }, 403);
    }
    const eventId = url.pathname
      .slice('/api/events/'.length, -'/rsvp'.length)
      .trim();
    const parsed = await parseValidatedJson<{ status: string }>(req, {
      status: {
        type: 'string',
        required: true,
        enum: ['pending', 'accepted', 'declined', 'tentative'],
      },
    });
    if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400);
    const status = parsed.data.status;

    const now = new Date().toISOString();
    await db.execute({
      sql: `
        INSERT INTO event_participants (id, event_id, email, status, created_at)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(event_id, email) DO UPDATE SET status = excluded.status
      `,
      args: [crypto.randomUUID(), eventId, actor.email, status, now],
    });

    const pMap = await getParticipantsMap([eventId]);
    return jsonResponse({ participants: pMap.get(eventId) ?? [] });
  }

  // Review (Approve / Reject) pending event
  if (
    url.pathname.startsWith('/api/events/') &&
    url.pathname.endsWith('/review') &&
    req.method === 'POST'
  ) {
    const canReviewAsHodOrAdmin =
      isCentralAdmin(actor) ||
      (actor.role === 'HOD' && hasPermission(actor, 'events:approve'));
    if (!canReviewAsHodOrAdmin) {
      return jsonResponse(
        { error: 'Forbidden: only the Department HOD or Mgmt can approve events.' },
        403
      );
    }

    const eventId = url.pathname
      .slice('/api/events/'.length, -'/review'.length)
      .trim();
    const existingRes = await db.execute({
      sql: 'SELECT * FROM calendar_events WHERE id = ? LIMIT 1',
      args: [eventId],
    });
    const existing = existingRes.rows[0];
    if (!existing) {
      return jsonResponse({ error: 'Event not found.' }, 404);
    }

    const evtDept = String(existing.department ?? '').toLowerCase();
    if (!isCentralAdmin(actor) && evtDept !== actor.department.toLowerCase()) {
      return jsonResponse(
        {
          error: `Forbidden: you can only approve or reject events for your own department (${actor.department}).`,
        },
        403
      );
    }

    const parsed = await parseValidatedJson<{
      decision: string;
      reason?: string;
    }>(req, {
      decision: { type: 'string', required: true, enum: ['approved', 'rejected'] },
      reason: { type: 'string', maxLength: 500 },
    });
    if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400);
    const decision = parsed.data.decision;
    const reason = decision === 'rejected' ? (parsed.data.reason ?? '') : '';
    const now = new Date().toISOString();

    await db.execute({
      sql: `
        UPDATE calendar_events
        SET approval_status = ?, reviewed_by = ?, reviewed_at = ?, rejection_reason = ?, updated_at = ?
        WHERE id = ?
      `,
      args: [decision, actor.fullName, now, reason, now, eventId],
    });

    await recordAuditLog({
      actorId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      actionType: decision === 'approved' ? 'event:approve' : 'event:reject',
      targetType: 'event',
      targetId: eventId,
      targetLabel: String(existing.title),
      previousValues: { approvalStatus: String(existing.approval_status ?? 'pending') },
      updatedValues: { approvalStatus: decision, department: String(existing.department ?? ''), reason },
    });

    if (String(existing.created_by) && String(existing.created_by) !== 'system') {
      const creatorRes = await db.execute({
        sql: 'SELECT id, email FROM users WHERE id = ? LIMIT 1',
        args: [String(existing.created_by)],
      });
      const creator = creatorRes.rows[0];
      if (creator) {
        await sendNotification({
          recipientUserId: String(creator.id),
          recipientEmail: String(creator.email),
          subject:
            decision === 'approved'
              ? `Event Approved: ${String(existing.title)}`
              : `Event Rejected: ${String(existing.title)}`,
          message:
            decision === 'approved'
              ? `Your event "${String(existing.title)}" has been approved by ${actor.fullName} and published on the centralized college calendar.`
              : `Your event "${String(existing.title)}" was rejected by ${actor.fullName}.${reason ? ` Reason: ${reason}` : ''}`,
          type: 'approval',
          relatedEventId: eventId,
        });
      }
    }

    const updatedRes = await db.execute({
      sql: `
        SELECT e.*, COALESCE(u.full_name, 'System') AS organizer_name
        FROM calendar_events e
        LEFT JOIN users u ON u.id = e.created_by
        WHERE e.id = ?
      `,
      args: [eventId],
    });
    const pMap = await getParticipantsMap([eventId]);
    return jsonResponse({
      event: mapEventRow(updatedRes.rows[0] as Record<string, unknown>, pMap),
    });
  }

  // Update event (Edit, Drag-and-Drop, Resize)
  if (url.pathname.startsWith('/api/events/') && req.method === 'PATCH') {
    const eventId = url.pathname.slice('/api/events/'.length).trim();
    const existingRes = await db.execute({
      sql: 'SELECT * FROM calendar_events WHERE id = ? LIMIT 1',
      args: [eventId],
    });
    const existing = existingRes.rows[0];
    if (!existing) {
      return jsonResponse({ error: 'Event not found.' }, 404);
    }
    if (!canMutateEventRow(actor, existing as Record<string, unknown>)) {
      return jsonResponse(
        { error: 'Forbidden: you can only edit events in your own department.' },
        403
      );
    }

    const parsed = await parseValidatedJson<{
      calendarId?: string;
      title?: string;
      description?: string;
      category?: string;
      eventType?: string;
      eventDate?: string;
      startTime?: string;
      endTime?: string;
      isAllDay?: boolean;
      color?: string;
      location?: string;
      attachments?: AttachmentInput[];
      recurrenceRule?: string;
      recurrenceInterval?: number;
      reminders?: number[];
      participantEmails?: string[];
      status?: string;
      department?: string;
    }>(req, EVENT_BASE_SCHEMA);
    if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400);
    const body = parsed.data;

    const title = body.title?.trim() ?? String(existing.title);
    const description =
      body.description !== undefined
        ? body.description.trim()
        : String(existing.description ?? '');
    const category =
      body.category?.trim().toLowerCase() ?? String(existing.category);
    const eventType =
      body.eventType?.trim().toLowerCase() ??
      String(existing.event_type ?? 'event');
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
        : String(existing.location ?? '');
    const attachmentsJson = body.attachments
      ? JSON.stringify(body.attachments)
      : String(existing.attachments_json ?? '[]');
    const recurrenceRule =
      body.recurrenceRule?.trim().toLowerCase() ??
      String(existing.recurrence_rule ?? 'none');
    const recurrenceInterval =
      body.recurrenceInterval ?? Number(existing.recurrence_interval ?? 1);
    const remindersJson = body.reminders
      ? JSON.stringify(body.reminders)
      : String(existing.reminders_json ?? '[10]');
    const status =
      body.status?.trim().toLowerCase() ?? String(existing.status ?? 'upcoming');
    const department =
      body.department?.trim() ?? String(existing.department ?? 'General');

    const now = new Date().toISOString();
    await db.execute({
      sql: `
        UPDATE calendar_events
        SET title = ?, description = ?, category = ?, event_type = ?,
            event_date = ?, start_time = ?, end_time = ?, is_all_day = ?,
            color = ?, location = ?, attachments_json = ?,
            recurrence_rule = ?, recurrence_interval = ?, reminders_json = ?,
            status = ?, department = ?, updated_at = ?
        WHERE id = ?
      `,
      args: [
        title,
        description,
        category,
        eventType,
        eventDate,
        startTime,
        endTime,
        isAllDay ? 1 : 0,
        color,
        location,
        attachmentsJson,
        recurrenceRule,
        recurrenceInterval,
        remindersJson,
        status,
        department,
        now,
        eventId,
      ],
    });

    await recordAuditLog({
      actorId: actor.id,
      actorName: actor.fullName,
      actorRole: actor.role,
      actionType: 'event:update',
      targetType: 'event',
      targetId: eventId,
      targetLabel: title,
      previousValues: {
        title: String(existing.title),
        eventDate: String(existing.event_date),
        startTime: String(existing.start_time),
        endTime: String(existing.end_time),
        status: String(existing.status ?? 'upcoming'),
        department: String(existing.department ?? ''),
      },
      updatedValues: {
        title,
        eventDate,
        startTime,
        endTime,
        status,
        department,
      },
    });

    if (Array.isArray(body.participantEmails)) {
      await db.execute({
        sql: 'DELETE FROM event_participants WHERE event_id = ?',
        args: [eventId],
      });
      for (const email of body.participantEmails
        .map((e) => e.trim().toLowerCase())
        .filter(Boolean)) {
        await db.execute({
          sql: `
            INSERT OR IGNORE INTO event_participants (id, event_id, email, status, created_at)
            VALUES (?, ?, ?, 'pending', ?)
          `,
          args: [crypto.randomUUID(), eventId, email, now],
        });
      }
    }

    const conflicts = await findConflicts(
      eventDate,
      startTime,
      endTime,
      isAllDay,
      eventId
    );
    const updatedRes = await db.execute({
      sql: 'SELECT * FROM calendar_events WHERE id = ?',
      args: [eventId],
    });
    const pMap = await getParticipantsMap([eventId]);
    return jsonResponse({
      event: mapEventRow(updatedRes.rows[0] as Record<string, unknown>, pMap),
      conflicts,
    });
  }

  // Delete event
  if (url.pathname.startsWith('/api/events/') && req.method === 'DELETE') {
    const eventId = url.pathname.slice('/api/events/'.length).trim();
    const existingRes = await db.execute({
      sql: 'SELECT * FROM calendar_events WHERE id = ? LIMIT 1',
      args: [eventId],
    });
    const existing = existingRes.rows[0];
    if (!existing) {
      return jsonResponse({ error: 'Event not found.' }, 404);
    }

    const canDeleteOwnPending =
      String(existing.created_by) === actor.id &&
      String(existing.approval_status ?? 'approved') === 'pending';
    const canDeleteDept =
      hasPermission(actor, 'events:delete') &&
      (isCentralAdmin(actor) ||
        String(existing.department ?? '').toLowerCase() ===
          actor.department.toLowerCase());

    if (!canDeleteDept && !canDeleteOwnPending) {
      return jsonResponse(
        { error: 'Forbidden: you can only delete events on your own department calendar.' },
        403
      );
    }

    await db.execute({
      sql: 'DELETE FROM event_participants WHERE event_id = ?',
      args: [eventId],
    });
    await db.execute({
      sql: 'DELETE FROM calendar_events WHERE id = ?',
      args: [eventId],
    });

    if (existing) {
      await recordAuditLog({
        actorId: actor.id,
        actorName: actor.fullName,
        actorRole: actor.role,
        actionType: 'event:delete',
        targetType: 'event',
        targetId: eventId,
        targetLabel: String(existing.title),
        previousValues: {
          title: String(existing.title),
          category: String(existing.category),
          eventDate: String(existing.event_date),
          department: String(existing.department ?? ''),
        },
      });
    }

    return jsonResponse({ ok: true, deletedEventId: eventId });
  }

  return null;
}
