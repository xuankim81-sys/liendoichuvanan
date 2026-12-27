import { INITIAL_STATE } from '../data/seedData';
import { AppState, ConnectionSettings } from '../types';

const STORAGE_KEY = 'cva_so_cong_tac_doi_state_v1';

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(INITIAL_STATE);
    const parsed = JSON.parse(raw) as Partial<AppState>;
    // Merge safely so newly added collections always exist
    return {
      ...structuredClone(INITIAL_STATE),
      ...parsed,
      schoolInfo: { ...INITIAL_STATE.schoolInfo, ...(parsed.schoolInfo || {}) },
      competitionConfig: { ...INITIAL_STATE.competitionConfig, ...(parsed.competitionConfig || {}) },
      connectionSettings: { ...INITIAL_STATE.connectionSettings, ...(parsed.connectionSettings || {}) },
    };
  } catch {
    return structuredClone(INITIAL_STATE);
  }
}

export function saveAppState(state: AppState): { ok: boolean; error?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Không thể lưu dữ liệu cục bộ (dung lượng trình duyệt có thể đã đầy).',
    };
  }
}

export function resetToDefaultPreview(): AppState {
  const fresh = structuredClone(INITIAL_STATE);
  saveAppState(fresh);
  return fresh;
}

export interface GasResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
}

/**
 * Giao tiếp thật với Google Apps Script Web App khi ở chế độ PRODUCTION.
 * Không giả lập thành công khi chưa cấu hình URL hoặc mất kết nối.
 */
export async function callGasApi<T = unknown>(
  settings: ConnectionSettings,
  action: string,
  payload: Record<string, unknown> = {},
  actorEmail = ''
): Promise<GasResponse<T>> {
  const url = settings.gasWebAppUrl?.trim();
  if (!url) {
    return {
      ok: false,
      error: 'Chưa cấu hình URL Web App của Google Apps Script. Vào mục Cài đặt để dán đường dẫn triển khai.',
    };
  }
  if (!/^https:\/\/script\.google\.com\/macros\/s\//.test(url)) {
    return {
      ok: false,
      error: 'URL Web App không đúng định dạng Google Apps Script (phải bắt đầu bằng https://script.google.com/macros/s/).',
    };
  }

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, payload, actorEmail }),
    });
    if (!res.ok) {
      return { ok: false, error: `Máy chủ Apps Script phản hồi mã lỗi HTTP ${res.status}.` };
    }
    const json = (await res.json()) as GasResponse<T>;
    return json;
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Không kết nối được tới Google Apps Script: ${err.message}`
          : 'Lỗi mạng khi gọi Google Apps Script.',
    };
  }
}
