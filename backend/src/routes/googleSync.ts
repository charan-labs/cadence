import { db } from '../db';
import { jsonResponse } from '../http';
import { hasPermission, type AuthenticatedUser } from '../rbac';

export async function handleGoogleSyncRoutes(
  req: Request,
  url: URL,
  actor: AuthenticatedUser
): Promise<Response | null> {
  if (url.pathname === '/api/integrations/google' && req.method === 'GET') {
    const res = await db.execute({
      sql: 'SELECT google_email, calendar_id, sync_enabled, last_synced_at, last_error FROM google_integrations WHERE user_id = ? LIMIT 1',
      args: [actor.id],
    });
    const row = res.rows[0];
    if (!row) {
      return jsonResponse({
        integration: {
          connected: false,
          googleEmail: '',
          calendarId: 'primary',
          syncEnabled: false,
          lastSyncedAt: '',
          lastError: '',
        },
      });
    }

    return jsonResponse({
      integration: {
        connected: Number(row.sync_enabled) === 1,
        googleEmail: String(row.google_email),
        calendarId: String(row.calendar_id),
        syncEnabled: Number(row.sync_enabled) === 1,
        lastSyncedAt: String(row.last_synced_at),
        lastError: String(row.last_error),
      },
    });
  }

  if (
    url.pathname === '/api/integrations/google/connect' &&
    req.method === 'POST'
  ) {
    const body = (await req.json()) as {
      googleEmail?: string;
      accessToken?: string;
      calendarId?: string;
    };

    const googleEmail = body.googleEmail?.trim().toLowerCase() ?? actor.email;
    const accessToken = body.accessToken?.trim() ?? '';
    const calendarId = body.calendarId?.trim() || 'primary';

    await db.execute({
      sql: `
        INSERT INTO google_integrations (user_id, google_email, access_token, calendar_id, sync_enabled, last_synced_at, last_error)
        VALUES (?, ?, ?, ?, 1, '', '')
        ON CONFLICT(user_id) DO UPDATE SET
          google_email = excluded.google_email,
          access_token = excluded.access_token,
          calendar_id = excluded.calendar_id,
          sync_enabled = 1,
          last_error = ''
      `,
      args: [actor.id, googleEmail, accessToken, calendarId],
    });

    return jsonResponse({
      ok: true,
      integration: {
        connected: true,
        googleEmail,
        calendarId,
        syncEnabled: true,
        lastSyncedAt: '',
        lastError: '',
      },
    });
  }

  if (
    url.pathname === '/api/integrations/google/sync' &&
    req.method === 'POST'
  ) {
    if (!hasPermission(actor, 'events:read')) {
      return jsonResponse({ error: 'Forbidden.' }, 403);
    }

    const intRes = await db.execute({
      sql: 'SELECT * FROM google_integrations WHERE user_id = ? LIMIT 1',
      args: [actor.id],
    });
    const row = intRes.rows[0];
    if (!row || Number(row.sync_enabled) !== 1) {
      return jsonResponse(
        { error: 'Google Calendar is not connected yet.' },
        400
      );
    }

    const accessToken = String(row.access_token ?? '');
    const calendarId = encodeURIComponent(String(row.calendar_id || 'primary'));
    const now = new Date().toISOString();
    let imported = 0;
    let exported = 0;

    if (!accessToken) {
      return jsonResponse(
        {
          error:
            'No Google OAuth access token configured. Paste a valid Google Calendar API OAuth token in Google Sync settings to run live two-way sync.',
        },
        400
      );
    }

    try {
      // 1. Pull events from Google Calendar API v3
      const gRes = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events?singleEvents=true&maxResults=50`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );

      if (!gRes.ok) {
        const errText = await gRes.text();
        await db.execute({
          sql: 'UPDATE google_integrations SET last_error = ? WHERE user_id = ?',
          args: [`Google API ${gRes.status}: ${errText.slice(0, 140)}`, actor.id],
        });
        return jsonResponse(
          { error: `Google Calendar API error (${gRes.status}). Check your OAuth token.` },
          400
        );
      }

      const gData = (await gRes.json()) as {
        items?: Array<{
          id?: string;
          summary?: string;
          description?: string;
          location?: string;
          start?: { date?: string; dateTime?: string };
          end?: { date?: string; dateTime?: string };
        }>;
      };

      for (const item of gData.items ?? []) {
        if (!item.id || !item.summary) continue;
        const dup = await db.execute({
          sql: 'SELECT id FROM calendar_events WHERE google_event_id = ? LIMIT 1',
          args: [item.id],
        });
        if (dup.rows.length > 0) continue;

        const isAllDay = Boolean(item.start?.date && !item.start?.dateTime);
        const eventDate =
          item.start?.date ??
          (item.start?.dateTime ? item.start.dateTime.slice(0, 10) : now.slice(0, 10));
        const startTime = item.start?.dateTime
          ? item.start.dateTime.slice(11, 16)
          : '00:00';
        const endTime = item.end?.dateTime
          ? item.end.dateTime.slice(11, 16)
          : isAllDay
          ? '23:59'
          : '10:00';

        await db.execute({
          sql: `
            INSERT INTO calendar_events (
              id, title, description, category, event_type,
              event_date, start_time, end_time, is_all_day, location,
              google_event_id, created_by, created_at, updated_at
            ) VALUES (?, ?, ?, 'meetings', 'event', ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `,
          args: [
            crypto.randomUUID(),
            item.summary,
            item.description ?? '',
            eventDate,
            startTime,
            endTime,
            isAllDay ? 1 : 0,
            item.location ?? '',
            item.id,
            actor.id,
            now,
            now,
          ],
        });
        imported++;
      }

      // 2. Push local unsynced events to Google Calendar
      if (hasPermission(actor, 'events:create')) {
        const localUnsynced = await db.execute(
          "SELECT * FROM calendar_events WHERE google_event_id = '' LIMIT 20"
        );
        for (const evt of localUnsynced.rows) {
          const isAllDay = Number(evt.is_all_day) === 1;
          const payload = isAllDay
            ? {
                summary: String(evt.title),
                description: String(evt.description ?? ''),
                location: String(evt.location ?? ''),
                start: { date: String(evt.event_date) },
                end: { date: String(evt.event_date) },
              }
            : {
                summary: String(evt.title),
                description: String(evt.description ?? ''),
                location: String(evt.location ?? ''),
                start: {
                  dateTime: `${String(evt.event_date)}T${String(
                    evt.start_time
                  )}:00Z`,
                },
                end: {
                  dateTime: `${String(evt.event_date)}T${String(
                    evt.end_time
                  )}:00Z`,
                },
              };

          const pushRes = await fetch(
            `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(payload),
            }
          );

          if (pushRes.ok) {
            const pushed = (await pushRes.json()) as { id?: string };
            if (pushed.id) {
              await db.execute({
                sql: 'UPDATE calendar_events SET google_event_id = ? WHERE id = ?',
                args: [pushed.id, String(evt.id)],
              });
              exported++;
            }
          }
        }
      }

      await db.execute({
        sql: "UPDATE google_integrations SET last_synced_at = ?, last_error = '' WHERE user_id = ?",
        args: [now, actor.id],
      });

      return jsonResponse({ ok: true, imported, exported, lastSyncedAt: now });
    } catch (err) {
      console.error('Google sync error:', err);
      await db.execute({
        sql: 'UPDATE google_integrations SET last_error = ? WHERE user_id = ?',
        args: ['Google Calendar sync failed', actor.id],
      });
      return jsonResponse(
        { error: 'Google Calendar sync failed. Please check your credentials and try again.' },
        500
      );
    }
  }

  if (url.pathname === '/api/integrations/google' && req.method === 'DELETE') {
    await db.execute({
      sql: 'DELETE FROM google_integrations WHERE user_id = ?',
      args: [actor.id],
    });
    return jsonResponse({ ok: true });
  }

  return null;
}
