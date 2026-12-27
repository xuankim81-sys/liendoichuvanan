import React, { useState, useRef } from 'react';
import {
  Sparkles,
  Send,
  Copy,
  Check,
  Database,
  Download,
  Upload,
  RotateCcw,
  ShieldCheck,
  Info,
  Loader2,
  AlertTriangle,
  Wifi,
} from 'lucide-react';
import { AppState, ConnectionSettings, UserRole } from '../types';
import { GOOGLE_SHEETS_SCHEMA } from '../data/sheetSchema';
import { ConfirmModal } from '../components/ConfirmModal';
import { callGasApi } from '../services/storage';
import { downloadJsonFile, formatDateTimeNow, generateId } from '../utils/exporters';
import { getPermissions, ROLE_LABELS } from '../utils/permissions';

interface BaseProps {
  state: AppState;
  currentYear: string;
  currentRole: UserRole;
  onUpdateState: (updater: (prev: AppState) => AppState, logModule: string, logAction: string, logDetail: string) => void;
  onReplaceState: (next: AppState) => void;
  onResetPreview: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

/* ==================== 1. TRỢ LÝ AI (GEMINI SERVER-SIDE) ==================== */
const AI_TASKS = [
  'Gợi ý kế hoạch tháng theo chủ điểm',
  'Gợi ý hoạt động trải nghiệm phù hợp 3 điểm trường',
  'Tóm tắt báo cáo từ số liệu thực tế',
  'Phân tích kết quả thi đua tuần',
  'Gợi ý nội dung sinh hoạt dưới cờ / chi đội',
  'Hỗ trợ soạn thảo văn bản hành chính Đội',
];

export const AIAssistantView: React.FC<BaseProps> = ({ state, currentYear, onNotify }) => {
  const [taskType, setTaskType] = useState(AI_TASKS[0]);
  const [prompt, setPrompt] = useState('');
  const [includeContext, setIncludeContext] = useState(true);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ suggestion: string; disclaimer: string } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const buildRealContext = () => {
    const teams = state.teams.filter((t) => t.academicYear === currentYear);
    const acts = state.activities.filter((a) => a.academicYear === currentYear);
    const lines = [
      `Năm học: ${currentYear}`,
      `Chế độ dữ liệu: ${state.connectionSettings.mode === 'PREVIEW' ? 'Dữ liệu mẫu Preview' : 'Dữ liệu Google Sheets'}`,
      `Số Chi đội: ${teams.length} (Điểm chính: ${teams.filter((t) => t.campusId === 'MAIN').length}, Điểm trường 1: ${teams.filter((t) => t.campusId === 'CAMPUS_1').length}, Điểm trường 2: ${teams.filter((t) => t.campusId === 'CAMPUS_2').length})`,
      `Số hoạt động ghi nhận: ${acts.length} (Đã thực hiện: ${acts.filter((a) => a.status === 'Đã thực hiện').length}, Đang triển khai: ${acts.filter((a) => a.status === 'Đang triển khai').length})`,
      `Các hoạt động gần nhất: ${acts.slice(0, 5).map((a) => `${a.code} ${a.name} (${a.status})`).join('; ')}`,
    ];
    return lines.join('\n');
  };

  const handleSubmit = async () => {
    if (!prompt.trim()) return onNotify('error', 'Vui lòng nhập yêu cầu cần hỗ trợ.');
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          taskType,
          prompt: prompt.trim(),
          contextSummary: includeContext ? buildRealContext() : '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data?.error || 'Không thể kết nối dịch vụ AI.');
        return;
      }
      setResult({ suggestion: data.suggestion, disclaimer: data.disclaimer });
    } catch {
      setErrorMsg('Lỗi mạng khi gửi yêu cầu đến máy chủ AI.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard.writeText(result.suggestion);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    onNotify('success', 'Đã sao chép nội dung đề xuất.');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Trợ lý AI chỉ đề xuất tham khảo dựa trên dữ liệu bạn cung cấp. Không tự tạo số liệu, không tự tạo văn bản pháp lý và không tự kết luận danh hiệu thi đua. Giáo viên Tổng phụ trách cần kiểm tra và xác nhận trước khi lưu chính thức.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#243247] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#16A34A]" /> Soạn yêu cầu hỗ trợ
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Nhóm công việc</label>
            <select value={taskType} onChange={(e) => setTaskType(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              {AI_TASKS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Mô tả chi tiết yêu cầu *</label>
            <textarea
              rows={6}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Ví dụ: Gợi ý khung kế hoạch sinh hoạt tháng 1/2027 gọn nhẹ, phù hợp tổ chức song song ở Điểm chính và 2 điểm trường..."
              className="w-full p-3 rounded-lg border border-slate-200 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input type="checkbox" checked={includeContext} onChange={(e) => setIncludeContext(e.target.checked)} className="accent-[#16A34A]" />
            Đính kèm tóm tắt số liệu hiện tại của năm học {currentYear}
          </label>

          <button
            type="button"
            disabled={loading}
            onClick={handleSubmit}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#16A34A] hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            {loading ? 'Đang tạo đề xuất...' : 'Gửi yêu cầu'}
          </button>
        </div>

        <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <h3 className="text-sm font-semibold text-[#243247]">Nội dung AI đề xuất tham khảo</h3>
            {result && (
              <button type="button" onClick={handleCopy} className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline cursor-pointer">
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Đã chép' : 'Sao chép'}
              </button>
            )}
          </div>
          <div className="flex-1 pt-4">
            {errorMsg && (
              <div className="flex items-start gap-2 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
            {!result && !errorMsg && !loading && (
              <p className="text-sm text-slate-400 py-14 text-center">
                Nhập yêu cầu bên trái để nhận gợi ý tham khảo cho công tác Đội.
              </p>
            )}
            {loading && (
              <div className="py-14 flex flex-col items-center justify-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-6 h-6 animate-spin text-[#16A34A]" />
                <span>Đang xử lý yêu cầu...</span>
              </div>
            )}
            {result && (
              <div className="space-y-4">
                <div className="whitespace-pre-wrap text-sm text-[#243247] leading-relaxed">
                  {result.suggestion}
                </div>
                <div className="p-3 rounded-lg bg-amber-50/80 border border-amber-200/70 text-xs text-amber-900">
                  {result.disclaimer}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ==================== 2. CĂN CỨ PHÁP LÝ ==================== */
export const LegalBasisView: React.FC<BaseProps> = ({ state }) => {
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5" />
        <p>Danh mục văn bản dưới đây đã được đối chiếu thông tin ban hành trực tuyến. Trước khi áp dụng quy định chi tiết tại đơn vị, nhà trường cần đối chiếu bản gốc có dấu đỏ do Hội đồng Đội cấp trên chuyển về.</p>
      </div>
      <div className="space-y-3">
        {state.legalReferences.map((lg) => (
          <article key={lg.id} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="font-mono text-xs font-semibold text-[#16A34A]">{lg.symbol}</div>
                <h3 className="text-base font-semibold text-[#243247] mt-0.5">{lg.title}</h3>
              </div>
              <span className="text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap">
                {lg.issuedDate} · {lg.effectiveStatus}
              </span>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{lg.summary}</p>
            <ul className="list-disc pl-5 text-xs text-slate-600 space-y-1">
              {lg.keyRules.map((k) => <li key={k}>{k}</li>)}
            </ul>
            <div className="text-[11px] text-slate-400 pt-1">
              Cơ quan ban hành: {lg.issuer} · Áp dụng: {lg.applicableYear} · {lg.sourceNote}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

/* ==================== 3. QUẢN LÝ NGƯỜI DÙNG & PHÂN QUYỀN ==================== */
export const UsersView: React.FC<BaseProps> = ({ state, currentRole, onNotify }) => {
  const perms = getPermissions(currentRole);
  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-5 overflow-x-auto">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#243247]">Danh sách tài khoản & Phân quyền</h2>
            <p className="text-xs text-slate-500 mt-0.5">Backend Google Apps Script (Auth.gs) kiểm tra quyền độc lập cho mọi API ghi/sửa/xóa.</p>
          </div>
          {!perms.canManageUsers && (
            <span className="text-xs text-amber-700">Chỉ Quản trị viên có quyền quản lý người dùng</span>
          )}
        </div>
        <table className="w-full text-sm text-left min-w-[720px]">
          <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-3.5 py-3">Họ tên</th>
              <th className="px-3.5 py-3">Email</th>
              <th className="px-3.5 py-3">Vai trò</th>
              <th className="px-3.5 py-3">Phạm vi</th>
              <th className="px-3.5 py-3">Trạng thái</th>
              <th className="px-3.5 py-3">Hoạt động gần nhất</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {state.users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50/70">
                <td className="px-3.5 py-2.5 font-medium text-[#243247]">{u.fullName}</td>
                <td className="px-3.5 py-2.5 font-mono text-xs text-slate-600">{u.email}</td>
                <td className="px-3.5 py-2.5 text-xs font-semibold text-emerald-700">{ROLE_LABELS[u.role]}</td>
                <td className="px-3.5 py-2.5 text-xs text-slate-600">
                  {u.assignedCampusId === 'ALL' ? 'Toàn Liên đội' : state.campuses.find((c) => c.id === u.assignedCampusId)?.shortName}
                  {u.assignedTeamId ? ` · ${state.teams.find((t) => t.id === u.assignedTeamId)?.code || u.assignedTeamId}` : ''}
                </td>
                <td className="px-3.5 py-2.5 text-xs text-slate-700">{u.status}</td>
                <td className="px-3.5 py-2.5 text-xs text-slate-500 tabular-nums">{u.lastActive}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Role Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
          <h3 className="text-sm font-semibold text-[#243247]">Ma trận phân quyền 4 vai trò</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            { role: 'Quản trị viên', items: ['Toàn quyền hệ thống', 'Quản lý tài khoản & năm học', 'Thay ảnh bìa chính thức', 'Mở khóa sổ & cấu hình', 'Sao lưu & phục hồi'] },
            { role: 'Tổng phụ trách Đội', items: ['Quản lý Chi đội & đội viên', 'Chương trình & hoạt động', 'Chấm điểm & khóa sổ tuần', 'Xuất báo cáo & bàn giao', 'Sao lưu định kỳ'] },
            { role: 'GV phụ trách Chi đội', items: ['Xem Chi đội được giao', 'Theo dõi nhiệm vụ & lịch', 'Không sửa điểm thi đua', 'Không xem/sửa Chi đội khác'] },
            { role: 'Người xem', items: ['Chỉ xem dữ liệu được cấp quyền', 'Không thêm, sửa, xóa dữ liệu'] },
          ].map((box) => (
            <div key={box.role} className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 space-y-1.5">
              <div className="font-semibold text-[#243247]">{box.role}</div>
              <ul className="list-disc pl-4 text-slate-600 space-y-0.5">
                {box.items.map((it) => <li key={it}>{it}</li>)}
              </ul>
            </div>
          ))}
        </div>
        {perms.canManageUsers && (
          <div className="mt-4 text-xs text-slate-500">
            Khi triển khai Production, cập nhật trực tiếp email Google tại Sheet <span className="font-mono">01_USERS</span> để đồng bộ đăng nhập.{' '}
            <button type="button" onClick={() => onNotify('info', 'Mở mục Cài đặt để xem hướng dẫn cấu hình 01_USERS và Google Apps Script.')} className="text-[#2563EB] hover:underline cursor-pointer">
              Xem cấu trúc Sheet
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

/* ==================== 4. CÀI ĐẶT & CẤU TRÚC 30 SHEET ==================== */
export const SettingsView: React.FC<BaseProps> = ({ state, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [conn, setConn] = useState<ConnectionSettings>(state.connectionSettings);
  const [testing, setTesting] = useState(false);
  const [testMessage, setTestMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSaveConn = () => {
    onUpdateState(
      (prev) => ({ ...prev, connectionSettings: conn }),
      'Cài đặt',
      'UPDATE_CONNECTION',
      `Chế độ: ${conn.mode}`
    );
    onNotify('success', 'Đã lưu cấu hình kết nối.');
  };

  const handleTestGas = async () => {
    setTesting(true);
    setTestMessage(null);
    const res = await callGasApi(conn, 'ping', {});
    setTesting(false);
    if (res.ok) {
      setTestMessage({ ok: true, text: 'Kết nối thành công tới Google Apps Script Web App.' });
    } else {
      setTestMessage({ ok: false, text: res.error || 'Không thể kết nối.' });
    }
  };

  return (
    <div className="space-y-6">
      {/* Connection panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#243247] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#16A34A]" /> Kết nối Google Sheets & Google Apps Script
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              AI Studio Preview không chạy trực tiếp Google Apps Script. Hệ thống tách rõ chế độ Xem trước (dữ liệu mẫu) và chế độ Production (kết nối URL Web App thật).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Chế độ vận hành</label>
            <select
              disabled={!perms.canManageSettings}
              value={conn.mode}
              onChange={(e) => setConn({ ...conn, mode: e.target.value as ConnectionSettings['mode'] })}
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white disabled:bg-slate-50"
            >
              <option value="PREVIEW">Preview (Dữ liệu mẫu cục bộ)</option>
              <option value="PRODUCTION">Production (Google Apps Script Web App)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">ID Google Spreadsheet</label>
            <input
              disabled={!perms.canManageSettings}
              value={conn.spreadsheetId}
              onChange={(e) => setConn({ ...conn, spreadsheetId: e.target.value })}
              placeholder="Dán Spreadsheet ID khi triển khai"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono disabled:bg-slate-50"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">URL Google Apps Script Web App</label>
            <input
              disabled={!perms.canManageSettings}
              value={conn.gasWebAppUrl}
              onChange={(e) => setConn({ ...conn, gasWebAppUrl: e.target.value })}
              placeholder="https://script.google.com/macros/s/.../exec"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono disabled:bg-slate-50"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">ID Thư mục Google Drive (lưu ảnh bìa, văn bản, minh chứng)</label>
            <input
              disabled={!perms.canManageSettings}
              value={conn.driveFolderId}
              onChange={(e) => setConn({ ...conn, driveFolderId: e.target.value })}
              placeholder="Dán Google Drive Folder ID"
              className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-mono disabled:bg-slate-50"
            />
          </div>
        </div>

        {testMessage && (
          <div className={`p-3 rounded-lg border text-xs ${testMessage.ok ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'}`}>
            {testMessage.text}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-2">
          <button
            type="button"
            disabled={testing}
            onClick={handleTestGas}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium cursor-pointer"
          >
            <Wifi className="w-4 h-4 text-[#2563EB]" />
            {testing ? 'Đang kiểm tra...' : 'Kiểm tra kết nối Apps Script'}
          </button>
          {perms.canManageSettings && (
            <button
              type="button"
              onClick={handleSaveConn}
              className="px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-emerald-700 text-white text-sm font-medium cursor-pointer"
            >
              Lưu cấu hình
            </button>
          )}
        </div>
      </div>

      {/* 30-Sheet Schema Viewer */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div>
          <h3 className="text-base font-semibold text-[#243247]">Cấu trúc cơ sở dữ liệu Google Sheets (30 Sheet chuẩn hóa)</h3>
          <p className="text-xs text-slate-500 mt-1">
            Quan hệ: Năm học → Điểm trường → Chi đội → Đội viên · Kế hoạch → Hoạt động → Minh chứng → Báo cáo · Chi đội → Tuần thi đua → Tiêu chí → Điểm → Lịch sử.
          </p>
        </div>
        <div className="overflow-x-auto border border-slate-200 rounded-lg max-h-[440px] custom-scrollbar">
          <table className="w-full text-xs text-left min-w-[800px]">
            <thead className="bg-slate-50 text-slate-600 font-semibold sticky top-0 border-b border-slate-200">
              <tr>
                <th className="px-3 py-2.5">Tên Sheet</th>
                <th className="px-3 py-2.5">Mục đích</th>
                <th className="px-3 py-2.5">Khóa chính</th>
                <th className="px-3 py-2.5">Quan hệ</th>
                <th className="px-3 py-2.5">Các cột</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {GOOGLE_SHEETS_SCHEMA.map((s) => (
                <tr key={s.sheetName} className="hover:bg-slate-50/70">
                  <td className="px-3 py-2 font-mono font-semibold text-emerald-700 whitespace-nowrap">{s.sheetName}</td>
                  <td className="px-3 py-2 text-[#243247]">{s.purpose}</td>
                  <td className="px-3 py-2 font-mono text-slate-600 whitespace-nowrap">{s.primaryKey}</td>
                  <td className="px-3 py-2 text-slate-500">{s.relations}</td>
                  <td className="px-3 py-2 font-mono text-[11px] text-slate-500">{s.columns.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500">
          Bộ mã Google Apps Script hoàn chỉnh được lưu sẵn trong thư mục <span className="font-mono">/gas/</span> và hướng dẫn triển khai chi tiết tại <span className="font-mono">/docs/HUONG_DAN_TRIEN_KHAI.md</span>.
        </p>
      </div>
    </div>
  );
};

/* ==================== 5. SAO LƯU VÀ PHỤC HỒI ==================== */
export const BackupView: React.FC<BaseProps> = ({ state, currentRole, onUpdateState, onReplaceState, onResetPreview, onNotify }) => {
  const perms = getPermissions(currentRole);
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const countRecords =
    state.teams.length +
    state.students.length +
    state.activities.length +
    state.competitionScores.length +
    state.documents.length;

  const handleExportBackup = () => {
    const fileName = `cva_lien_doi_backup_${new Date().toISOString().slice(0, 10)}.json`;
    downloadJsonFile(state, fileName);
    onUpdateState(
      (prev) => ({
        ...prev,
        backupLogs: [
          {
            id: generateId('BK'),
            timestamp: formatDateTimeNow(),
            fileName,
            createdBy: ROLE_LABELS[currentRole],
            recordCount: countRecords,
            note: 'Sao lưu toàn bộ dữ liệu JSON từ ứng dụng',
          },
          ...prev.backupLogs,
        ],
      }),
      'Sao lưu',
      'EXPORT_BACKUP',
      fileName
    );
    onNotify('success', `Đã tải xuống bản sao lưu ${fileName}.`);
  };

  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppState;
      if (!parsed.schoolInfo || !Array.isArray(parsed.teams)) {
        return onNotify('error', 'Tệp sao lưu không hợp lệ.');
      }
      onReplaceState(parsed);
      onNotify('success', `Đã phục hồi dữ liệu từ ${file.name}.`);
    } catch {
      onNotify('error', 'Lỗi đọc tệp sao lưu JSON.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#243247]">Sao lưu & Phục hồi dữ liệu</h2>
        <p className="text-xs text-slate-600 leading-relaxed">
          Hiện có <strong className="tabular-nums">{countRecords}</strong> bản ghi cốt lõi (Chi đội, Đội viên, Hoạt động, Thi đua, Văn bản). Nên sao lưu định kỳ cuối mỗi tuần hoặc trước khi chuyển năm học.
        </p>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={handleExportBackup} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#16A34A] hover:bg-emerald-700 text-white text-sm font-medium cursor-pointer">
            <Download className="w-4 h-4" /> Tải bản sao lưu JSON
          </button>
          {perms.canManageBackup && (
            <>
              <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleRestoreBackup} />
              <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium cursor-pointer">
                <Upload className="w-4 h-4 text-[#2563EB]" /> Phục hồi từ tệp JSON
              </button>
              <button type="button" onClick={() => setConfirmReset(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-sm font-medium cursor-pointer">
                <RotateCcw className="w-4 h-4" /> Khôi phục dữ liệu mẫu Preview
              </button>
            </>
          )}
        </div>
      </div>

      {/* Backup logs & Audit logs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#243247] mb-3">Nhật ký sao lưu</h3>
          <div className="divide-y divide-slate-100 text-xs">
            {state.backupLogs.map((b) => (
              <div key={b.id} className="py-2.5 space-y-0.5">
                <div className="font-mono text-[#243247] truncate">{b.fileName}</div>
                <div className="text-slate-500 tabular-nums">{b.timestamp} · {b.createdBy} · {b.recordCount} bản ghi</div>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#243247] mb-3">Nhật ký thao tác hệ thống (Audit Logs)</h3>
          <div className="divide-y divide-slate-100 text-xs max-h-64 overflow-y-auto custom-scrollbar">
            {state.auditLogs.slice(0, 20).map((l) => (
              <div key={l.id} className="py-2.5 space-y-0.5">
                <div className="font-medium text-[#243247]">{l.module} · <span className="font-mono text-[11px] text-slate-500">{l.action}</span></div>
                <div className="text-slate-600">{l.detail}</div>
                <div className="text-slate-400 tabular-nums">{l.timestamp} · {l.actor}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={confirmReset}
        danger
        title="Khôi phục dữ liệu mẫu ban đầu?"
        description="Mọi thay đổi cục bộ trong chế độ Xem trước sẽ được đặt lại về dữ liệu mẫu mặc định (15 Chi đội: 8 + 4 + 3)."
        confirmLabel="Khôi phục"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetPreview();
          setConfirmReset(false);
          onNotify('success', 'Đã khôi phục dữ liệu mẫu Preview.');
        }}
      />
    </div>
  );
};
