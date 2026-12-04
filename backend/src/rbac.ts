import { db } from './db';

export interface AuthenticatedUser {
  id: string;
  fullName: string;
  username: string | null;
  email: string;
  department: string;
  designation: string;
  isVerified: boolean;
  roleId: string;
  role: string;
  roleRank: number;
  isProtected: boolean;
  permissions: string[];
  createdAt: string;
}

export async function getUserWithPermissionsById(
  userId: string
): Promise<AuthenticatedUser | null> {
  const userRes = await db.execute({
    sql: `
      SELECT
        u.id,
        u.full_name,
        u.username,
        u.email,
        u.department,
        u.designation,
        u.is_verified,
        u.role_id,
        u.is_protected,
        u.created_at,
        r.name AS role_name,
        r.rank AS role_rank,
        r.is_protected AS role_protected
      FROM users u
      JOIN roles r ON r.id = u.role_id
      WHERE u.id = ?
    `,
    args: [userId],
  });

  const row = userRes.rows[0];
  if (!row) return null;

  const permRes = await db.execute({
    sql: `
      SELECT p.key
      FROM role_permissions rp
      JOIN permissions p ON p.id = rp.permission_id
      WHERE rp.role_id = ?
    `,
    args: [String(row.role_id)],
  });

  const permissions = permRes.rows.map((p) => String(p.key));

  return {
    id: String(row.id),
    fullName: String(row.full_name),
    username: row.username ? String(row.username) : null,
    email: String(row.email),
    department: String(row.department ?? 'General'),
    designation: String(row.designation ?? 'Faculty'),
    isVerified: Number(row.is_verified ?? 1) === 1,
    roleId: String(row.role_id),
    role: String(row.role_name),
    roleRank: Number(row.role_rank),
    isProtected: Number(row.is_protected) === 1 || Number(row.role_protected) === 1,
    permissions,
    createdAt: String(row.created_at),
  };
}

export function hasPermission(
  user: AuthenticatedUser,
  requiredPermission: string
): boolean {
  return user.permissions.includes(requiredPermission);
}

export function isCentralAdmin(user: AuthenticatedUser): boolean {
  return (
    user.role === 'Developer' ||
    user.role === 'Super Admin' ||
    hasPermission(user, 'departments:manage')
  );
}

export async function getTargetUserSecurity(targetUserId: string): Promise<{
  exists: boolean;
  isProtected: boolean;
  roleName: string;
  roleRank: number;
}> {
  const res = await db.execute({
    sql: `
      SELECT u.is_protected, r.name AS role_name, r.rank AS role_rank, r.is_protected AS role_protected
      FROM users u
      JOIN roles r ON r.id = u.role_id
      WHERE u.id = ?
    `,
    args: [targetUserId],
  });

  const row = res.rows[0];
  if (!row) {
    return { exists: false, isProtected: false, roleName: '', roleRank: 0 };
  }

  const isProtected =
    Number(row.is_protected) === 1 || Number(row.role_protected) === 1;
  return {
    exists: true,
    isProtected,
    roleName: String(row.role_name),
    roleRank: Number(row.role_rank),
  };
}
