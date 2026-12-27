import 'dotenv/config';
import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const AUTH_DATA_DIR = path.resolve(__dirname, '.data');
const AUTH_FILE_PATH = path.resolve(AUTH_DATA_DIR, 'admin-auth.json');
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 30 * 1000; // 30 seconds

interface StoredAuthRecord {
  salt: string;
  hash: string;
  updatedAt: string;
}

interface SessionEntry {
  expiresAt: number;
}

interface RateLimitEntry {
  failures: number;
  lockedUntil: number;
}

const activeSessions = new Map<string, SessionEntry>();
const rateLimits = new Map<string, RateLimitEntry>();

function isEnvPasswordConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length > 0);
}

function readStoredAuth(): StoredAuthRecord | null {
  try {
    if (!fs.existsSync(AUTH_FILE_PATH)) return null;
    const raw = fs.readFileSync(AUTH_FILE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredAuthRecord>;
    if (typeof parsed.salt === 'string' && typeof parsed.hash === 'string' && parsed.salt && parsed.hash) {
      return { salt: parsed.salt, hash: parsed.hash, updatedAt: String(parsed.updatedAt || '') };
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredAuth(record: StoredAuthRecord): void {
  fs.mkdirSync(AUTH_DATA_DIR, { recursive: true, mode: 0o700 });
  const tmpPath = path.resolve(AUTH_DATA_DIR, `admin-auth.${crypto.randomBytes(6).toString('hex')}.tmp`);
  if (!tmpPath.startsWith(AUTH_DATA_DIR + path.sep)) {
    throw new Error('Đường dẫn lưu trữ không hợp lệ.');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(record, null, 2), { encoding: 'utf8', mode: 0o600 });
  fs.renameSync(tmpPath, AUTH_FILE_PATH);
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { salt: actualSalt, hash: derived };
}

function safeEqualHex(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, 'hex');
    const bufB = Buffer.from(b, 'hex');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

function safeEqualText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyPasswordCandidate(candidate: string): boolean {
  if (isEnvPasswordConfigured()) {
    return safeEqualText(candidate, process.env.ADMIN_PASSWORD as string);
  }
  const stored = readStoredAuth();
  if (!stored) return false;
  const computed = hashPassword(candidate, stored.salt);
  return safeEqualHex(computed.hash, stored.hash);
}

function createSessionToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  activeSessions.set(token, { expiresAt: Date.now() + SESSION_TTL_MS });
  return token;
}

function extractBearerToken(authHeader: unknown): string | null {
  if (typeof authHeader !== 'string') return null;
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

function isValidSessionToken(token: string | null): boolean {
  if (!token) return false;
  const entry = activeSessions.get(token);
  if (!entry) return false;
  if (entry.expiresAt <= Date.now()) {
    activeSessions.delete(token);
    return false;
  }
  return true;
}

function getRateLimitKey(req: express.Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim();
  }
  return req.socket.remoteAddress || 'local';
}

function checkRateLimit(key: string): { allowed: boolean; waitSeconds?: number } {
  const entry = rateLimits.get(key);
  if (!entry) return { allowed: true };
  if (entry.lockedUntil > Date.now()) {
    const waitSeconds = Math.ceil((entry.lockedUntil - Date.now()) / 1000);
    return { allowed: false, waitSeconds };
  }
  return { allowed: true };
}

function recordFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = rateLimits.get(key) || { failures: 0, lockedUntil: 0 };
  if (entry.lockedUntil && entry.lockedUntil <= now) {
    entry.failures = 0;
    entry.lockedUntil = 0;
  }
  entry.failures += 1;
  if (entry.failures >= MAX_FAILED_ATTEMPTS) {
    entry.lockedUntil = now + LOCKOUT_MS;
    entry.failures = 0;
  }
  rateLimits.set(key, entry);
}

function clearRateLimit(key: string): void {
  rateLimits.delete(key);
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const SYSTEM_INSTRUCTION = `Bạn là Trợ lý AI hỗ trợ Giáo viên Tổng phụ trách Đội TNTP Hồ Chí Minh tại Liên đội Trường THCS Chu Văn An (có 3 địa điểm: Điểm chính, Điểm trường 1, Điểm trường 2), năm học 2026–2027.

NGUYÊN TẮC BẮT BUỘC:
1. Chỉ sử dụng số liệu thực tế được cung cấp trong ngữ cảnh của người dùng. TUYỆT ĐỐI KHÔNG tự bịa số liệu, tên học sinh, ngày quyết định hoặc thành tích chưa có.
2. KHÔNG tự sáng tác hoặc trích dẫn văn bản pháp lý chưa được kiểm chứng. Nếu nhắc tới căn cứ pháp lý, chỉ nêu đúng các văn bản do người dùng cung cấp hoặc ghi rõ "(cần đối chiếu văn bản gốc)".
3. KHÔNG tự kết luận danh hiệu thi đua, xếp loại khen thưởng chính thức hay phê duyệt hồ sơ thay giáo viên.
4. Mọi nội dung trả về là "Đề xuất tham khảo" để Tổng phụ trách kiểm tra, chỉnh sửa và xác nhận trước khi lưu.
5. Trình bày bằng tiếng Việt hành chính giáo dục rõ ràng, súc tích, dễ dùng, tôn trọng nguyên tắc giảm tải sổ sách và không nhập liệu trùng lặp (một nguồn dữ liệu dùng chung).`;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'so-cong-tac-doi-cva' });
  });

  // ===== Server-side Admin/View-Only Password Endpoints =====
  app.get('/api/auth/status', (req, res) => {
    const envManaged = isEnvPasswordConfigured();
    const stored = readStoredAuth();
    const token = extractBearerToken(req.headers.authorization);
    res.json({
      configured: envManaged || Boolean(stored),
      envManaged,
      isAdminSession: isValidSessionToken(token),
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    if (isEnvPasswordConfigured()) {
      return res.status(409).json({
        error: 'Mật khẩu đã được quản lý bằng biến môi trường ADMIN_PASSWORD trên máy chủ.',
      });
    }
    if (readStoredAuth()) {
      return res.status(409).json({
        error: 'Mật khẩu quản trị đã được thiết lập trước đó. Vui lòng dùng chức năng Đổi mật khẩu.',
      });
    }
    const { password, confirmPassword } = req.body ?? {};
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      return res.status(400).json({ error: 'Mật khẩu cần có từ 6 đến 128 ký tự.' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: 'Xác nhận mật khẩu chưa khớp.' });
    }
    try {
      const { salt, hash } = hashPassword(password);
      writeStoredAuth({ salt, hash, updatedAt: new Date().toISOString() });
      const token = createSessionToken();
      return res.json({ ok: true, token });
    } catch (err) {
      console.error('Auth setup error:', err instanceof Error ? err.message : err);
      return res.status(500).json({ error: 'Không thể lưu mật khẩu trên máy chủ.' });
    }
  });

  app.post('/api/auth/verify', (req, res) => {
    const key = getRateLimitKey(req);
    const limit = checkRateLimit(key);
    if (!limit.allowed) {
      return res.status(429).json({
        error: `Bạn nhập sai quá nhiều lần. Vui lòng thử lại sau ${limit.waitSeconds} giây.`,
      });
    }

    const envManaged = isEnvPasswordConfigured();
    const configured = envManaged || Boolean(readStoredAuth());
    if (!configured) {
      return res.status(412).json({
        needsSetup: true,
        error: 'Chưa thiết lập mật khẩu quản trị. Vui lòng tạo mật khẩu lần đầu.',
      });
    }

    const { password, purpose } = req.body ?? {};
    if (typeof password !== 'string' || password.length === 0) {
      return res.status(400).json({ error: 'Vui lòng nhập mật khẩu.' });
    }

    if (!verifyPasswordCandidate(password)) {
      recordFailedAttempt(key);
      return res.status(401).json({ error: 'Mật khẩu không đúng. Vui lòng kiểm tra lại.' });
    }

    clearRateLimit(key);
    if (purpose === 'SWITCH_VIEWER') {
      const oldToken = extractBearerToken(req.headers.authorization);
      if (oldToken) activeSessions.delete(oldToken);
      return res.json({ ok: true });
    }

    const token = createSessionToken();
    return res.json({ ok: true, token });
  });

  app.post('/api/auth/change-password', (req, res) => {
    const key = getRateLimitKey(req);
    const limit = checkRateLimit(key);
    if (!limit.allowed) {
      return res.status(429).json({
        error: `Bạn nhập sai quá nhiều lần. Vui lòng thử lại sau ${limit.waitSeconds} giây.`,
      });
    }

    if (isEnvPasswordConfigured()) {
      return res.status(403).json({
        error: 'Mật khẩu hiện do biến môi trường ADMIN_PASSWORD quản lý. Vui lòng cập nhật tại mục Settings > Secrets.',
      });
    }

    if (!readStoredAuth()) {
      return res.status(412).json({
        needsSetup: true,
        error: 'Chưa có mật khẩu để đổi. Vui lòng thiết lập mật khẩu lần đầu.',
      });
    }

    const { currentPassword, newPassword, confirmPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || currentPassword.length === 0) {
      return res.status(400).json({ error: 'Vui lòng nhập mật khẩu hiện tại.' });
    }
    if (!verifyPasswordCandidate(currentPassword)) {
      recordFailedAttempt(key);
      return res.status(401).json({ error: 'Mật khẩu hiện tại không đúng.' });
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6 || newPassword.length > 128) {
      return res.status(400).json({ error: 'Mật khẩu mới cần có từ 6 đến 128 ký tự.' });
    }
    if (newPassword === currentPassword) {
      return res.status(400).json({ error: 'Mật khẩu mới phải khác mật khẩu hiện tại.' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: 'Xác nhận mật khẩu mới chưa khớp.' });
    }

    try {
      clearRateLimit(key);
      const { salt, hash } = hashPassword(newPassword);
      writeStoredAuth({ salt, hash, updatedAt: new Date().toISOString() });

      const callerToken = extractBearerToken(req.headers.authorization);
      const hadActiveAdmin = isValidSessionToken(callerToken);
      activeSessions.clear();

      const nextToken = hadActiveAdmin ? createSessionToken() : undefined;
      return res.json({ ok: true, token: nextToken });
    } catch (err) {
      console.error('Change password error:', err instanceof Error ? err.message : err);
      return res.status(500).json({ error: 'Không thể cập nhật mật khẩu trên máy chủ.' });
    }
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req.headers.authorization);
    if (token) activeSessions.delete(token);
    res.json({ ok: true });
  });

  app.post('/api/ai/assist', async (req, res) => {
    try {
      const { taskType, prompt, contextSummary } = req.body ?? {};
      if (!prompt || typeof prompt !== 'string' || prompt.trim().length === 0) {
        return res.status(400).json({ error: 'Vui lòng nhập yêu cầu cần hỗ trợ.' });
      }
      if (!process.env.GEMINI_API_KEY) {
        return res.status(503).json({
          error: 'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra mục Settings > Secrets.',
        });
      }

      const fullInput = [
        taskType ? `Loại công việc: ${String(taskType).slice(0, 120)}` : '',
        contextSummary ? `Dữ liệu thực tế từ phần mềm:\n${String(contextSummary).slice(0, 6000)}` : '',
        `Yêu cầu của Giáo viên Tổng phụ trách:\n${prompt.trim().slice(0, 3000)}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: fullInput,
        system_instruction: SYSTEM_INSTRUCTION,
        generation_config: {
          thinking_level: 'low',
        },
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        return res.status(502).json({ error: 'Không nhận được nội dung phản hồi từ mô hình AI.' });
      }

      return res.json({
        suggestion: text,
        disclaimer: 'Nội dung do AI đề xuất tham khảo — Giáo viên Tổng phụ trách cần kiểm tra và xác nhận trước khi sử dụng hoặc lưu chính thức.',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Lỗi không xác định khi gọi dịch vụ AI.';
      console.error('AI assist error:', message);
      return res.status(500).json({
        error: `Không thể xử lý yêu cầu AI lúc này: ${message}`,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
