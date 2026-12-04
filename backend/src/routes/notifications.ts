import { db } from '../db';
import { jsonResponse } from '../http';
import type { AuthenticatedUser } from '../rbac';

export async function sendNotification(input: {
  recipientUserId: string;
  recipientEmail: string;
  subject: string;
  message: string;
  type?: 'info' | 'approval' | 'reminder' | 'verification';
  relatedEventId?: string;
}): Promise<void> {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db.execute({
    sql: `
      INSERT INTO notifications (
        id, recipient_user_id, recipient_email, subject, message, type, related_event_id, is_read, email_status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 0, 'sent', ?)
    `,
    args: [
      id,
      input.recipientUserId,
      input.recipientEmail,
      input.subject,
      input.message,
      input.type ?? 'info',
      input.relatedEventId ?? '',
      now,
    ],
  });
}

export async function handleNotificationsRoutes(
  req: Request,
  url: URL,
  actor: AuthenticatedUser
): Promise<Response | null> {
  if (url.pathname === '/api/notifications' && req.method === 'GET') {
    const res = await db.execute({
      sql: `
        SELECT id, recipient_user_id, recipient_email, subject, message, type, related_event_id, is_read, email_status, created_at
        FROM notifications
        WHERE recipient_user_id = ?
        ORDER BY created_at DESC
        LIMIT 50
      `,
      args: [actor.id],
    });

    const notifications = res.rows.map((r) => ({
      id: String(r.id),
      recipientUserId: String(r.recipient_user_id),
      recipientEmail: String(r.recipient_email),
      subject: String(r.subject),
      message: String(r.message),
      type: String(r.type),
      relatedEventId: String(r.related_event_id ?? ''),
      isRead: Number(r.is_read) === 1,
      emailStatus: String(r.email_status ?? 'sent'),
      createdAt: String(r.created_at),
    }));

    return jsonResponse({ notifications });
  }

  if (url.pathname === '/api/notifications/read-all' && req.method === 'POST') {
    await db.execute({
      sql: 'UPDATE notifications SET is_read = 1 WHERE recipient_user_id = ?',
      args: [actor.id],
    });
    return jsonResponse({ ok: true });
  }

  if (
    url.pathname.startsWith('/api/notifications/') &&
    url.pathname.endsWith('/read') &&
    req.method === 'PATCH'
  ) {
    const id = url.pathname
      .slice('/api/notifications/'.length, -'/read'.length)
      .trim();
    await db.execute({
      sql: 'UPDATE notifications SET is_read = 1 WHERE id = ? AND recipient_user_id = ?',
      args: [id, actor.id],
    });
    return jsonResponse({ ok: true });
  }

  return null;
}
