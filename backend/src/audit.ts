import { db } from './db';

export interface AuditLogInput {
  actorId: string;
  actorName: string;
  actorRole: string;
  actionType: string;
  targetType: 'event' | 'user' | 'role' | 'calendar' | 'auth';
  targetId: string;
  targetLabel: string;
  previousValues?: Record<string, unknown>;
  updatedValues?: Record<string, unknown>;
}

export async function recordAuditLog(input: AuditLogInput): Promise<void> {
  try {
    await db.execute({
      sql: `
        INSERT INTO activity_logs (
          id, actor_id, actor_name, actor_role, action_type,
          target_type, target_id, target_label, previous_values, updated_values, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `,
      args: [
        crypto.randomUUID(),
        input.actorId,
        input.actorName,
        input.actorRole,
        input.actionType,
        input.targetType,
        input.targetId,
        input.targetLabel,
        JSON.stringify(input.previousValues ?? {}),
        JSON.stringify(input.updatedValues ?? {}),
        new Date().toISOString(),
      ],
    });
  } catch (err) {
    console.error('Failed to record audit log:', err);
  }
}
