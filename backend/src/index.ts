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
import { sendOtpEmail } from './email';
import { recordAuditLog } from './audit';
import {
  checkAuthBackoff,
  checkSlidingWindowLimit,
  getClientIp,
  getRateLimitConfig,
  rateLimitResponse,
  recordAuthFailure,
  resetAuthBackoff,
} from './rateLimit';
import { PATTERNS, parseValidatedJson } from './validate';

const OTP_EXPIRY_MINUTES = 10;
const OTP_RESEND_COOLDOWN_SECONDS = 30;
const OTP_MAX_ATTEMPTS = 5;
const OTP_MAX_RESENDS = 5;

function generateSixDigitOtp(): string {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return String(100000 + (arr[0] % 900000));
}

function hashOtp(email: string, otp: string): string {
  const hasher = new Bun.CryptoHasher('sha256');
  hasher.update(`${email.toLowerCase()}:${otp}`);
  return hasher.digest('hex');
}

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
    try {
    const url = new URL(req.url);
    const rl = getRateLimitConfig();
    const clientIp = getClientIp(req);

    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === '/api/health' && req.method === 'GET') {
      const pub = checkSlidingWindowLimit(`pub:${clientIp}`, rl.publicMax, rl.publicWindowMs);
      if (!pub.allowed) return rateLimitResponse(pub.retryAfterSeconds);
      try {
        await db.execute('SELECT 1');
        return jsonResponse({ ok: true, database: 'turso-connected' });
      } catch (err) {
        console.error('Health check failed:', err);
        return jsonResponse({ ok: false, error: 'Database unavailable' }, 500);
      }
    }

    if (url.pathname === '/api/departments/public' && req.method === 'GET') {
      const pub = checkSlidingWindowLimit(`pub:${clientIp}`, rl.publicMax, rl.publicWindowMs);
      if (!pub.allowed) return rateLimitResponse(pub.retryAfterSeconds);
      const departments = await listAllDepartments();
      return jsonResponse({ departments });
    }

    // Register
    if (url.pathname === '/api/auth/register' && req.method === 'POST') {
      try {
        const ipLimit = checkSlidingWindowLimit(`auth-ip:${clientIp}`, rl.authIpMax, rl.authWindowMs);
        if (!ipLimit.allowed) return rateLimitResponse(ipLimit.retryAfterSeconds);

        const parsed = await parseValidatedJson<{
          fullName: string;
          username?: string;
          email: string;
          password: string;
          department?: string;
          designation?: string;
        }>(req, {
          fullName: { type: 'string', required: true, minLength: 2, maxLength: 100 },
          username: {
            type: 'string',
            maxLength: 30,
            pattern: PATTERNS.username,
            patternMessage:
              'Username must be 3-30 characters (lowercase letters, numbers, ., _, -).',
          },
          email: {
            type: 'string',
            required: true,
            maxLength: 254,
            pattern: PATTERNS.email,
            patternMessage: 'Please enter a valid email address.',
          },
          password: { type: 'string', required: true, trim: false, minLength: 8, maxLength: 128 },
          department: { type: 'string', maxLength: 80 },
          designation: { type: 'string', maxLength: 80 },
        });
        if (!parsed.ok) {
          return jsonResponse({ error: parsed.error }, 400);
        }

        const fullName = parsed.data.fullName;
        const email = parsed.data.email.toLowerCase();
        const rawUsername = (parsed.data.username ?? '').toLowerCase();
        const password = parsed.data.password;
        const department = parsed.data.department || 'Computer Science';
        const designation = parsed.data.designation || 'Faculty';

        const acctLimit = checkSlidingWindowLimit(
          `auth-acct:reg:${email}`,
          rl.authAccountMax,
          rl.authWindowMs
        );
        if (!acctLimit.allowed) return rateLimitResponse(acctLimit.retryAfterSeconds);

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

        const existingOtp = await db.execute({
          sql: 'SELECT last_sent_at FROM email_otps WHERE email = ? LIMIT 1',
          args: [email],
        });
        if (existingOtp.rows[0]) {
          const elapsedSec = Math.floor(
            (Date.now() -
              new Date(String(existingOtp.rows[0].last_sent_at)).getTime()) /
              1000
          );
          if (elapsedSec < OTP_RESEND_COOLDOWN_SECONDS) {
            return jsonResponse(
              {
                error: `Please wait ${
                  OTP_RESEND_COOLDOWN_SECONDS - elapsedSec
                }s before requesting another OTP.`,
                retryAfterSeconds: OTP_RESEND_COOLDOWN_SECONDS - elapsedSec,
              },
              429
            );
          }
        }

        const otp = generateSixDigitOtp();
        const otpHash = hashOtp(email, otp);
        const passwordHash = await hashPassword(password);
        const now = new Date();
        const expiresAt = new Date(
          now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000
        ).toISOString();

        const pendingPayload = JSON.stringify({
          fullName,
          rawUsername: rawUsername || null,
          email,
          passwordHash,
          department,
          designation,
        });

        await db.execute({
          sql: `
            INSERT INTO email_otps (email, otp_hash, expires_at, attempts, resend_count, last_sent_at, pending_payload_json)
            VALUES (?, ?, ?, 0, 0, ?, ?)
            ON CONFLICT(email) DO UPDATE SET
              otp_hash = excluded.otp_hash,
              expires_at = excluded.expires_at,
              attempts = 0,
              resend_count = 0,
              last_sent_at = excluded.last_sent_at,
              pending_payload_json = excluded.pending_payload_json
          `,
          args: [email, otpHash, expiresAt, now.toISOString(), pendingPayload],
        });

        try {
          await sendOtpEmail(email, fullName, otp, OTP_EXPIRY_MINUTES);
        } catch (mailErr) {
          console.error('SMTP OTP send failed:', mailErr);
          return jsonResponse(
            {
              error:
                'Unable to send verification OTP email right now. Please try again later.',
            },
            503
          );
        }

        return jsonResponse({
          otpRequired: true,
          email,
          expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
          cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
          message: `We sent a 6-digit OTP to ${email}. Enter it within ${OTP_EXPIRY_MINUTES} minutes to verify your email.`,
        });
      } catch (err) {
        console.error('Register error:', err);
        return jsonResponse(
          { error: 'Unable to create account right now. Please try again.' },
          500
        );
      }
    }

    // Verify Registration Email OTP
    if (url.pathname === '/api/auth/verify-otp' && req.method === 'POST') {
      try {
        const ipLimit = checkSlidingWindowLimit(`auth-ip:${clientIp}`, rl.authIpMax, rl.authWindowMs);
        if (!ipLimit.allowed) return rateLimitResponse(ipLimit.retryAfterSeconds);

        const parsed = await parseValidatedJson<{ email: string; otp: string }>(req, {
          email: {
            type: 'string',
            required: true,
            maxLength: 254,
            pattern: PATTERNS.email,
            patternMessage: 'Valid email and 6-digit OTP are required.',
          },
          otp: {
            type: 'string',
            required: true,
            pattern: PATTERNS.otp,
            patternMessage: 'Valid email and 6-digit OTP are required.',
          },
        });
        if (!parsed.ok) {
          return jsonResponse({ error: parsed.error }, 400);
        }

        const email = parsed.data.email.toLowerCase();
        const otp = parsed.data.otp;

        const backoff = checkAuthBackoff(`otp:${clientIp}:${email}`);
        if (!backoff.allowed) {
          return rateLimitResponse(
            backoff.retryAfterSeconds,
            `Too many failed OTP attempts. Please wait ${backoff.retryAfterSeconds}s before trying again.`
          );
        }

        const acctLimit = checkSlidingWindowLimit(
          `auth-acct:otp:${email}`,
          rl.authAccountMax,
          rl.authWindowMs
        );
        if (!acctLimit.allowed) return rateLimitResponse(acctLimit.retryAfterSeconds);

        const otpRes = await db.execute({
          sql: 'SELECT * FROM email_otps WHERE email = ? LIMIT 1',
          args: [email],
        });
        const otpRow = otpRes.rows[0];
        if (!otpRow) {
          return jsonResponse(
            { error: 'No pending registration found for this email. Please register again.' },
            404
          );
        }

        if (new Date(String(otpRow.expires_at)).getTime() < Date.now()) {
          return jsonResponse(
            { error: 'OTP has expired. Please request a new OTP.' },
            410
          );
        }

        const attempts = Number(otpRow.attempts ?? 0);
        if (attempts >= OTP_MAX_ATTEMPTS) {
          return jsonResponse(
            {
              error:
                'Too many failed verification attempts. Please request a new OTP.',
            },
            429
          );
        }

        const candidateHash = hashOtp(email, otp);
        if (candidateHash !== String(otpRow.otp_hash)) {
          recordAuthFailure(`otp:${clientIp}:${email}`, rl.authAccountMax);
          const nextAttempts = attempts + 1;
          await db.execute({
            sql: 'UPDATE email_otps SET attempts = ? WHERE email = ?',
            args: [nextAttempts, email],
          });
          const remaining = Math.max(0, OTP_MAX_ATTEMPTS - nextAttempts);
          return jsonResponse(
            {
              error:
                remaining > 0
                  ? `Invalid OTP. ${remaining} attempt${
                      remaining === 1 ? '' : 's'
                    } remaining.`
                  : 'Too many failed verification attempts. Please request a new OTP.',
            },
            remaining > 0 ? 400 : 429
          );
        }

        const pending = JSON.parse(String(otpRow.pending_payload_json)) as {
          fullName: string;
          rawUsername: string | null;
          email: string;
          passwordHash: string;
          department: string;
          designation: string;
        };

        const defaultRoleRes = await db.execute({
          sql: "SELECT id FROM roles WHERE name = 'Student' LIMIT 1",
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
        const createdAt = new Date().toISOString();

        await db.execute({
          sql: `
            INSERT INTO users (id, full_name, username, email, password_hash, department, designation, is_verified, role_id, is_protected, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?, 0, ?)
          `,
          args: [
            id,
            pending.fullName,
            pending.rawUsername,
            pending.email,
            pending.passwordHash,
            pending.department,
            pending.designation,
            roleId,
            createdAt,
          ],
        });

        await db.execute({
          sql: 'DELETE FROM email_otps WHERE email = ?',
          args: [email],
        });
        resetAuthBackoff(`otp:${clientIp}:${email}`);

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
            department: pending.department,
            designation: pending.designation,
            emailVerified: true,
            isVerified: false,
          },
        });

        const adminsRes = await db.execute({
          sql: `
            SELECT u.id, u.email
            FROM users u
            JOIN roles r ON r.id = u.role_id
            WHERE u.is_verified = 1
              AND (
                r.name IN ('Mgmt', 'Developer')
                OR (r.name = 'HOD' AND LOWER(u.department) = LOWER(?))
              )
          `,
          args: [pending.department],
        });
        for (const adm of adminsRes.rows) {
          await sendNotification({
            recipientUserId: String(adm.id),
            recipientEmail: String(adm.email),
            subject: 'New User Pending Verification',
            message: `${pending.fullName} (${pending.designation}, ${pending.department}) verified their email and is awaiting account approval and role assignment.`,
            type: 'verification',
          });
        }

        return jsonResponse(
          {
            pendingVerification: true,
            message:
              'Email verified! Mgmt or your Department HOD will verify your account and assign your role before you can sign in.',
          },
          201
        );
      } catch (err) {
        console.error('Verify OTP error:', err);
        return jsonResponse(
          { error: 'Unable to verify OTP right now. Please try again.' },
          500
        );
      }
    }

    // Resend Registration Email OTP
    if (url.pathname === '/api/auth/resend-otp' && req.method === 'POST') {
      try {
        const ipLimit = checkSlidingWindowLimit(`auth-ip:${clientIp}`, rl.authIpMax, rl.authWindowMs);
        if (!ipLimit.allowed) return rateLimitResponse(ipLimit.retryAfterSeconds);

        const parsed = await parseValidatedJson<{ email: string }>(req, {
          email: {
            type: 'string',
            required: true,
            maxLength: 254,
            pattern: PATTERNS.email,
            patternMessage: 'Please enter a valid email address.',
          },
        });
        if (!parsed.ok) {
          return jsonResponse({ error: parsed.error }, 400);
        }
        const email = parsed.data.email.toLowerCase();

        const acctLimit = checkSlidingWindowLimit(
          `auth-acct:resend:${email}`,
          rl.authAccountMax,
          rl.authWindowMs
        );
        if (!acctLimit.allowed) return rateLimitResponse(acctLimit.retryAfterSeconds);

        const otpRes = await db.execute({
          sql: 'SELECT * FROM email_otps WHERE email = ? LIMIT 1',
          args: [email],
        });
        const otpRow = otpRes.rows[0];
        if (!otpRow) {
          return jsonResponse(
            { error: 'No pending registration found for this email.' },
            404
          );
        }

        const resendCount = Number(otpRow.resend_count ?? 0);
        if (resendCount >= OTP_MAX_RESENDS) {
          return jsonResponse(
            {
              error:
                'Maximum OTP resend limit reached. Please start registration again later.',
            },
            429
          );
        }

        const elapsedSec = Math.floor(
          (Date.now() - new Date(String(otpRow.last_sent_at)).getTime()) / 1000
        );
        if (elapsedSec < OTP_RESEND_COOLDOWN_SECONDS) {
          return jsonResponse(
            {
              error: `Please wait ${
                OTP_RESEND_COOLDOWN_SECONDS - elapsedSec
              }s before resending the OTP.`,
              retryAfterSeconds: OTP_RESEND_COOLDOWN_SECONDS - elapsedSec,
            },
            429
          );
        }

        const pending = JSON.parse(String(otpRow.pending_payload_json)) as {
          fullName: string;
        };
        const otp = generateSixDigitOtp();
        const otpHash = hashOtp(email, otp);
        const now = new Date();
        const expiresAt = new Date(
          now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000
        ).toISOString();

        await db.execute({
          sql: `
            UPDATE email_otps
            SET otp_hash = ?, expires_at = ?, attempts = 0, resend_count = ?, last_sent_at = ?
            WHERE email = ?
          `,
          args: [
            otpHash,
            expiresAt,
            resendCount + 1,
            now.toISOString(),
            email,
          ],
        });

        await sendOtpEmail(email, pending.fullName, otp, OTP_EXPIRY_MINUTES);

        return jsonResponse({
          ok: true,
          expiresInSeconds: OTP_EXPIRY_MINUTES * 60,
          cooldownSeconds: OTP_RESEND_COOLDOWN_SECONDS,
          message: `A new 6-digit OTP has been sent to ${email}.`,
        });
      } catch (err) {
        console.error('Resend OTP error:', err);
        return jsonResponse(
          {
            error: 'Unable to resend OTP right now. Please try again later.',
          },
          500
        );
      }
    }

    // Login
    if (url.pathname === '/api/auth/login' && req.method === 'POST') {
      try {
        const ipLimit = checkSlidingWindowLimit(`auth-ip:${clientIp}`, rl.authIpMax, rl.authWindowMs);
        if (!ipLimit.allowed) return rateLimitResponse(ipLimit.retryAfterSeconds);

        const parsed = await parseValidatedJson<{
          email?: string;
          identifier?: string;
          password: string;
        }>(req, {
          email: {
            type: 'string',
            maxLength: 254,
            pattern: PATTERNS.email,
            patternMessage: 'Please enter a valid email address.',
          },
          identifier: { type: 'string', maxLength: 254 },
          password: { type: 'string', required: true, trim: false, minLength: 1, maxLength: 128 },
        });
        if (!parsed.ok) {
          return jsonResponse({ error: parsed.error }, 400);
        }

        const email = (parsed.data.email ?? parsed.data.identifier ?? '').toLowerCase();
        const password = parsed.data.password;

        if (!email || !password) {
          return jsonResponse(
            { error: 'Email and password are required.' },
            400
          );
        }

        const backoff = checkAuthBackoff(`login:${clientIp}:${email}`);
        if (!backoff.allowed) {
          return rateLimitResponse(
            backoff.retryAfterSeconds,
            `Too many failed sign-in attempts. Please wait ${backoff.retryAfterSeconds}s before trying again.`
          );
        }

        const acctLimit = checkSlidingWindowLimit(
          `auth-acct:login:${email}`,
          rl.authAccountMax,
          rl.authWindowMs
        );
        if (!acctLimit.allowed) return rateLimitResponse(acctLimit.retryAfterSeconds);

        const result = await db.execute({
          sql: 'SELECT id, password_hash, is_verified FROM users WHERE email = ? LIMIT 1',
          args: [email],
        });

        const row = result.rows[0];
        if (!row) {
          recordAuthFailure(`login:${clientIp}:${email}`, rl.authAccountMax);
          return jsonResponse({ error: 'Invalid credentials.' }, 401);
        }

        const isValid = await verifyPassword(
          password,
          String(row.password_hash)
        );
        if (!isValid) {
          recordAuthFailure(`login:${clientIp}:${email}`, rl.authAccountMax);
          return jsonResponse({ error: 'Invalid credentials.' }, 401);
        }

        resetAuthBackoff(`login:${clientIp}:${email}`);

        if (Number(row.is_verified ?? 1) === 0) {
          return jsonResponse(
            {
              error:
                'Your account is pending verification by Mgmt or your Department HOD. Please wait for approval.',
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
          WHERE r.name IN ('HOD', 'Coordinator / Faculty', 'Student') AND u.is_protected = 0
          ORDER BY u.is_verified ASC, r.rank DESC, u.created_at ASC
        `)
        : await db.execute({
            sql: `
              SELECT u.id, u.full_name, u.username, u.email, u.department, u.designation, u.is_verified, u.is_protected, u.created_at,
                     r.id AS role_id, r.name AS role_name, r.rank AS role_rank
              FROM users u
              JOIN roles r ON r.id = u.role_id
              WHERE LOWER(u.department) = LOWER(?)
                AND r.name IN ('Coordinator / Faculty', 'Student')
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
        actor.role === 'HOD' && hasPermission(actor, 'events:approve');

      if (!canSuperOrAdminVerify && !canHodVerify) {
        return jsonResponse(
          { error: 'Forbidden: only Mgmt or Department HOD can verify user accounts.' },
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

      const parsed = await parseValidatedJson<{
        roleName?: string;
        department?: string;
      }>(req, {
        roleName: { type: 'string', maxLength: 60 },
        department: { type: 'string', maxLength: 80 },
      });
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400);
      const body = parsed.data;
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
            rName === 'Mgmt'
              ? hasPermission(actor, 'users:promote:super_admin')
              : rName === 'HOD'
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
      const parsed = await parseValidatedJson<{ department: string }>(req, {
        department: { type: 'string', required: true, minLength: 2, maxLength: 80 },
      });
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400);
      const department = parsed.data.department;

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

      const parsed = await parseValidatedJson<{ roleName: string }>(req, {
        roleName: { type: 'string', required: true, minLength: 2, maxLength: 60 },
      });
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400);
      const roleName = parsed.data.roleName;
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
        actor.role === 'HOD' && hasPermission(actor, 'events:approve');

      if (targetRoleName === 'Mgmt' && !canPromoteSuperAdmin) {
        return jsonResponse(
          { error: 'Forbidden: Only the Developer can promote or demote Mgmt accounts.' },
          403
        );
      }
      if (targetRoleName === 'HOD' && !canPromoteAdmin && !canPromoteSuperAdmin) {
        return jsonResponse(
          { error: 'Forbidden: Only Mgmt can appoint HODs.' },
          403
        );
      }
      if (
        (targetRoleName === 'Coordinator / Faculty' || targetRoleName === 'Student') &&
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
      if (target.roleName === 'Mgmt' && !canDeleteSuperAdmin) {
        return jsonResponse(
          { error: 'Forbidden: Only the Developer can delete Mgmt accounts.' },
          403
        );
      }
      if (
        (target.roleName === 'HOD' ||
          target.roleName === 'Coordinator / Faculty' ||
          target.roleName === 'Student') &&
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

      const parsed = await parseValidatedJson<{ permissionIds: string[] }>(req, {
        permissionIds: { type: 'array', required: true, maxItems: 100, itemType: 'string' },
      });
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, 400);
      const requestedIds = parsed.data.permissionIds;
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

    const apiLimit = checkSlidingWindowLimit(`api:${actor.id}`, rl.apiMax, rl.apiWindowMs);
    if (!apiLimit.allowed) {
      return rateLimitResponse(apiLimit.retryAfterSeconds);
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
    } catch (err) {
      console.error('Unhandled request error:', err);
      return jsonResponse(
        { error: 'An internal server error occurred. Please try again later.' },
        500
      );
    }
  },
});

console.log(`Cadence Bun API listening on http://localhost:${server.port}`);
