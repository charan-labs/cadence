import { db, initDb } from './db';
import { hashPassword, signToken, verifyPassword, verifyToken } from './auth';

const PORT = Number(Bun.env.PORT ?? 3001);

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...CORS_HEADERS,
    },
  });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

await initDb();

const server = Bun.serve({
  port: PORT,
  async fetch(req) {
    const url = new URL(req.url);

    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    // Health check
    if (url.pathname === '/api/health' && req.method === 'GET') {
      try {
        await db.execute('SELECT 1');
        return jsonResponse({ ok: true, database: 'turso-connected' });
      } catch (err) {
        console.error('Health check failed:', err);
        return jsonResponse({ ok: false, error: 'Database unavailable' }, 500);
      }
    }

    // Register
    if (url.pathname === '/api/auth/register' && req.method === 'POST') {
      try {
        const body = (await req.json()) as {
          fullName?: string;
          email?: string;
          password?: string;
        };

        const fullName = body.fullName?.trim() ?? '';
        const email = body.email?.trim().toLowerCase() ?? '';
        const password = body.password ?? '';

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
        if (password.length < 8) {
          return jsonResponse(
            { error: 'Password must be at least 8 characters long.' },
            400
          );
        }

        const existing = await db.execute({
          sql: 'SELECT id FROM users WHERE email = ?',
          args: [email],
        });

        if (existing.rows.length > 0) {
          return jsonResponse(
            { error: 'An account with this email already exists.' },
            409
          );
        }

        const id = crypto.randomUUID();
        const passwordHash = await hashPassword(password);
        const createdAt = new Date().toISOString();

        await db.execute({
          sql: 'INSERT INTO users (id, full_name, email, password_hash, created_at) VALUES (?, ?, ?, ?, ?)',
          args: [id, fullName, email, passwordHash, createdAt],
        });

        const token = await signToken({
          sub: id,
          email,
          name: fullName,
        });

        return jsonResponse(
          {
            user: { id, fullName, email, createdAt },
            token,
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
          email?: string;
          password?: string;
        };

        const email = body.email?.trim().toLowerCase() ?? '';
        const password = body.password ?? '';

        if (!isValidEmail(email) || !password) {
          return jsonResponse(
            { error: 'Email and password are required.' },
            400
          );
        }

        const result = await db.execute({
          sql: 'SELECT id, full_name, email, password_hash, created_at FROM users WHERE email = ?',
          args: [email],
        });

        const row = result.rows[0];
        if (!row) {
          return jsonResponse({ error: 'Invalid email or password.' }, 401);
        }

        const isValid = await verifyPassword(
          password,
          String(row.password_hash)
        );
        if (!isValid) {
          return jsonResponse({ error: 'Invalid email or password.' }, 401);
        }

        const user = {
          id: String(row.id),
          fullName: String(row.full_name),
          email: String(row.email),
          createdAt: String(row.created_at),
        };

        const token = await signToken({
          sub: user.id,
          email: user.email,
          name: user.fullName,
        });

        return jsonResponse({ user, token });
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
      const authHeader = req.headers.get('Authorization') ?? '';
      const token = authHeader.startsWith('Bearer ')
        ? authHeader.slice(7)
        : '';

      if (!token) {
        return jsonResponse({ error: 'Missing authorization token.' }, 401);
      }

      const payload = await verifyToken(token);
      if (!payload) {
        return jsonResponse({ error: 'Invalid or expired token.' }, 401);
      }

      const result = await db.execute({
        sql: 'SELECT id, full_name, email, created_at FROM users WHERE id = ?',
        args: [payload.sub],
      });

      const row = result.rows[0];
      if (!row) {
        return jsonResponse({ error: 'User not found.' }, 404);
      }

      return jsonResponse({
        user: {
          id: String(row.id),
          fullName: String(row.full_name),
          email: String(row.email),
          createdAt: String(row.created_at),
        },
      });
    }

    return jsonResponse({ error: 'Not found' }, 404);
  },
});

console.log(`Cadence Bun API listening on http://localhost:${server.port}`);
