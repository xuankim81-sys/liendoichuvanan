import type { VercelRequest, VercelResponse } from '@vercel/node';
import crypto from 'crypto';

const AUTH_COOKIE_NAME = 'doi_admin_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || '';
}

function getAuthSecret(): string {
  if (process.env.AUTH_SECRET) return process.env.AUTH_SECRET;
  const pw = getAdminPassword();
  return pw ? crypto.createHash('sha256').update(pw).digest('hex') : '';
}

function signToken(secret: string): string {
  const exp = Date.now() + SESSION_TTL_MS;
  const nonce = crypto.randomBytes(16).toString('hex');
  const payload = `${exp}.${nonce}`;
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function verifyToken(token: string | undefined, secret: string): boolean {
  if (!token || !secret) return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const payload = `${expStr}.${nonce}`;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const a = Buffer.from(sig, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function parseCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  const m = header.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return m ? decodeURIComponent(m[1]) : undefined;
}

function safeEqualText(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hb = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(ha, hb);
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  const url = (req.url || '').split('?')[0];
  const secret = getAuthSecret();
  const adminPassword = getAdminPassword();
  const isProd = process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);

  if (url === '/api/health') {
    return res.status(200).json({ ok: true, service: 'so-cong-tac-doi-cva' });
  }

  if (url === '/api/auth/status' && req.method === 'GET') {
    const token = parseCookie(req.headers.cookie, AUTH_COOKIE_NAME);
    const isAdminSession = verifyToken(token, secret);
    return res.status(200).json({
      configured: Boolean(adminPassword),
      envManaged: Boolean(adminPassword),
      isAdminSession,
    });
  }

  if (url === '/api/auth/setup' && req.method === 'POST') {
    if (adminPassword) {
      return res.status(409).json({
        error: 'Mật khẩu đã được quản lý bằng biến môi trường ADMIN_PASSWORD trên máy chủ.',
      });
    }
    return res.status(501).json({
      error: 'Vui lòng cấu hình ADMIN_PASSWORD và AUTH_SECRET trên Vercel.',
    });
  }

  if (url === '/api/auth/verify' && req.method === 'POST') {
    if (!adminPassword || !secret) {
      return res.status(500).json({ error: 'Thiếu ADMIN_PASSWORD hoặc AUTH_SECRET trên Vercel.' });
    }
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const { password, purpose } = body;

    if (typeof password !== 'string' || !safeEqualText(password, adminPassword)) {
      return res.status(401).json({ error: 'Mật khẩu không đúng.' });
    }

    const secureFlag = isProd ? '; Secure' : '';
    if (purpose === 'SWITCH_VIEWER') {
      res.setHeader(
        'Set-Cookie',
        `${AUTH_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secureFlag}`
      );
      return res.status(200).json({ ok: true });
    }

    const token = signToken(secret);
    const maxAge = Math.floor(SESSION_TTL_MS / 1000);
    res.setHeader(
      'Set-Cookie',
      `${AUTH_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}${secureFlag}`
    );
    return res.status(200).json({ ok: true, token });
  }

  if (url === '/api/auth/logout' && req.method === 'POST') {
    const secureFlag = isProd ? '; Secure' : '';
    res.setHeader(
      'Set-Cookie',
      `${AUTH_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0${secureFlag}`
    );
    return res.status(200).json({ ok: true });
  }

  return res.status(404).json({ error: 'Not found' });
}
