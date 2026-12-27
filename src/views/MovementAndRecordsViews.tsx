import React, { useMemo, useState } from 'react';
import {
  Plus,
  FileSpreadsheet,
  FileText,
  Printer,
  Info,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import {
  AppState,
  CampusId,
  DocumentRecord,
  EvidenceRecord,
  GalleryPhoto,
  HandoverRecord,
  Movement,
  RewardRecord,
  UserRole,
  YouthProject,
} from '../types';
import { Modal } from '../components/ConfirmModal';
import {
  calcFinalScore,
  exportHtmlToWord,
  exportRowsToExcel,
  formatDateTimeNow,
  generateId,
} from '../utils/exporters';
import { getPermissions, ROLE_LABELS } from '../utils/permissions';

interface BaseProps {
  state: AppState;
  currentYear: string;
  currentRole: UserRole;
  onUpdateState: (updater: (prev: AppState) => AppState, logModule: string, logAction: string, logDetail: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

/* ==================== PHONG TRÀO ==================== */
export const MovementsView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Omit<Movement, 'id' | 'linkedActivitiesCount'>>({
    academicYear: currentYear,
    name: '',
    group: 'Phong trào theo năm học',
    description: '',
    startDate: '',
    endDate: '',
    status: 'Đang triển khai',
  });
  const rows = state.movements.filter((m) => m.academicYear === currentYear);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#243247]">Phong trào thiếu nhi ({currentYear})</h2>
            <p className="text-xs text-slate-500 mt-0.5">Thi đua làm theo 5 điều Bác Hồ dạy và các phong trào bổ sung theo từng năm học</p>
          </div>
          {perms.canEditUnionData && (
            <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E64B55] text-white text-sm font-medium cursor-pointer">
              <Plus className="w-4 h-4" /> Bổ sung phong trào
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rows.length === 0 ? (
            <p className="text-sm text-slate-400 col-span-2 py-8 text-center">Chưa có dữ liệu phong trào.</p>
          ) : rows.map((m) => (
            <div key={m.id} className="p-4 rounded-xl border border-slate-200 bg-white space-y-1.5">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#243247]">{m.name}</h3>
                <span className="text-xs text-rose-700 font-medium shrink-0">{m.status}</span>
              </div>
              <div className="text-[11px] text-slate-500">{m.group} · {m.startDate} – {m.endDate}</div>
              <p className="text-xs text-slate-600 leading-relaxed pt-0.5">{m.description}</p>
            </div>
          ))}
        </div>
      </div>

      <Modal open={modalOpen} title="Bổ sung phong trào mới" onClose={() => setModalOpen(false)} maxWidthClass="max-w-lg">
        <div className="space-y-3">
          <input placeholder="Tên phong trào *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <input placeholder="Nhóm (VD: Giáo dục truyền thống, Bảo vệ môi trường)" value={form.group} onChange={(e) => setForm({ ...form, group: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <textarea rows={3} placeholder="Mô tả nội dung" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm" />
            <input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={() => {
            if (!form.name.trim()) return onNotify('error', 'Vui lòng nhập tên phong trào.');
            onUpdateState((prev) => ({ ...prev, movements: [...prev.movements, { ...form, id: generateId('MV'), linkedActivitiesCount: 0, isCustom: true }] }), 'Phong trào', 'CREATE_MOVEMENT', form.name);
            setModalOpen(false);
            onNotify('success', 'Đã bổ sung phong trào mới.');
          }} className="px-4 py-2 rounded-lg bg-[#E64B55] text-white text-sm font-medium cursor-pointer">Lưu</button>
        </div>
      </Modal>
    </div>
  );
};

/* ==================== CÔNG TRÌNH MĂNG NON ==================== */
export const YouthProjectsView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Omit<YouthProject, 'id'>>({
    academicYear: currentYear,
    name: '',
    level: 'Chi đội',
    campusId: 'MAIN',
    target: '',
    progress: 0,
    owner: '',
    startDate: new Date().toISOString().slice(0, 10),
    status: 'Đang thực hiện',
    note: '',
  });
  const rows = state.youthProjects.filter((p) => p.academicYear === currentYear);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50/60 border border-rose-100 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#E64B55] shrink-0 mt-0.5" />
        <p>Theo Hướng dẫn 283-HD/HĐĐTW, không bắt buộc lập sổ công trình măng non riêng bằng giấy; phân hệ này chỉ hỗ trợ theo dõi tổng hợp phục vụ quản lý.</p>
      </div>
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-semibold text-[#243247]">Công trình, phần việc măng non ({currentYear})</h2>
          {perms.canEditUnionData && (
            <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E64B55] text-white text-sm font-medium cursor-pointer">
              <Plus className="w-4 h-4" /> Thêm công trình
            </button>
          )}
        </div>
        <div className="divide-y divide-slate-100">
          {rows.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">Chưa có dữ liệu công trình măng non.</p>
          ) : rows.map((p) => (
            <div key={p.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-[#243247]">{p.name}</div>
                <div className="text-xs text-slate-500 mt-0.5">Cấp {p.level} · {p.campusId === 'ALL' ? 'Cả 3 điểm trường' : state.campuses.find((c) => c.id === p.campusId)?.name} · Phụ trách: {p.owner}</div>
                <p className="text-xs text-slate-600 mt-1">{p.target}</p>
              </div>
              <div className="w-32 shrink-0">
                <div className="flex justify-between text-xs mb-1 tabular-nums"><span>Tiến độ</span><span className="font-semibold">{p.progress}%</span></div>
                <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-[#16A34A]" style={{ width: `${p.progress}%` }} /></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Modal open={modalOpen} title="Thêm công trình / phần việc măng non" onClose={() => setModalOpen(false)} maxWidthClass="max-w-lg">
        <div className="space-y-3">
          <input placeholder="Tên công trình / phần việc *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value as YouthProject['level'] })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="Liên đội">Cấp Liên đội</option>
              <option value="Chi đội">Cấp Chi đội</option>
            </select>
            <select value={form.campusId} onChange={(e) => setForm({ ...form, campusId: e.target.value as CampusId | 'ALL' })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="ALL">Cả 3 điểm trường</option>
              {state.campuses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <textarea rows={2} placeholder="Mục tiêu" value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
          <input placeholder="Người phụ trách" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={() => {
            if (!form.name.trim()) return onNotify('error', 'Vui lòng nhập tên công trình.');
            onUpdateState((prev) => ({ ...prev, youthProjects: [...prev.youthProjects, { ...form, id: generateId('YP') }] }), 'Công trình măng non', 'CREATE_PROJECT', form.name);
            setModalOpen(false);
            onNotify('success', 'Đã thêm công trình măng non.');
          }} className="px-4 py-2 rounded-lg bg-[#E64B55] text-white text-sm font-medium cursor-pointer">Lưu</button>
        </div>
      </Modal>
    </div>
  );
};

/* ==================== RÈN LUYỆN ĐỘI VIÊN ==================== */
export const MemberTrainingView: React.FC<BaseProps> = ({ state, currentYear }) => {
  const rows = state.memberTraining.filter((m) => m.academicYear === currentYear);
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-50/60 border border-rose-100 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#E64B55] shrink-0 mt-0.5" />
        <p>Hệ thống theo dõi nội dung và tiến độ rèn luyện đội viên theo Chi đội; không tự đặt ra tiêu chuẩn công nhận danh hiệu khi chưa có văn bản căn cứ chính thức.</p>
      </div>
      <div className="bg-white border border-slate-200 rounded-xl p-5 overflow-x-auto">
        <table className="w-full text-sm text-left min-w-[700px]">
          <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-3.5 py-3">Chi đội</th>
              <th className="px-3.5 py-3">Nội dung / Chuyên hiệu theo dõi</th>
              <th className="px-3.5 py-3">Kỳ</th>
              <th className="px-3.5 py-3 text-right">Tham gia</th>
              <th className="px-3.5 py-3 text-right">Hoàn thành</th>
              <th className="px-3.5 py-3">Ghi chú / Minh chứng</th>
              <th className="px-3.5 py-3">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">Chưa có dữ liệu rèn luyện đội viên.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70">
                <td className="px-3.5 py-2.5 font-semibold text-[#243247]">{state.teams.find((t) => t.id === r.teamId)?.code || r.teamId}</td>
                <td className="px-3.5 py-2.5 text-slate-700">{r.topic}</td>
                <td className="px-3.5 py-2.5 text-xs text-slate-500">{r.period}</td>
                <td className="px-3.5 py-2.5 text-right tabular-nums">{r.participantCount}</td>
                <td className="px-3.5 py-2.5 text-right tabular-nums font-medium text-emerald-700">{r.completedCount}</td>
                <td className="px-3.5 py-2.5 text-xs text-slate-600">{r.evidenceNote}</td>
                <td className="px-3.5 py-2.5 text-xs font-medium text-slate-600">{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ==================== KHEN THƯỞNG ==================== */
export const RewardsView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Omit<RewardRecord, 'id'>>({
    academicYear: currentYear,
    scope: 'Tập thể',
    recipientName: '',
    achievement: '',
    title: '',
    level: 'Liên đội',
    decisionDate: new Date().toISOString().slice(0, 10),
    decisionNumber: '',
  });
  const rows = state.rewards.filter((r) => r.academicYear === currentYear);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-[#243247]">Khen thưởng năm học {currentYear}</h2>
        {perms.canEditUnionData && (
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E64B55] text-white text-sm font-medium cursor-pointer">
            <Plus className="w-4 h-4" /> Ghi nhận khen thưởng
          </button>
        )}
      </div>
      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-sm text-left min-w-[740px]">
          <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-3.5 py-3">Đối tượng</th>
              <th className="px-3.5 py-3">Tập thể / Cá nhân</th>
              <th className="px-3.5 py-3">Thành tích</th>
              <th className="px-3.5 py-3">Danh hiệu</th>
              <th className="px-3.5 py-3">Cấp</th>
              <th className="px-3.5 py-3">Số / Ngày QĐ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.length === 0 ? (
              <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Chưa có dữ liệu khen thưởng.</td></tr>
            ) : rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70">
                <td className="px-3.5 py-2.5 text-xs font-medium text-slate-600">{r.scope}</td>
                <td className="px-3.5 py-2.5 font-medium text-[#243247]">{r.recipientName}</td>
                <td className="px-3.5 py-2.5 text-xs text-slate-600">{r.achievement}</td>
                <td className="px-3.5 py-2.5 text-xs font-semibold text-amber-700">{r.title}</td>
                <td className="px-3.5 py-2.5 text-xs text-slate-600">{r.level}</td>
                <td className="px-3.5 py-2.5 text-xs text-slate-500 tabular-nums">{r.decisionNumber} · {r.decisionDate}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title="Ghi nhận khen thưởng" onClose={() => setModalOpen(false)} maxWidthClass="max-w-lg">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select value={form.scope} onChange={(e) => setForm({ ...form, scope: e.target.value as RewardRecord['scope'] })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="Tập thể">Tập thể</option>
              <option value="Cá nhân">Cá nhân</option>
            </select>
            <input placeholder="Cấp khen thưởng" value={form.level} onChange={(e) => setForm({ ...form, level: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <input placeholder="Tên tập thể / cá nhân *" value={form.recipientName} onChange={(e) => setForm({ ...form, recipientName: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <input placeholder="Danh hiệu / hình thức khen thưởng *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <textarea rows={2} placeholder="Thành tích" value={form.achievement} onChange={(e) => setForm({ ...form, achievement: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Số quyết định" value={form.decisionNumber} onChange={(e) => setForm({ ...form, decisionNumber: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm" />
            <input type="date" value={form.decisionDate} onChange={(e) => setForm({ ...form, decisionDate: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={() => {
            if (!form.recipientName.trim() || !form.title.trim()) return onNotify('error', 'Nhập tên đối tượng và danh hiệu.');
            onUpdateState((prev) => ({ ...prev, rewards: [{ ...form, id: generateId('RW') }, ...prev.rewards] }), 'Khen thưởng', 'CREATE_REWARD', form.recipientName);
            setModalOpen(false);
            onNotify('success', 'Đã lưu khen thưởng.');
          }} className="px-4 py-2 rounded-lg bg-[#E64B55] text-white text-sm font-medium cursor-pointer">Lưu</button>
        </div>
      </Modal>
    </div>
  );
};

/* ==================== VĂN BẢN VÀ TÀI LIỆU ==================== */
export const DocumentsView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [catFilter, setCatFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Omit<DocumentRecord, 'id' | 'updatedAt' | 'updatedBy'>>({
    code: '',
    name: '',
    symbol: '',
    issuedDate: '',
    category: 'Văn bản chỉ đạo',
    academicYear: currentYear,
    driveUrl: '',
  });
  const rows = state.documents.filter((d) => d.academicYear === currentYear && (catFilter === 'ALL' || d.category === catFilter));

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white cursor-pointer">
          <option value="ALL">Tất cả nhóm tài liệu</option>
          {['Văn bản chỉ đạo', 'Chương trình công tác', 'Kế hoạch', 'Báo cáo', 'Nghị quyết', 'Biên bản', 'Quyết định', 'Tài liệu bàn giao', 'Tư liệu truyền thống'].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        {perms.canEditUnionData && (
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#8B5CF6] text-white text-sm font-medium cursor-pointer">
            <Plus className="w-4 h-4" /> Thêm văn bản
          </button>
        )}
      </div>
      <div className="overflow-x-auto border border-slate-200 rounded-lg">
        <table className="w-full text-sm text-left min-w-[780px]">
          <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-3.5 py-3">Số ký hiệu</th>
              <th className="px-3.5 py-3">Tên văn bản / tài liệu</th>
              <th className="px-3.5 py-3">Nhóm</th>
              <th className="px-3.5 py-3">Ngày BH</th>
              <th className="px-3.5 py-3">Google Drive</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((d) => (
              <tr key={d.id} className="hover:bg-slate-50/70">
                <td className="px-3.5 py-2.5 font-mono text-xs text-violet-700 whitespace-nowrap">{d.symbol}</td>
                <td className="px-3.5 py-2.5 font-medium text-[#243247]">{d.name}</td>
                <td className="px-3.5 py-2.5 text-xs text-slate-600 whitespace-nowrap">{d.category}</td>
                <td className="px-3.5 py-2.5 text-xs text-slate-500 tabular-nums whitespace-nowrap">{d.issuedDate}</td>
                <td className="px-3.5 py-2.5 text-xs">
                  {d.driveUrl ? (
                    <a href={d.driveUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#2563EB] hover:underline">
                      Mở Drive <ExternalLink className="w-3 h-3" />
                    </a>
                  ) : (
                    <span className="text-slate-400">Chưa gắn link</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title="Thêm văn bản / tài liệu" onClose={() => setModalOpen(false)} maxWidthClass="max-w-lg">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Số ký hiệu *" value={form.symbol} onChange={(e) => setForm({ ...form, symbol: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm" />
            <input type="date" value={form.issuedDate} onChange={(e) => setForm({ ...form, issuedDate: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <input placeholder="Tên văn bản *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as DocumentRecord['category'] })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
            {['Văn bản chỉ đạo', 'Chương trình công tác', 'Kế hoạch', 'Báo cáo', 'Nghị quyết', 'Biên bản', 'Quyết định', 'Tài liệu bàn giao', 'Tư liệu truyền thống'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input placeholder="Đường dẫn Google Drive (tùy chọn)" value={form.driveUrl} onChange={(e) => setForm({ ...form, driveUrl: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={() => {
            if (!form.name.trim() || !form.symbol.trim()) return onNotify('error', 'Nhập đủ số ký hiệu và tên văn bản.');
            onUpdateState((prev) => ({ ...prev, documents: [{ ...form, id: generateId('DOC'), code: form.symbol, updatedAt: formatDateTimeNow(), updatedBy: ROLE_LABELS[currentRole] }, ...prev.documents] }), 'Văn bản', 'CREATE_DOC', form.symbol);
            setModalOpen(false);
            onNotify('success', 'Đã lưu thông tin văn bản.');
          }} className="px-4 py-2 rounded-lg bg-[#8B5CF6] text-white text-sm font-medium cursor-pointer">Lưu</button>
        </div>
      </Modal>
    </div>
  );
};

/* ==================== MINH CHỨNG HOẠT ĐỘNG ==================== */
export const EvidencesView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Omit<EvidenceRecord, 'id' | 'uploadedAt' | 'uploadedBy'>>({
    title: '',
    activityId: state.activities[0]?.id || '',
    type: 'Ảnh',
    academicYear: currentYear,
    campusId: 'ALL',
    driveUrl: '',
  });
  const rows = state.evidences.filter((e) => e.academicYear === currentYear);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-violet-50/70 border border-violet-100 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#8B5CF6] shrink-0 mt-0.5" />
        <p>Chỉ lưu minh chứng chọn lọc, gắn trực tiếp với mã hoạt động cụ thể. Không bắt buộc chụp ảnh hay tải minh chứng tràn lan cho mọi hoạt động.</p>
      </div>
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#243247]">Minh chứng chọn lọc ({rows.length})</h2>
          {perms.canEditUnionData && (
            <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#8B5CF6] text-white text-sm font-medium cursor-pointer">
              <Plus className="w-4 h-4" /> Gắn minh chứng
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.map((ev) => {
            const act = state.activities.find((a) => a.id === ev.activityId);
            return (
              <div key={ev.id} className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col">
                {ev.type === 'Ảnh' && ev.driveUrl && (
                  <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                    <img src={ev.driveUrl} alt={ev.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-[#243247]">{ev.title}</div>
                    <div className="text-xs text-slate-500 mt-1">
                      {ev.type} · Gắn mã: <span className="font-mono text-violet-700">{act?.code || ev.activityId}</span>
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-400 tabular-nums">{ev.uploadedAt} · {ev.uploadedBy}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <Modal open={modalOpen} title="Gắn minh chứng cho hoạt động" onClose={() => setModalOpen(false)} maxWidthClass="max-w-lg">
        <div className="space-y-3">
          <input placeholder="Tiêu đề minh chứng *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <select value={form.activityId} onChange={(e) => setForm({ ...form, activityId: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
            {state.activities.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}
          </select>
          <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as EvidenceRecord['type'] })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
            <option value="Ảnh">Ảnh</option>
            <option value="Video">Video</option>
            <option value="PDF">PDF</option>
            <option value="Tài liệu">Tài liệu</option>
          </select>
          <input placeholder="Đường dẫn Google Drive" value={form.driveUrl} onChange={(e) => setForm({ ...form, driveUrl: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={() => {
            if (!form.title.trim()) return onNotify('error', 'Nhập tiêu đề minh chứng.');
            onUpdateState((prev) => ({ ...prev, evidences: [{ ...form, id: generateId('EV'), uploadedAt: formatDateTimeNow(), uploadedBy: ROLE_LABELS[currentRole] }, ...prev.evidences] }), 'Minh chứng', 'CREATE_EVIDENCE', form.title);
            setModalOpen(false);
            onNotify('success', 'Đã gắn minh chứng vào hoạt động.');
          }} className="px-4 py-2 rounded-lg bg-[#8B5CF6] text-white text-sm font-medium cursor-pointer">Lưu</button>
        </div>
      </Modal>
    </div>
  );
};

/* ==================== BÁO CÁO THỐNG KÊ (12 MẪU TỰ ĐỘNG) ==================== */
const REPORT_TYPES = [
  { id: 'overview', label: '1. Báo cáo tổng quan Liên đội' },
  { id: 'teams', label: '2. Báo cáo tổ chức Chi đội' },
  { id: 'students', label: '3. Báo cáo đội viên' },
  { id: 'program', label: '4. Báo cáo chương trình công tác' },
  { id: 'plans', label: '5. Báo cáo kế hoạch tháng/tuần' },
  { id: 'activities', label: '6. Báo cáo hoạt động' },
  { id: 'movements', label: '7. Báo cáo phong trào' },
  { id: 'competitions', label: '8. Báo cáo thi đua ba điểm trường' },
  { id: 'rewards', label: '9. Báo cáo khen thưởng' },
  { id: 'semester1', label: '10. Báo cáo sơ kết học kỳ I' },
  { id: 'annual', label: '11. Báo cáo tổng kết năm học' },
  { id: 'handover', label: '12. Báo cáo bàn giao' },
];

export const ReportsView: React.FC<BaseProps> = ({ state, currentYear, onNotify }) => {
  const [reportType, setReportType] = useState('overview');
  const [campusFilter, setCampusFilter] = useState<CampusId | 'ALL'>('ALL');
  const [customNote, setCustomNote] = useState('');

  const teams = useMemo(
    () => state.teams.filter((t) => t.academicYear === currentYear && (campusFilter === 'ALL' || t.campusId === campusFilter)),
    [state.teams, currentYear, campusFilter]
  );
  const activities = useMemo(
    () => state.activities.filter((a) => a.academicYear === currentYear && (campusFilter === 'ALL' || a.campusId === 'ALL' || a.campusId === campusFilter)),
    [state.activities, currentYear, campusFilter]
  );
  const scores = state.competitionScores.filter((s) => s.academicYear === currentYear && (campusFilter === 'ALL' || s.campusId === campusFilter));

  const generatedBody = useMemo(() => {
    const memberTotal = teams.reduce((s, t) => s + t.memberCount, 0);
    const doneAct = activities.filter((a) => a.status === 'Đã thực hiện').length;
    const activeLabel = REPORT_TYPES.find((r) => r.id === reportType)?.label || '';

    const summaryText = [
      `Đơn vị: ${state.schoolInfo.unionName}`,
      `Năm học: ${currentYear} · Phạm vi: ${campusFilter === 'ALL' ? 'Toàn Liên đội (3 điểm trường)' : state.campuses.find((c) => c.id === campusFilter)?.name}`,
      `Nội dung: ${activeLabel}`,
      ``,
      `I. SỐ LIỆU TỔNG HỢP TỰ ĐỘNG (KHÔNG NHẬP LẶP)`,
      `- Tổng số Chi đội: ${teams.length} Chi đội`,
      `- Tổng số lớp Nhi đồng: ${state.nhiDongClasses.filter((n) => n.academicYear === currentYear && (campusFilter === 'ALL' || n.campusId === campusFilter)).length} lớp`,
      `- Tổng sĩ số đội viên (theo Chi đội): ${memberTotal} đội viên`,
      `- Số hoạt động đã thực hiện: ${doneAct} / ${activities.length} hoạt động`,
      `- Số bản ghi điểm thi đua đã lưu: ${scores.length} lượt`,
      `- Số phong trào đang theo dõi: ${state.movements.filter((m) => m.academicYear === currentYear).length} phong trào`,
      `- Số khen thưởng đã ghi nhận: ${state.rewards.filter((r) => r.academicYear === currentYear).length} lượt`,
      ``,
      state.connectionSettings.mode === 'PREVIEW'
        ? `Lưu ý: Dữ liệu trích xuất từ chế độ Xem trước (mẫu). Cần kiểm tra số liệu thực tế trước khi phát hành chính thức.`
        : `Nguồn dữ liệu: Google Sheets Liên đội trường TH & THCS Chu Văn An.`,
    ].join('\n');
    return summaryText;
  }, [reportType, campusFilter, teams, activities, scores, state, currentYear]);

  const handleExportWord = () => {
    const title = REPORT_TYPES.find((r) => r.id === reportType)?.label.replace(/^\d+\.\s*/, '') || 'Báo cáo';
    const text = (customNote || generatedBody).replace(/\n/g, '<br/>');
    exportHtmlToWord(
      title.toUpperCase(),
      `Năm học ${currentYear} · Phạm vi: ${campusFilter === 'ALL' ? 'Toàn Liên đội' : state.campuses.find((c) => c.id === campusFilter)?.name}`,
      `<p style="line-height:1.7">${text}</p>`,
      `Bao_cao_${reportType}_${currentYear}.doc`
    );
    onNotify('success', 'Đã xuất báo cáo Word (.doc).');
  };

  const handleExportExcel = () => {
    exportRowsToExcel(
      scores.map((s) => {
        const team = state.teams.find((t) => t.id === s.teamId);
        return {
          'Tuần': s.weekNumber,
          'Chi đội': team?.code || s.teamId,
          'Điểm trường': state.campuses.find((c) => c.id === s.campusId)?.name || '',
          'Điểm nền': s.baseScore,
          'Điểm cộng': s.bonusScore,
          'Điểm trừ': s.penaltyScore,
          'Điểm cuối': calcFinalScore(s.baseScore, s.bonusScore, s.penaltyScore),
        };
      }),
      'Bao_cao',
      `Du_lieu_bao_cao_${reportType}_${currentYear}.xlsx`
    );
    onNotify('success', 'Đã xuất dữ liệu báo cáo Excel.');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-5 print-area">
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1 no-print">
        <h3 className="text-xs font-semibold text-slate-500 px-2 pb-2">12 loại báo cáo chuẩn</h3>
        {REPORT_TYPES.map((rt) => (
          <button
            key={rt.id}
            type="button"
            onClick={() => { setReportType(rt.id); setCustomNote(''); }}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
              reportType === rt.id ? 'bg-violet-50 text-violet-700 font-semibold' : 'text-slate-700 hover:bg-slate-50'
            }`}
          >
            {rt.label}
          </button>
        ))}
      </div>

      <div className="lg:col-span-3 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <select value={campusFilter} onChange={(e) => setCampusFilter(e.target.value as CampusId | 'ALL')} className="h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white cursor-pointer">
            <option value="ALL">Toàn Liên đội (3 điểm trường)</option>
            {state.campuses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={handleExportExcel} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium cursor-pointer">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Xuất Excel
            </button>
            <button type="button" onClick={handleExportWord} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium cursor-pointer">
              <FileText className="w-3.5 h-3.5 text-blue-600" /> Xuất Word
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#8B5CF6] text-white text-xs font-medium cursor-pointer">
              <Printer className="w-3.5 h-3.5" /> In / Xuất PDF
            </button>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <label className="block text-xs font-medium text-slate-500 mb-2">Nội dung xem trước (có thể chỉnh sửa trước khi xuất Word / PDF):</label>
          <textarea
            rows={14}
            value={customNote || generatedBody}
            onChange={(e) => setCustomNote(e.target.value)}
            className="w-full p-4 rounded-lg border border-slate-200 text-sm leading-relaxed font-sans text-[#243247] focus:outline-none focus:ring-2 focus:ring-violet-500/30"
          />
        </div>
      </div>
    </div>
  );
};

/* ==================== BÀN GIAO DỮ LIỆU ==================== */
export const HandoversView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Omit<HandoverRecord, 'id'>>({
    academicYear: currentYear,
    handoverDate: new Date().toISOString().slice(0, 10),
    fromPerson: state.schoolInfo.tptName,
    toPerson: '',
    scopeSummary: '',
    includedModules: ['Chi đội & Đội viên', 'Văn kiện Đại hội', 'Chương trình & Báo cáo', 'Thi đua 3 điểm trường', 'Google Drive & Ảnh bìa'],
    status: 'Nháp',
    note: '',
  });
  const rows = state.handovers;

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#243247]">Bàn giao dữ liệu & Chuyển giao năm học</h2>
            <p className="text-xs text-slate-500 mt-0.5">Không xóa dữ liệu năm học cũ khi chuyển năm học mới hoặc đổi giáo viên Tổng phụ trách.</p>
          </div>
          {perms.canEditUnionData && (
            <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#8B5CF6] text-white text-sm font-medium cursor-pointer">
              <Plus className="w-4 h-4" /> Tạo biên bản bàn giao
            </button>
          )}
        </div>
        <div className="space-y-3">
          {rows.map((h) => (
            <div key={h.id} className="p-4 rounded-lg border border-slate-200 bg-white space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold text-[#243247]">Bàn giao năm học {h.academicYear}</div>
                <span className="text-xs font-medium text-violet-700">{h.status} · {h.handoverDate}</span>
              </div>
              <div className="text-xs text-slate-600"><strong>Người giao:</strong> {h.fromPerson} · <strong>Người nhận:</strong> {h.toPerson}</div>
              <p className="text-xs text-slate-600">{h.scopeSummary}</p>
              <div className="text-[11px] text-slate-500">Phạm vi: {h.includedModules.join(' · ')}</div>
            </div>
          ))}
        </div>
      </div>

      <Modal open={modalOpen} title="Tạo hồ sơ bàn giao dữ liệu" onClose={() => setModalOpen(false)} maxWidthClass="max-w-lg">
        <div className="space-y-3">
          <input placeholder="Người bàn giao" value={form.fromPerson} onChange={(e) => setForm({ ...form, fromPerson: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <input placeholder="Người tiếp nhận *" value={form.toPerson} onChange={(e) => setForm({ ...form, toPerson: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <input type="date" value={form.handoverDate} onChange={(e) => setForm({ ...form, handoverDate: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <textarea rows={3} placeholder="Tóm tắt nội dung bàn giao" value={form.scopeSummary} onChange={(e) => setForm({ ...form, scopeSummary: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={() => {
            if (!form.toPerson.trim()) return onNotify('error', 'Nhập người tiếp nhận.');
            onUpdateState((prev) => ({ ...prev, handovers: [{ ...form, id: generateId('HO') }, ...prev.handovers] }), 'Bàn giao', 'CREATE_HANDOVER', `Năm ${form.academicYear}`);
            setModalOpen(false);
            onNotify('success', 'Đã tạo hồ sơ bàn giao.');
          }} className="px-4 py-2 rounded-lg bg-[#8B5CF6] text-white text-sm font-medium cursor-pointer">Lưu</button>
        </div>
      </Modal>
    </div>
  );
};

/* ==================== THƯ VIỆN ẢNH TRUYỀN THỐNG ==================== */
export const GalleryView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ title: '', campusId: 'ALL' as CampusId | 'ALL', capturedDate: new Date().toISOString().slice(0, 10), caption: '', url: '' });
  const photos = state.galleryPhotos.filter((p) => p.academicYear === currentYear);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) return onNotify('error', 'Ảnh tối đa 3MB trên Preview.');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setForm((f) => ({ ...f, url: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[#243247]">Thư viện ảnh truyền thống ({currentYear})</h2>
          <p className="text-xs text-slate-500 mt-0.5">Lưu giữ hình ảnh tiêu biểu của Liên đội theo từng năm học (không chèn chữ hay chỉnh sửa khuôn mặt).</p>
        </div>
        {perms.canEditUnionData && (
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#8B5CF6] text-white text-sm font-medium cursor-pointer">
            <Plus className="w-4 h-4" /> Thêm ảnh tư liệu
          </button>
        )}
      </div>

      {photos.length === 0 ? (
        <p className="text-sm text-slate-400 py-10 text-center">Chưa có ảnh truyền thống trong năm học {currentYear}.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {photos.map((p) => (
            <figure key={p.id} className="border border-slate-200 rounded-xl overflow-hidden bg-white flex flex-col">
              <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                <img src={p.url} alt={p.title} referrerPolicy="no-referrer" className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-200" />
              </div>
              <figcaption className="p-4 space-y-1 flex-1 flex flex-col justify-between">
                <div>
                  <div className="text-sm font-semibold text-[#243247]">{p.title}</div>
                  <p className="text-xs text-slate-600 mt-1 leading-snug">{p.caption}</p>
                </div>
                <div className="flex items-center justify-between pt-2 text-[11px] text-slate-400 tabular-nums">
                  <span>{p.capturedDate} · {p.campusId === 'ALL' ? 'Toàn Liên đội' : state.campuses.find((c) => c.id === p.campusId)?.shortName}</span>
                  {perms.canDeleteRecords && (
                    <button type="button" onClick={() => onUpdateState((prev) => ({ ...prev, galleryPhotos: prev.galleryPhotos.filter((x) => x.id !== p.id) }), 'Thư viện ảnh', 'DELETE_PHOTO', p.title)} className="text-rose-500 hover:text-rose-700 cursor-pointer" title="Xóa">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      <Modal open={modalOpen} title="Thêm ảnh truyền thống" onClose={() => setModalOpen(false)} maxWidthClass="max-w-lg">
        <div className="space-y-3">
          <input placeholder="Tiêu đề ảnh *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <select value={form.campusId} onChange={(e) => setForm({ ...form, campusId: e.target.value as CampusId | 'ALL' })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="ALL">Toàn Liên đội</option>
              {state.campuses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input type="date" value={form.capturedDate} onChange={(e) => setForm({ ...form, capturedDate: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <textarea rows={2} placeholder="Chú thích ảnh" value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Chọn tệp ảnh từ máy tính *</label>
            <input type="file" accept="image/*" onChange={handleFile} className="text-xs" />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={() => {
            if (!form.title.trim() || !form.url) return onNotify('error', 'Nhập tiêu đề và chọn ảnh.');
            const item: GalleryPhoto = { id: generateId('PH'), title: form.title, academicYear: currentYear, campusId: form.campusId, capturedDate: form.capturedDate, url: form.url, caption: form.caption, uploadedBy: ROLE_LABELS[currentRole] };
            onUpdateState((prev) => ({ ...prev, galleryPhotos: [item, ...prev.galleryPhotos] }), 'Thư viện ảnh', 'UPLOAD_PHOTO', form.title);
            setModalOpen(false);
            setForm({ title: '', campusId: 'ALL', capturedDate: new Date().toISOString().slice(0, 10), caption: '', url: '' });
            onNotify('success', 'Đã thêm ảnh vào thư viện.');
          }} className="px-4 py-2 rounded-lg bg-[#8B5CF6] text-white text-sm font-medium cursor-pointer">Lưu</button>
        </div>
      </Modal>
    </div>
  );
};
