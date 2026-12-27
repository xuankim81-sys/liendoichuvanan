import { INITIAL_STATE } from '../data/seedData';
import { AppState, ConnectionSettings } from '../types';

const STORAGE_KEY = 'cva_so_cong_tac_doi_state_v1';

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(INITIAL_STATE);
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = structuredClone(INITIAL_STATE);
    const mergedSchoolInfo = { ...base.schoolInfo, ...(parsed.schoolInfo || {}) };
    if (mergedSchoolInfo.unionName === 'LIÊN ĐỘI TRƯỜNG THCS CHU VĂN AN') {
      mergedSchoolInfo.unionName = base.schoolInfo.unionName;
    }
    if (mergedSchoolInfo.schoolName === 'Trường THCS Chu Văn An') {
      mergedSchoolInfo.schoolName = base.schoolInfo.schoolName;
    }
    const migratedCampuses = Array.isArray(parsed.campuses)
      ? parsed.campuses.map((c) => ({
          ...c,
          address: (c.address || '').replace(
            'Trường THCS Chu Văn An',
            'Liên đội trường TH & THCS Chu Văn An'
          ),
        }))
      : base.campuses;
    const migratedCongress = Array.isArray(parsed.congressRecords)
      ? parsed.congressRecords.map((r) => ({
          ...r,
          title: (r.title || '').replace(
            'Đại hội Liên đội Trường THCS Chu Văn An',
            'Đại hội Liên đội trường TH & THCS Chu Văn An'
          ),
        }))
      : base.congressRecords;
    return {
      ...base,
      ...parsed,
      schoolInfo: mergedSchoolInfo,
      campuses: migratedCampuses,
      congressRecords: migratedCongress,
      nhiDongClasses: Array.isArray(parsed.nhiDongClasses)
        ? parsed.nhiDongClasses
        : base.nhiDongClasses,
      nhiDongStudents: Array.isArray(parsed.nhiDongStudents)
        ? parsed.nhiDongStudents
        : base.nhiDongStudents,
      competitionConfig: { ...base.competitionConfig, ...(parsed.competitionConfig || {}) },
      connectionSettings: { ...base.connectionSettings, ...(parsed.connectionSettings || {}) },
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
