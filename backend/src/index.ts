import { db, initDb } from './db';
import {
  blacklistTokenByJti,
  blacklistTokensByRole,
  blacklistTokensByUser,
  hashPassword,
  signToken,
  verifyPassword,
  verifyToken,
} from './auth';
import {
  getTargetUserSecurity,
  getUserWithPermissionsById,
  hasPermission,
} from './rbac';
import { authenticateRequest, CORS_HEADERS, jsonResponse } from './http';
import { handleCalendarsRoutes } from './routes/calendars';
import { handleEventsRoutes } from './routes/events';
import { handleTasksAndPrefsRoutes } from './routes/tasksAndPrefs';
import { handleGoogleSyncRoutes } from './routes/googleSync';
import { handleAuditAndPeopleRoutes } from './routes/auditAndPeople';
import {
  handleDepartmentsRoutes,
  listAllDepartments,
} from './routes/departments';
import {
  handleNotificationsRoutes,
  sendNotification,
} from './routes/notifications';
import { recordAuditLog } from './audit';

const PORT = Number(Bun.env.PORT ?? 3001);

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidUsername(username: string): boolean {
  return /^[a-z0-9_.-]{3,30}$/.test(username);
}

await initDb();

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === '/api/health' && req.method === 'GET') {
      try {
        await db.execute('SELECT 1');
        return jsonResponse({ ok: true, database: 'turso-connected' });
      } catch (err) {
        console.error('Health check failed:', err);
        return jsonResponse({ ok: false, error: 'Database unavailable' }, 500);
      }
    }

    if (url.pathname === '/api/departments/public' && req.method === 'GET') {
      const departments = await listAllDepartments();
      return jsonResponse({ departments });
    }

    // Register
    if (url.pathname === '/api/auth/register' && req.method === 'POST') {
      try {
        const body = (await req.json()) as {
          fullName?: string;
          username?: string;
          email?: string;
          password?: string;
          department?: string;
          designation?: string;
        };

        const fullName = body.fullName?.trim() ?? '';
        const email = body.email?.trim().toLowerCase() ?? '';
        const rawUsername = body.username?.trim().toLowerCase() ?? '';
        const password = body.password ?? '';
        const department = body.department?.trim() || 'Computer Science';
        const designation = body.designation?.trim() || 'Faculty';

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
            INSERT INTO users (id, full_name, username, email, password_hash, department, designation, is_verified, role_id, is_protected, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 0, ?)
          `,
          args: [
            id,
            fullName,
            rawUsername || null,
            email,
            passwordHash,
            department,
            designation,
            roleId,
            createdAt,
          ],
        });

        const user = await getUserWithPermissionsById(id);
        if (!user) {
          return jsonResponse({ error: 'Account creation failed.' }, 500);
        }

        await recordAuditLog({
          actorId: user.id,
          actorName: user.fullName,
          actorRole: user.role,
          actionType: 'user:register',
          targetType: 'user',
          targetId: user.id,
          targetLabel: `${user.fullName} (${user.email})`,
          updatedValues: {
            role: user.role,
            email: user.email,
            department,
            designation,
            isVerified: false,
          },
        });

        // Notify Super Admins, Developers, and the department's HOD (Manager)
        const adminsRes = await db.execute({
          sql: `
            SELECT u.id, u.email
            FROM users u
            JOIN roles r ON r.id = u.role_id
            WHERE u.is_verified = 1
              AND (
                r.name IN ('Super Admin', 'Developer')
                OR (r.name = 'Manager' AND LOWER(u.department) = LOWER(?))
              )
          `,
          args: [department],
        });
        for (const adm of adminsRes.rows) {
          await sendNotification({
            recipientUserId: String(adm.id),
            recipientEmail: String(adm.email),
            subject: 'New User Pending Verification',
            message: `${fullName} (${designation}, ${department}) registered and is awaiting verification and role assignment.`,
            type: 'verification',
          });
        }

        return jsonResponse(
          {
            pendingVerification: true,
            message:
              'Account created! A Super Admin will verify your account and assign your role before you can sign in.',
          },
          201
        );
      } catch (err) {
        console.error('Register error:', err);
        return jsonResponse(
          { error: 'Unable to create account right now. Please try again.' },
          500
        );
      }
    }

    // Login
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
          sql: 'SELECT id, password_hash, is_verified FROM users WHERE email = ? OR username = ? LIMIT 1',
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

        if (Number(row.is_verified ?? 1) === 0) {
          return jsonResponse(
            {
              error:
                'Your account is pending verification by the Super Admin. Please wait for approval.',
            },
            403
          );
        }

        const user = await getUserWithPermissionsById(String(row.id));
        if (!user) {
          return jsonResponse({ error: 'User account not found.' }, 404);
        }

        const { token, expiresAt } = await signToken({
          sub: user.id,
          email: user.email,
          name: user.fullName,
          roleId: user.roleId,
          role: user.role,
          permissions: user.permissions,
        });

        return jsonResponse({ user, token, expiresAt });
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

    // Logout (blacklist current JWT until its expiration)
    if (url.pathname === '/api/auth/logout' && req.method === 'POST') {
      const authHeader = req.headers.get('Authorization') ?? '';
      const rawToken = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : '';
      if (rawToken) {
        const payload = await verifyToken(rawToken);
        if (payload) {
          await blacklistTokenByJti(
            payload.jti,
            payload.sub,
            payload.exp,
            'logout'
          );
        }
      }
      return jsonResponse({ ok: true });
    }

    // Users & Roles RBAC
    if (url.pathname === '/api/users' && req.method === 'GET') {
      const actor = await authenticateRequest(req);
      if (!actor) return jsonResponse({ error: 'Unauthorized.' }, 401);

      const canReadAll = hasPermission(actor, 'users:read:all');
      const canReadAdmins = hasPermission(actor, 'users:read:admins');
      const canApproveDept = hasPermission(actor, 'events:approve');
      if (!canReadAll && !canReadAdmins && !canApproveDept) {
        return jsonResponse(
          { error: 'Forbidden: insufficient permissions to view users.' },
          403
        );
      }

      const res = canReadAll
        ? await db.execute(`
          SELECT u.id, u.full_name, u.username, u.email, u.department, u.designation, u.is_verified, u.is_protected, u.created_at,
                 r.id AS role_id, r.name AS role_name, r.rank AS role_rank
          FROM users u
          JOIN roles r ON r.id = u.role_id
          ORDER BY u.is_verified ASC, r.rank DESC, u.created_at ASC
        `)
        : canReadAdmins
        ? await db.execute(`
          SELECT u.id, u.full_name, u.username, u.email, u.department, u.designation, u.is_verified, u.is_protected, u.created_at,
                 r.id AS role_id, r.name AS role_name, r.rank AS role_rank
          FROM users u
          JOIN roles r ON r.id = u.role_id
          WHERE r.name IN ('Manager', 'Admin', 'User') AND u.is_protected = 0
          ORDER BY u.is_verified ASC, r.rank DESC, u.created_at ASC
        `)
        : await db.execute({
            sql: `
              SELECT u.id, u.full_name, u.username, u.email, u.department, u.designation, u.is_verified, u.is_protected, u.created_at,
                     r.id AS role_id, r.name AS role_name, r.rank AS role_rank
              FROM users u
              JOIN roles r ON r.id = u.role_id
              WHERE LOWER(u.department) = LOWER(?)
                AND r.name IN ('Admin', 'User')
                AND u.is_protected = 0
              ORDER BY u.is_verified ASC, r.rank DESC, u.created_at ASC
            `,
            args: [actor.department],
          });
      const users = res.rows.map((r) => ({
        id: String(r.id),
        fullName: String(r.full_name),
        username: r.username ? String(r.username) : null,
        email: String(r.email),
        department: String(r.department ?? 'General'),
        designation: String(r.designation ?? 'Faculty'),
        isVerified: Number(r.is_verified ?? 1) === 1,
        roleId: String(r.role_id),
        role: String(r.role_name),
        roleRank: Number(r.role_rank),
        isProtected: Number(r.is_protected) === 1,
        createdAt: String(r.created_at),
      }));
      return jsonResponse({ users });
    }

    if (
      url.pathname.startsWith('/api/users/') &&
      url.pathname.endsWith('/verify') &&
      req.method === 'PATCH'
    ) {
      const actor = await authenticateRequest(req);
      if (!actor) return jsonResponse({ error: 'Unauthorized.' }, 401);

      const canSuperOrAdminVerify =
        hasPermission(actor, 'users:promote:admin') ||
        hasPermission(actor, 'users:promote:super_admin');
      const canHodVerify =
        actor.role === 'Manager' && hasPermission(actor, 'events:approve');

      if (!canSuperOrAdminVerify && !canHodVerify) {
        return jsonResponse(
          { error: 'Forbidden: only Super Admin or Department HOD can verify user accounts.' },
          403
        );
      }

      const targetId = url.pathname
        .slice('/api/users/'.length, -'/verify'.length)
        .trim();
      const targetUser = await getTargetUserSecurity(targetId);
      if (!targetUser.exists) {
        return jsonResponse({ error: 'User not found.' }, 404);
      }
      const targetDetails = await getUserWithPermissionsById(targetId);
      if (!targetDetails) {
        return jsonResponse({ error: 'User not found.' }, 404);
      }

      if (
        !canSuperOrAdminVerify &&
        targetDetails.department.toLowerCase() !== actor.department.toLowerCase()
      ) {
        return jsonResponse(
          {
            error: `Forbidden: HODs can only verify registrations in their own department (${actor.department}).`,
          },
          403
        );
      }

      const body = (await req.json()) as {
        roleName?: string;
        department?: string;
      };
      const nextDept = canSuperOrAdminVerify
        ? body.department?.trim() || targetDetails.department
        : targetDetails.department;
      let nextRoleId = targetDetails.roleId;
      let nextRoleName = targetDetails.role;

      if (body.roleName?.trim()) {
        const rRes = await db.execute({
          sql: 'SELECT id, name, is_protected FROM roles WHERE name = ? LIMIT 1',
          args: [body.roleName.trim()],
        });
        const rRow = rRes.rows[0];
        if (rRow && Number(rRow.is_protected) !== 1) {
          const rName = String(rRow.name);
          const allowed =
            rName === 'Super Admin'
              ? hasPermission(actor, 'users:promote:super_admin')
              : rName === 'Manager'
              ? canSuperOrAdminVerify
              : true;
          if (allowed) {
            nextRoleId = String(rRow.id);
            nextRoleName = rName;
          }
        }
      }

      await db.execute({
        sql: 'UPDATE users SET is_verified = 1, role_id = ?, department = ? WHERE id = ?',
        args: [nextRoleId, nextDept, targetId],
      });

      await sendNotification({
        recipientUserId: targetDetails.id,
        recipientEmail: targetDetails.email,
        subject: 'Your Cadence Account Has Been Verified',
        message: `Welcome ${targetDetails.fullName}! Your account is verified for ${nextDept} with role ${nextRoleName}. You can now sign in.`,
        type: 'verification',
      });

      await recordAuditLog({
        actorId: actor.id,
        actorName: actor.fullName,
        actorRole: actor.role,
        actionType: 'user:verify',
        targetType: 'user',
        targetId,
        targetLabel: `${targetDetails.fullName} (${targetDetails.email})`,
        updatedValues: { isVerified: true, role: nextRoleName, department: nextDept },
      });

      const updated = await getUserWithPermissionsById(targetId);
      return jsonResponse({ user: updated });
    }

    if (
      url.pathname.startsWith('/api/users/') &&
      url.pathname.endsWith('/department') &&
      req.method === 'PATCH'
    ) {
      const actor = await authenticateRequest(req);
      if (!actor) return jsonResponse({ error: 'Unauthorized.' }, 401);

      if (
        !hasPermission(actor, 'departments:manage') &&
        !hasPermission(actor, 'users:promote:admin')
      ) {
        return jsonResponse(
          { error: 'Forbidden: insufficient permissions to assign departments.' },
          403
        );
      }

      const targetId = url.pathname
        .slice('/api/users/'.length, -'/department'.length)
        .trim();
      const body = (await req.json()) as { department?: string };
      const department = body.department?.trim() ?? '';
      if (!department) {
        return jsonResponse({ error: 'Department is required.' }, 400);
      }

      const targetSec = await getTargetUserSecurity(targetId);
      if (!targetSec.exists) {
        return jsonResponse({ error: 'User not found.' }, 404);
      }

      await db.execute({
        sql: 'UPDATE users SET department = ? WHERE id = ?',
        args: [department, targetId],
      });

      await recordAuditLog({
        actorId: actor.id,
        actorName: actor.fullName,
        actorRole: actor.role,
        actionType: 'user:department',
        targetType: 'user',
        targetId,
        targetLabel: department,
        updatedValues: { department },
      });

      return jsonResponse({ ok: true, userId: targetId, department });
    }

    if (
      url.pathname.startsWith('/api/users/') &&
      url.pathname.endsWith('/role') &&
      req.method === 'PATCH'
    ) {
      const actor = await authenticateRequest(req);
      if (!actor) return jsonResponse({ error: 'Unauthorized.' }, 401);

      const targetId = url.pathname
        .slice('/api/users/'.length, -'/role'.length)
        .trim();
      const target = await getTargetUserSecurity(targetId);
      if (!target.exists) return jsonResponse({ error: 'User not found.' }, 404);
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
          { error: 'Forbidden: You cannot modify an account with equal or higher rank.' },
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
      if (!roleRow) return jsonResponse({ error: 'Invalid role specified.' }, 400);
      if (Number(roleRow.is_protected) === 1) {
        return jsonResponse(
          { error: 'Forbidden: The protected Developer role cannot be assigned.' },
          403
        );
      }

      const targetRoleName = String(roleRow.name);
      const canPromoteSuperAdmin = hasPermission(actor, 'users:promote:super_admin');
      const canPromoteAdmin = hasPermission(actor, 'users:promote:admin');
      const isHodManager =
        actor.role === 'Manager' && hasPermission(actor, 'events:approve');

      if (targetRoleName === 'Super Admin' && !canPromoteSuperAdmin) {
        return jsonResponse(
          { error: 'Forbidden: Only the Developer can promote or demote Super Admin accounts.' },
          403
        );
      }
      if (targetRoleName === 'Manager' && !canPromoteAdmin && !canPromoteSuperAdmin) {
        return jsonResponse(
          { error: 'Forbidden: Only Super Admin can appoint HOD Managers.' },
          403
        );
      }
      if (
        (targetRoleName === 'Admin' || targetRoleName === 'User') &&
        !canPromoteAdmin &&
        !canPromoteSuperAdmin &&
        !isHodManager
      ) {
        return jsonResponse(
          { error: 'Forbidden: insufficient permissions to change roles.' },
          403
        );
      }
      if (isHodManager && !canPromoteAdmin && !canPromoteSuperAdmin) {
        const targetDetails = await getUserWithPermissionsById(targetId);
        if (
          !targetDetails ||
          targetDetails.department.toLowerCase() !== actor.department.toLowerCase()
        ) {
          return jsonResponse(
            {
              error: `Forbidden: HODs can only manage roles within their own department (${actor.department}).`,
            },
            403
          );
        }
      }

      await db.execute({
        sql: 'UPDATE users SET role_id = ? WHERE id = ?',
        args: [String(roleRow.id), targetId],
      });
      await blacklistTokensByUser(targetId, 'user_role_changed');
      const updated = await getUserWithPermissionsById(targetId);

      if (updated) {
        await recordAuditLog({
          actorId: actor.id,
          actorName: actor.fullName,
          actorRole: actor.role,
          actionType: 'user:role_change',
          targetType: 'user',
          targetId,
          targetLabel: `${updated.fullName} (${updated.email})`,
          previousValues: { role: target.roleName },
          updatedValues: { role: updated.role },
        });
      }

      return jsonResponse({ user: updated });
    }

    if (
      url.pathname.startsWith('/api/users/') &&
      !url.pathname.endsWith('/role') &&
      req.method === 'DELETE'
    ) {
      const actor = await authenticateRequest(req);
      if (!actor) return jsonResponse({ error: 'Unauthorized.' }, 401);

      const targetId = url.pathname.slice('/api/users/'.length).trim();
      const target = await getTargetUserSecurity(targetId);
      if (!target.exists) return jsonResponse({ error: 'User not found.' }, 404);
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
          { error: 'Forbidden: You cannot delete an account with equal or higher rank.' },
          403
        );
      }

      const canDeleteSuperAdmin = hasPermission(actor, 'users:delete:super_admin');
      const canDeleteAdmin = hasPermission(actor, 'users:delete:admin');
      if (target.roleName === 'Super Admin' && !canDeleteSuperAdmin) {
        return jsonResponse(
          { error: 'Forbidden: Only the Developer can delete Super Admin accounts.' },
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

      const targetUser = await getUserWithPermissionsById(targetId);
      await blacklistTokensByUser(targetId, 'user_deleted');
      await db.execute({ sql: 'DELETE FROM users WHERE id = ?', args: [targetId] });

      await recordAuditLog({
        actorId: actor.id,
        actorName: actor.fullName,
        actorRole: actor.role,
        actionType: 'user:delete',
        targetType: 'user',
        targetId,
        targetLabel: targetUser
          ? `${targetUser.fullName} (${targetUser.email})`
          : targetId,
        previousValues: targetUser
          ? { role: targetUser.role, email: targetUser.email }
          : { role: target.roleName },
      });

      return jsonResponse({ ok: true, deletedUserId: targetId });
    }

    if (url.pathname === '/api/roles' && req.method === 'GET') {
      const actor = await authenticateRequest(req);
      if (!actor) return jsonResponse({ error: 'Unauthorized.' }, 401);

      if (
        actor.role !== 'Developer' ||
        !hasPermission(actor, 'permissions:manage:all')
      ) {
        return jsonResponse(
          { error: 'Forbidden: Only the Developer can view permissions.' },
          403
        );
      }

      const rolesRes = await db.execute(
        'SELECT id, name, rank, is_protected FROM roles ORDER BY rank DESC'
      );
      const permsRes = await db.execute(
        'SELECT id, key, description FROM permissions ORDER BY key ASC'
      );
      const rpRes = await db.execute('SELECT role_id, permission_id FROM role_permissions');

      const rolePermMap = new Map<string, string[]>();
      for (const row of rpRes.rows) {
        const rId = String(row.role_id);
        const list = rolePermMap.get(rId) ?? [];
        list.push(String(row.permission_id));
        rolePermMap.set(rId, list);
      }

      return jsonResponse({
        roles: rolesRes.rows.map((r) => ({
          id: String(r.id),
          name: String(r.name),
          rank: Number(r.rank),
          isProtected: Number(r.is_protected) === 1,
          permissionIds: rolePermMap.get(String(r.id)) ?? [],
        })),
        permissions: permsRes.rows.map((p) => ({
          id: String(p.id),
          key: String(p.key),
          description: String(p.description),
        })),
      });
    }

    if (
      url.pathname.startsWith('/api/roles/') &&
      url.pathname.endsWith('/permissions') &&
      req.method === 'PATCH'
    ) {
      const actor = await authenticateRequest(req);
      if (!actor) return jsonResponse({ error: 'Unauthorized.' }, 401);

      const roleId = url.pathname
        .slice('/api/roles/'.length, -'/permissions'.length)
        .trim();
      const roleRes = await db.execute({
        sql: 'SELECT id, name, is_protected FROM roles WHERE id = ? LIMIT 1',
        args: [roleId],
      });
      const roleRow = roleRes.rows[0];
      if (!roleRow) return jsonResponse({ error: 'Role not found.' }, 404);
      if (Number(roleRow.is_protected) === 1) {
        return jsonResponse(
          { error: 'Forbidden: Developer role permissions are permanently protected.' },
          403
        );
      }

      if (
        actor.role !== 'Developer' ||
        !hasPermission(actor, 'permissions:manage:all')
      ) {
        return jsonResponse(
          { error: 'Forbidden: Only the Developer can modify permissions.' },
          403
        );
      }

      const body = (await req.json()) as { permissionIds?: string[] };
      const requestedIds = Array.isArray(body.permissionIds) ? body.permissionIds : [];
      const validPermsRes = await db.execute('SELECT id FROM permissions');
      const allowedSet = new Set(validPermsRes.rows.map((r) => String(r.id)));
      const filteredIds = requestedIds.filter((id) => allowedSet.has(id));

      const prevRp = await db.execute({
        sql: 'SELECT p.key FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ?',
        args: [roleId],
      });
      const prevKeys = prevRp.rows.map((r) => String(r.key));

      await db.execute({ sql: 'DELETE FROM role_permissions WHERE role_id = ?', args: [roleId] });
      for (const permId of filteredIds) {
        await db.execute({
          sql: 'INSERT OR IGNORE INTO role_permissions (role_id, permission_id) VALUES (?, ?)',
          args: [roleId, permId],
        });
      }

      const nextRp = await db.execute({
        sql: 'SELECT p.key FROM role_permissions rp JOIN permissions p ON p.id = rp.permission_id WHERE rp.role_id = ?',
        args: [roleId],
      });
      const nextKeys = nextRp.rows.map((r) => String(r.key));

      // Blacklist all active JWTs for this role until their expiration time
      const revokedTokensCount = await blacklistTokensByRole(
        roleId,
        'role_permissions_updated'
      );

      await recordAuditLog({
        actorId: actor.id,
        actorName: actor.fullName,
        actorRole: actor.role,
        actionType: 'permissions:update',
        targetType: 'role',
        targetId: roleId,
        targetLabel: String(roleRow.name),
        previousValues: { permissions: prevKeys },
        updatedValues: { permissions: nextKeys },
      });

      return jsonResponse({
        ok: true,
        roleId,
        permissionIds: filteredIds,
        revokedTokensCount,
      });
    }

    // Protected Calendar, Events, Tasks, Preferences, Analytics & Google Sync routes
    const actor = await authenticateRequest(req);
    if (!actor) {
      return jsonResponse({ error: 'Unauthorized.' }, 401);
    }

    const notifRes = await handleNotificationsRoutes(req, url, actor);
    if (notifRes) return notifRes;

    const deptRes = await handleDepartmentsRoutes(req, url, actor);
    if (deptRes) return deptRes;

    const calRes = await handleCalendarsRoutes(req, url, actor);
    if (calRes) return calRes;

    const evtRes = await handleEventsRoutes(req, url, actor);
    if (evtRes) return evtRes;

    const tpRes = await handleTasksAndPrefsRoutes(req, url, actor);
    if (tpRes) return tpRes;

    const gRes = await handleGoogleSyncRoutes(req, url, actor);
    if (gRes) return gRes;

    const apRes = await handleAuditAndPeopleRoutes(req, url, actor);
    if (apRes) return apRes;

    return jsonResponse({ error: 'Not found' }, 404);
  },
});

console.log(`Cadence Bun API listening on http://localhost:${server.port}`);
