import { isTokenBlacklisted, verifyToken } from './auth';
import { getUserWithPermissionsById, type AuthenticatedUser } from './rbac';

export const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS,
    },
  });
}

export async function authenticateRequest(
  req: Request
): Promise<AuthenticatedUser | null> {
  const authHeader = req.headers.get('Authorization') ?? '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  if (!token) return null;

  const payload = await verifyToken(token);
  if (!payload) return null;

  // Reject if JWT has been blacklisted due to permission/role change or logout
  if (await isTokenBlacklisted(payload.jti)) {
    return null;
  }

  const user = await getUserWithPermissionsById(payload.sub);
  if (!user) return null;

  // Use permissions stored in the verified, non-blacklisted JWT
  return {
    ...user,
    roleId: payload.roleId,
    role: payload.role,
    permissions: Array.isArray(payload.permissions)
      ? payload.permissions
      : user.permissions,
  };
}
