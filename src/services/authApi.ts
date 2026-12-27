export interface AuthStatus {
  configured: boolean;
  envManaged: boolean;
  isAdminSession: boolean;
}

export interface AuthActionResult {
  ok: boolean;
  token?: string;
  needsSetup?: boolean;
  error?: string;
}

function authHeaders(token?: string | null): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function getAuthStatus(token?: string | null): Promise<AuthStatus> {
  try {
    const res = await fetch('/api/auth/status', {
      method: 'GET',
      headers: authHeaders(token),
    });
    if (!res.ok) {
      return { configured: false, envManaged: false, isAdminSession: false };
    }
    return (await res.json()) as AuthStatus;
  } catch {
    return { configured: false, envManaged: false, isAdminSession: false };
  }
}

export async function setupInitialPassword(
  password: string,
  confirmPassword: string
): Promise<AuthActionResult> {
  try {
    const res = await fetch('/api/auth/setup', {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ password, confirmPassword }),
    });
    const data = await res.json();
    if (!res.ok) return { ok: false, error: data.error || 'Không thể thiết lập mật khẩu.' };
    return { ok: true, token: data.token };
  } catch {
    return { ok: false, error: 'Lỗi kết nối máy chủ khi thiết lập mật khẩu.' };
  }
}

export async function verifyAdminPassword(
  password: string,
  purpose: 'UNLOCK_ADMIN' | 'SWITCH_VIEWER' | 'VERIFY_ONLY',
  token?: string | null
): Promise<AuthActionResult> {
  try {
    const res = await fetch('/api/auth/verify', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ password, purpose }),
    });
    const data = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        needsSetup: Boolean(data.needsSetup),
        error: data.error || 'Xác thực mật khẩu không thành công.',
      };
    }
    return { ok: true, token: data.token };
  } catch {
    return { ok: false, error: 'Lỗi kết nối máy chủ khi xác thực mật khẩu.' };
  }
}

export async function changeAdminPassword(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
  token?: string | null
): Promise<AuthActionResult> {
  try {
    const res = await fetch('/api/auth/change-password', {
      method: 'POST',
      headers: authHeaders(token),
      body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      return {
        ok: false,
        needsSetup: Boolean(data.needsSetup),
        error: data.error || 'Không thể đổi mật khẩu.',
      };
    }
    return { ok: true, token: data.token };
  } catch {
    return { ok: false, error: 'Lỗi kết nối máy chủ khi đổi mật khẩu.' };
  }
}
