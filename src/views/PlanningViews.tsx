import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, Info, CalendarDays, Flag, CheckCircle2 } from 'lucide-react';
import {
  Activity,
  AnnualProgramItem,
  AppState,
  CampusId,
  MonthlyPlan,
  UserRole,
  WeeklyPlan,
  WorkDiaryEntry,
} from '../types';
import { ConfirmModal, Modal } from '../components/ConfirmModal';
import { generateId } from '../utils/exporters';
import { getPermissions } from '../utils/permissions';

interface BaseProps {
  state: AppState;
  currentYear: string;
  currentRole: UserRole;
  onUpdateState: (updater: (prev: AppState) => AppState, logModule: string, logAction: string, logDetail: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

/* ==================== 1. CHƯƠNG TRÌNH CÔNG TÁC NĂM HỌC ==================== */
export const AnnualProgramView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AnnualProgramItem | null>(null);
  const [form, setForm] = useState<Omit<AnnualProgramItem, 'id'>>({
    academicYear: currentYear,
    theme: '',
    objective: '',
    target: '',
    focusContent: '',
    task: '',
    timeline: '',
    owner: 'Tổng phụ trách Đội',
    result: '',
    progress: 0,
    status: 'Đang thực hiện',
  });

  const rows = state.annualProgram.filter((p) => p.academicYear === currentYear);

  const save = () => {
    if (!form.theme.trim() || !form.task.trim()) return onNotify('error', 'Vui lòng nhập Chủ đề và Nhiệm vụ.');
    if (editing) {
      onUpdateState((prev) => ({ ...prev, annualProgram: prev.annualProgram.map((p) => (p.id === editing.id ? { ...form, id: editing.id } : p)) }), 'Chương trình năm', 'UPDATE_PROGRAM', form.theme);
    } else {
      onUpdateState((prev) => ({ ...prev, annualProgram: [...prev.annualProgram, { ...form, id: generateId('AP') }] }), 'Chương trình năm', 'CREATE_PROGRAM', form.theme);
    }
    setModalOpen(false);
    onNotify('success', 'Đã lưu đầu mục chương trình năm học.');
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#243247]">Chương trình công tác Đội năm học {currentYear}</h2>
            <p className="text-xs text-slate-500 mt-0.5">Triển khai từ Chương trình 252-CT/HĐĐTW ngày 28/08/2026 và thực tiễn nhà trường</p>
          </div>
          {perms.canEditUnionData && (
            <button type="button" onClick={() => { setEditing(null); setForm({ academicYear: currentYear, theme: '', objective: '', target: '', focusContent: '', task: '', timeline: '', owner: 'Tổng phụ trách Đội', result: '', progress: 0, status: 'Đang thực hiện' }); setModalOpen(true); }} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F59E0B] hover:bg-amber-600 text-white text-sm font-medium cursor-pointer">
              <Plus className="w-4 h-4" /> Thêm nội dung
            </button>
          )}
        </div>
        {rows.length === 0 ? (
          <p className="text-sm text-slate-400 py-8 text-center">Chưa có dữ liệu chương trình công tác cho năm học {currentYear}.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {rows.map((r) => (
              <div key={r.id} className="py-4 first:pt-0 last:pb-0 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-semibold text-[#243247]">{r.theme}</h3>
                    <span className="text-xs text-amber-700 font-medium">· {r.status}</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed"><strong>Mục tiêu:</strong> {r.objective}</p>
                  <p className="text-xs text-slate-600 leading-relaxed"><strong>Chỉ tiêu:</strong> {r.target}</p>
                  <p className="text-xs text-slate-600 leading-relaxed"><strong>Nhiệm vụ trọng tâm:</strong> {r.task}</p>
                  <div className="text-[11px] text-slate-500 pt-1 tabular-nums">
                    Thời gian: {r.timeline} · Phụ trách: {r.owner} · Kết quả: {r.result || 'Chưa cập nhật'}
                  </div>
                </div>
                <div className="shrink-0 flex items-center gap-4 lg:flex-col lg:items-end">
                  <div className="w-32">
                    <div className="flex justify-between text-xs mb-1 tabular-nums">
                      <span className="text-slate-500">Tiến độ</span>
                      <span className="font-semibold text-[#243247]">{r.progress}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-[#F59E0B] rounded-full" style={{ width: `${Math.min(100, Math.max(0, r.progress))}%` }} />
                    </div>
                  </div>
                  {perms.canEditUnionData && (
                    <button type="button" onClick={() => { setEditing(r); setForm({ ...r }); setModalOpen(true); }} className="text-xs font-medium text-[#2563EB] hover:underline cursor-pointer">
                      Chỉnh sửa
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={modalOpen} title={editing ? 'Cập nhật đầu mục chương trình' : 'Thêm đầu mục chương trình năm học'} onClose={() => setModalOpen(false)} maxWidthClass="max-w-2xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Chủ đề / Trục nội dung *</label>
            <input value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Mục tiêu</label>
            <textarea rows={2} value={form.objective} onChange={(e) => setForm({ ...form, objective: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Chỉ tiêu</label>
            <input value={form.target} onChange={(e) => setForm({ ...form, target: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Nhiệm vụ cụ thể *</label>
            <textarea rows={2} value={form.task} onChange={(e) => setForm({ ...form, task: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Thời gian</label>
            <input value={form.timeline} onChange={(e) => setForm({ ...form, timeline: e.target.value })} placeholder="VD: 09/2026 – 05/2027" className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Người phụ trách</label>
            <input value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Tiến độ ({form.progress}%)</label>
            <input type="range" min={0} max={100} value={form.progress} onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })} className="w-full accent-[#F59E0B]" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Trạng thái</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as AnnualProgramItem['status'] })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="Chưa bắt đầu">Chưa bắt đầu</option>
              <option value="Đang thực hiện">Đang thực hiện</option>
              <option value="Hoàn thành">Hoàn thành</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Kết quả thực hiện</label>
            <input value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={save} className="px-4 py-2 rounded-lg bg-[#F59E0B] text-white text-sm font-medium cursor-pointer">Lưu</button>
        </div>
      </Modal>
    </div>
  );
};

/* ==================== 2. KẾ HOẠCH THÁNG ==================== */
export const MonthlyPlanView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Omit<MonthlyPlan, 'id'>>({
    academicYear: currentYear,
    month: 1,
    theme: '',
    content: '',
    timeRange: '',
    owner: 'TPT Đội',
    campusId: 'ALL',
    progress: 0,
    result: '',
    note: '',
    status: 'Kế hoạch',
  });
  const rows = state.monthlyPlans.filter((m) => m.academicYear === currentYear).sort((a, b) => a.month - b.month);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-semibold text-[#243247]">Kế hoạch tháng năm học {currentYear}</h2>
          {perms.canEditUnionData && (
            <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F59E0B] text-white text-sm font-medium cursor-pointer">
              <Plus className="w-4 h-4" /> Thêm kế hoạch tháng
            </button>
          )}
        </div>
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-sm text-left min-w-[780px]">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-3">Tháng</th>
                <th className="px-3.5 py-3">Chủ điểm</th>
                <th className="px-3.5 py-3">Nội dung công việc</th>
                <th className="px-3.5 py-3">Thời gian</th>
                <th className="px-3.5 py-3">Phụ trách</th>
                <th className="px-3.5 py-3 text-right">Tiến độ</th>
                <th className="px-3.5 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">Chưa có dữ liệu kế hoạch tháng.</td></tr>
              ) : rows.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-3 font-semibold tabular-nums text-amber-700 whitespace-nowrap">Tháng {m.month}</td>
                  <td className="px-3.5 py-3 font-medium text-[#243247]">{m.theme}</td>
                  <td className="px-3.5 py-3 text-slate-600 max-w-xs">{m.content}</td>
                  <td className="px-3.5 py-3 text-xs text-slate-500 tabular-nums whitespace-nowrap">{m.timeRange}</td>
                  <td className="px-3.5 py-3 text-xs text-slate-600">{m.owner}</td>
                  <td className="px-3.5 py-3 text-right font-semibold tabular-nums">{m.progress}%</td>
                  <td className="px-3.5 py-3 text-xs font-medium text-slate-700 whitespace-nowrap">{m.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title="Thêm kế hoạch tháng" onClose={() => setModalOpen(false)} maxWidthClass="max-w-lg">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <select value={form.month} onChange={(e) => setForm({ ...form, month: Number(e.target.value) })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              {[9, 10, 11, 12, 1, 2, 3, 4, 5].map((m) => <option key={m} value={m}>Tháng {m}</option>)}
            </select>
            <select value={form.campusId} onChange={(e) => setForm({ ...form, campusId: e.target.value as CampusId | 'ALL' })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="ALL">Cả 3 điểm trường</option>
              {state.campuses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <input placeholder="Chủ điểm tháng *" value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <textarea rows={3} placeholder="Nội dung công việc chính *" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
          <input placeholder="Thời gian (VD: 01/02/2027 – 28/02/2027)" value={form.timeRange} onChange={(e) => setForm({ ...form, timeRange: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <input placeholder="Người phụ trách" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={() => {
            if (!form.theme.trim() || !form.content.trim()) return onNotify('error', 'Nhập đủ chủ điểm và nội dung.');
            onUpdateState((prev) => ({ ...prev, monthlyPlans: [...prev.monthlyPlans, { ...form, id: generateId('MP') }] }), 'Kế hoạch tháng', 'CREATE_MONTHLY_PLAN', `Tháng ${form.month}: ${form.theme}`);
            setModalOpen(false);
            onNotify('success', 'Đã thêm kế hoạch tháng.');
          }} className="px-4 py-2 rounded-lg bg-[#F59E0B] text-white text-sm font-medium cursor-pointer">Lưu</button>
        </div>
      </Modal>
    </div>
  );
};

/* ==================== 3. KẾ HOẠCH TUẦN ==================== */
export const WeeklyPlanView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Omit<WeeklyPlan, 'id'>>({
    academicYear: currentYear,
    weekNumber: 17,
    dateText: '',
    content: '',
    owner: 'TPT Đội',
    campusId: 'ALL',
    status: 'Chưa thực hiện',
  });
  const rows = state.weeklyPlans.filter((w) => w.academicYear === currentYear).sort((a, b) => b.weekNumber - a.weekNumber);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-base font-semibold text-[#243247]">Kế hoạch tuần ({currentYear})</h2>
          {perms.canEditUnionData && (
            <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F59E0B] text-white text-sm font-medium cursor-pointer">
              <Plus className="w-4 h-4" /> Thêm công việc tuần
            </button>
          )}
        </div>
        <div className="divide-y divide-slate-100">
          {rows.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">Chưa có dữ liệu kế hoạch tuần.</p>
          ) : rows.map((w) => (
            <div key={w.id} className="py-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-[#243247]">{w.content}</div>
                <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Tuần {w.weekNumber} · {w.dateText} · {w.owner} · {w.campusId === 'ALL' ? 'Cả 3 điểm trường' : state.campuses.find((c) => c.id === w.campusId)?.shortName}
                </div>
              </div>
              {perms.canEditUnionData ? (
                <select
                  value={w.status}
                  onChange={(e) => onUpdateState((prev) => ({ ...prev, weeklyPlans: prev.weeklyPlans.map((x) => x.id === w.id ? { ...x, status: e.target.value as WeeklyPlan['status'] } : x) }), 'Kế hoạch tuần', 'UPDATE_STATUS', `${w.content} -> ${e.target.value}`)}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 text-xs bg-white cursor-pointer"
                >
                  <option value="Chưa thực hiện">Chưa thực hiện</option>
                  <option value="Đang thực hiện">Đang thực hiện</option>
                  <option value="Hoàn thành">Hoàn thành</option>
                </select>
              ) : (
                <span className="text-xs text-slate-600 font-medium">{w.status}</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <Modal open={modalOpen} title="Thêm công việc tuần" onClose={() => setModalOpen(false)} maxWidthClass="max-w-lg">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input type="number" min={1} max={37} placeholder="Tuần" value={form.weekNumber} onChange={(e) => setForm({ ...form, weekNumber: Number(e.target.value) })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm tabular-nums" />
            <input placeholder="Ngày thực hiện (VD: 28/12/2026)" value={form.dateText} onChange={(e) => setForm({ ...form, dateText: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <textarea rows={3} placeholder="Nội dung công việc *" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
          <div className="grid grid-cols-2 gap-3">
            <input placeholder="Người phụ trách" value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm" />
            <select value={form.campusId} onChange={(e) => setForm({ ...form, campusId: e.target.value as CampusId | 'ALL' })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="ALL">Cả 3 điểm trường</option>
              {state.campuses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={() => {
            if (!form.content.trim()) return onNotify('error', 'Nhập nội dung công việc.');
            onUpdateState((prev) => ({ ...prev, weeklyPlans: [...prev.weeklyPlans, { ...form, id: generateId('WP') }] }), 'Kế hoạch tuần', 'CREATE_WEEKLY', `Tuần ${form.weekNumber}`);
            setModalOpen(false);
            onNotify('success', 'Đã thêm kế hoạch tuần.');
          }} className="px-4 py-2 rounded-lg bg-[#F59E0B] text-white text-sm font-medium cursor-pointer">Lưu</button>
        </div>
      </Modal>
    </div>
  );
};

/* ==================== 4. NHẬT KÝ CÔNG TÁC ==================== */
export const WorkDiaryView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Omit<WorkDiaryEntry, 'id'>>({
    academicYear: currentYear,
    date: new Date().toISOString().slice(0, 10),
    content: '',
    campusId: 'ALL',
    result: '',
    issues: '',
    resolution: '',
    nextStep: '',
    createdBy: state.schoolInfo.tptName,
  });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.workDiary
      .filter((d) => d.academicYear === currentYear)
      .filter((d) => !q || d.content.toLowerCase().includes(q) || d.result.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.workDiary, currentYear, search]);

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-amber-50/70 border border-amber-100 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#F59E0B] shrink-0 mt-0.5" />
        <p>Đây là công cụ cá nhân hỗ trợ giáo viên Tổng phụ trách Đội ghi nhớ, theo dõi công việc hàng ngày — không phải loại sổ giấy bắt buộc theo Hướng dẫn 283-HD/HĐĐTW.</p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm nội dung nhật ký..." className="h-9 pl-9 pr-3 w-64 rounded-lg border border-slate-200 text-sm" />
          </div>
          {perms.canEditUnionData && (
            <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F59E0B] text-white text-sm font-medium cursor-pointer">
              <Plus className="w-4 h-4" /> Ghi nhật ký
            </button>
          )}
        </div>

        <div className="space-y-3">
          {rows.length === 0 ? (
            <p className="text-sm text-slate-400 py-8 text-center">Chưa có bản ghi nhật ký công tác.</p>
          ) : rows.map((d) => (
            <article key={d.id} className="p-4 rounded-lg border border-slate-200 bg-white space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                <span className="font-semibold text-[#243247]">{d.date}</span>
                <span>{d.campusId === 'ALL' ? 'Cả 3 điểm trường' : state.campuses.find((c) => c.id === d.campusId)?.name} · {d.createdBy}</span>
              </div>
              <p className="text-sm font-medium text-[#243247] leading-relaxed">{d.content}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1 pt-1 text-xs text-slate-600">
                <div><strong>Kết quả:</strong> {d.result || '—'}</div>
                <div><strong>Công việc tiếp theo:</strong> {d.nextStep || '—'}</div>
                {d.issues && <div><strong>Vấn đề phát sinh:</strong> {d.issues}</div>}
                {d.resolution && <div><strong>Hướng xử lý:</strong> {d.resolution}</div>}
              </div>
            </article>
          ))}
        </div>
      </div>

      <Modal open={modalOpen} title="Ghi nhật ký công tác mới" onClose={() => setModalOpen(false)} maxWidthClass="max-w-xl">
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm" />
            <select value={form.campusId} onChange={(e) => setForm({ ...form, campusId: e.target.value as CampusId | 'ALL' })} className="h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="ALL">Cả 3 điểm trường</option>
              {state.campuses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <textarea rows={3} placeholder="Nội dung công việc *" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
          <input placeholder="Kết quả đạt được" value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <input placeholder="Vấn đề phát sinh (nếu có)" value={form.issues} onChange={(e) => setForm({ ...form, issues: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <input placeholder="Hướng xử lý" value={form.resolution} onChange={(e) => setForm({ ...form, resolution: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <input placeholder="Công việc tiếp theo" value={form.nextStep} onChange={(e) => setForm({ ...form, nextStep: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={() => {
            if (!form.content.trim()) return onNotify('error', 'Nhập nội dung công việc.');
            onUpdateState((prev) => ({ ...prev, workDiary: [{ ...form, id: generateId('WD') }, ...prev.workDiary] }), 'Nhật ký', 'CREATE_DIARY', form.date);
            setModalOpen(false);
            onNotify('success', 'Đã lưu nhật ký công tác.');
          }} className="px-4 py-2 rounded-lg bg-[#F59E0B] text-white text-sm font-medium cursor-pointer">Lưu</button>
        </div>
      </Modal>
    </div>
  );
};

/* ==================== 5. QUẢN LÝ HOẠT ĐỘNG ==================== */
export const ActivitiesView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Activity | null>(null);
  const [form, setForm] = useState<Omit<Activity, 'id' | 'code'>>({
    academicYear: currentYear,
    name: '',
    theme: '',
    date: new Date().toISOString().slice(0, 10),
    campusId: 'ALL',
    objective: '',
    content: '',
    participants: '',
    owner: 'Tổng phụ trách Đội',
    result: '',
    teamIds: [],
    status: 'Dự kiến',
  });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.activities
      .filter((a) => a.academicYear === currentYear)
      .filter((a) => !q || a.name.toLowerCase().includes(q) || a.code.toLowerCase().includes(q) || a.theme.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [state.activities, currentYear, search]);

  const handleSave = () => {
    if (!form.name.trim()) return onNotify('error', 'Vui lòng nhập tên hoạt động.');
    if (editing) {
      onUpdateState((prev) => ({ ...prev, activities: prev.activities.map((a) => (a.id === editing.id ? { ...form, id: editing.id, code: editing.code } : a)) }), 'Hoạt động', 'UPDATE_ACTIVITY', editing.code);
    } else {
      const seq = String(state.activities.length + 1).padStart(3, '0');
      const code = `HD-${currentYear.slice(2, 4)}${currentYear.slice(-2)}-${seq}`;
      onUpdateState((prev) => ({ ...prev, activities: [{ ...form, id: generateId('ACT'), code }, ...prev.activities] }), 'Hoạt động', 'CREATE_ACTIVITY', `${code}: ${form.name}`);
    }
    setModalOpen(false);
    onNotify('success', 'Đã lưu hoạt động (một mã duy nhất dùng chung cho mọi báo cáo).');
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm mã HD, tên hoạt động..." className="h-9 pl-9 pr-3 w-64 rounded-lg border border-slate-200 text-sm" />
          </div>
          {perms.canEditUnionData && (
            <button type="button" onClick={() => {
              setEditing(null);
              setForm({ academicYear: currentYear, name: '', theme: '', date: new Date().toISOString().slice(0, 10), campusId: 'ALL', objective: '', content: '', participants: '', owner: 'Tổng phụ trách Đội', result: '', teamIds: state.teams.map((t) => t.id), status: 'Dự kiến' });
              setModalOpen(true);
            }} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F59E0B] text-white text-sm font-medium cursor-pointer">
              <Plus className="w-4 h-4" /> Thêm hoạt động
            </button>
          )}
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-sm text-left min-w-[820px]">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-3">Mã HD</th>
                <th className="px-3.5 py-3">Tên hoạt động</th>
                <th className="px-3.5 py-3">Chủ đề</th>
                <th className="px-3.5 py-3">Thời gian</th>
                <th className="px-3.5 py-3">Địa điểm</th>
                <th className="px-3.5 py-3">Trạng thái</th>
                {perms.canEditUnionData && <th className="px-3.5 py-3 text-right">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400">Chưa có dữ liệu hoạt động.</td></tr>
              ) : rows.map((a) => (
                <tr key={a.id} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-2.5 font-mono text-xs text-amber-700 whitespace-nowrap">{a.code}</td>
                  <td className="px-3.5 py-2.5 font-medium text-[#243247]">{a.name}</td>
                  <td className="px-3.5 py-2.5 text-slate-600 text-xs">{a.theme}</td>
                  <td className="px-3.5 py-2.5 text-xs text-slate-500 tabular-nums whitespace-nowrap">{a.date}</td>
                  <td className="px-3.5 py-2.5 text-xs text-slate-600 whitespace-nowrap">
                    {a.campusId === 'ALL' ? 'Cả 3 điểm trường' : state.campuses.find((c) => c.id === a.campusId)?.shortName}
                  </td>
                  <td className={`px-3.5 py-2.5 text-xs font-medium whitespace-nowrap ${a.status === 'Đã thực hiện' ? 'text-emerald-700' : a.status === 'Đang triển khai' ? 'text-amber-700' : 'text-slate-500'}`}>{a.status}</td>
                  {perms.canEditUnionData && (
                    <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                      <button type="button" onClick={() => { setEditing(a); setForm({ ...a }); setModalOpen(true); }} className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setDeleteTarget(a)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title={editing ? `Cập nhật ${editing.code}` : 'Tạo hoạt động mới (mã tự động duy nhất)'} onClose={() => setModalOpen(false)} maxWidthClass="max-w-2xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Tên hoạt động *</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Chủ đề</label>
            <input value={form.theme} onChange={(e) => setForm({ ...form, theme: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Ngày tổ chức</label>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Địa điểm</label>
            <select value={form.campusId} onChange={(e) => setForm({ ...form, campusId: e.target.value as CampusId | 'ALL' })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="ALL">Cả 3 điểm trường</option>
              {state.campuses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Trạng thái</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Activity['status'] })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="Dự kiến">Dự kiến</option>
              <option value="Đang triển khai">Đang triển khai</option>
              <option value="Đã thực hiện">Đã thực hiện</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Mục tiêu & Nội dung</label>
            <textarea rows={2} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Kết quả</label>
            <input value={form.result} onChange={(e) => setForm({ ...form, result: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={handleSave} className="px-4 py-2 rounded-lg bg-[#F59E0B] text-white text-sm font-medium cursor-pointer">Lưu hoạt động</button>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        danger
        title="Xóa hoạt động?"
        description={`Xác nhận xóa "${deleteTarget?.name}". Minh chứng liên kết với mã ${deleteTarget?.code} nên được kiểm tra lại.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          onUpdateState((prev) => ({ ...prev, activities: prev.activities.filter((a) => a.id !== deleteTarget.id) }), 'Hoạt động', 'DELETE_ACTIVITY', deleteTarget.code);
          setDeleteTarget(null);
          onNotify('success', 'Đã xóa hoạt động.');
        }}
      />
    </div>
  );
};

/* ==================== 6. LỊCH CÔNG TÁC TỔNG HỢP ==================== */
export const ScheduleView: React.FC<BaseProps> = ({ state, currentYear }) => {
  const combined = useMemo(() => {
    const items: { id: string; date: string; type: string; title: string; campus: string; status: string }[] = [];
    state.activities
      .filter((a) => a.academicYear === currentYear)
      .forEach((a) => items.push({ id: a.id, date: a.date, type: 'Hoạt động', title: `${a.code} — ${a.name}`, campus: a.campusId === 'ALL' ? '3 điểm trường' : state.campuses.find((c) => c.id === a.campusId)?.shortName || '', status: a.status }));
    state.tasks
      .filter((t) => t.academicYear === currentYear)
      .forEach((t) => items.push({ id: t.id, date: t.dueDate, type: 'Nhiệm vụ', title: t.title, campus: t.campusId === 'ALL' ? '3 điểm trường' : state.campuses.find((c) => c.id === t.campusId)?.shortName || '', status: t.status }));
    return items.sort((a, b) => a.date.localeCompare(b.date));
  }, [state.activities, state.tasks, state.campuses, currentYear]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <CalendarDays className="w-5 h-5 text-[#F59E0B]" />
        <div>
          <h2 className="text-base font-semibold text-[#243247]">Lịch công tác tổng hợp ({currentYear})</h2>
          <p className="text-xs text-slate-500">Tự động liên kết từ Hoạt động và Nhiệm vụ (không nhập lặp)</p>
        </div>
      </div>
      {combined.length === 0 ? (
        <p className="text-sm text-slate-400 py-8 text-center">Chưa có dữ liệu lịch công tác.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {combined.map((item) => (
            <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs text-slate-500 w-24 shrink-0 tabular-nums">{item.date}</span>
                {item.type === 'Hoạt động' ? <Flag className="w-4 h-4 text-[#F59E0B] shrink-0" /> : <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" />}
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#243247] truncate">{item.title}</div>
                  <div className="text-xs text-slate-500">{item.type} · {item.campus}</div>
                </div>
              </div>
              <span className="text-xs font-medium text-slate-600 whitespace-nowrap">{item.status}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
