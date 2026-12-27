import React, { useMemo, useState, useRef } from 'react';
import {
  Plus,
  Search,
  Download,
  Upload,
  Pencil,
  Trash2,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react';
import {
  AppState,
  CampusId,
  CongressRecord,
  SchoolInfo,
  Student,
  Team,
  TeamLeader,
  UserRole,
} from '../types';
import { ConfirmModal, Modal } from '../components/ConfirmModal';
import { exportRowsToExcel, generateId, parseExcelFile } from '../utils/exporters';
import { getPermissions } from '../utils/permissions';

interface BaseProps {
  state: AppState;
  currentYear: string;
  currentRole: UserRole;
  onUpdateState: (updater: (prev: AppState) => AppState, logModule: string, logAction: string, logDetail: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

/* ==================== 1. THÔNG TIN LIÊN ĐỘI ==================== */
export const SchoolInfoView: React.FC<BaseProps> = ({ state, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [form, setForm] = useState<SchoolInfo>(state.schoolInfo);
  const [editing, setEditing] = useState(false);

  const save = () => {
    onUpdateState(
      (prev) => ({ ...prev, schoolInfo: form }),
      'Thông tin Liên đội',
      'UPDATE_SCHOOL_INFO',
      `Cập nhật thông tin ${form.unionName}`
    );
    setEditing(false);
    onNotify('success', 'Đã lưu thông tin Liên đội.');
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-semibold text-[#243247]">{state.schoolInfo.unionName}</h2>
            <p className="text-xs text-slate-500 mt-0.5">Quản lý thống nhất 3 điểm trường theo mô hình một Liên đội</p>
          </div>
          {perms.canEditUnionData && !editing && (
            <button
              type="button"
              onClick={() => { setForm(state.schoolInfo); setEditing(true); }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
            >
              <Pencil className="w-4 h-4" /> Chỉnh sửa
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-5">
          {[
            { key: 'unionName', label: 'Tên Liên đội' },
            { key: 'schoolName', label: 'Tên trường' },
            { key: 'councilParent', label: 'Hội đồng Đội cấp trên' },
            { key: 'tptName', label: 'Giáo viên Tổng phụ trách' },
            { key: 'principalName', label: 'Hiệu trưởng' },
            { key: 'email', label: 'Email liên hệ' },
            { key: 'phone', label: 'Số điện thoại' },
            { key: 'address', label: 'Địa chỉ' },
          ].map((f) => (
            <div key={f.key}>
              <label className="block text-xs font-medium text-slate-500 mb-1">{f.label}</label>
              {editing ? (
                <input
                  type="text"
                  value={form[f.key as keyof SchoolInfo]}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              ) : (
                <div className="text-sm font-medium text-[#243247] py-1">
                  {state.schoolInfo[f.key as keyof SchoolInfo] || 'Chưa cập nhật'}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-4">
          <label className="block text-xs font-medium text-slate-500 mb-1">Ghi chú mô hình tổ chức</label>
          {editing ? (
            <textarea
              rows={3}
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              className="w-full p-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
          ) : (
            <p className="text-sm text-slate-700 leading-relaxed">{state.schoolInfo.note}</p>
          )}
        </div>

        {editing && (
          <div className="mt-5 pt-4 border-t border-slate-100 flex justify-end gap-2">
            <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm text-slate-700 cursor-pointer">Hủy</button>
            <button type="button" onClick={save} className="px-4 py-2 rounded-lg bg-[#2563EB] text-white text-sm font-medium cursor-pointer">Lưu thông tin</button>
          </div>
        )}
      </div>

      {/* 3 Campuses overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {state.campuses.map((c) => {
          const teamsHere = state.teams.filter((t) => t.campusId === c.id);
          const membersHere = teamsHere.reduce((s, t) => s + t.memberCount, 0);
          return (
            <div key={c.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[#243247]">{c.name}</h3>
                <span className="font-mono text-xs text-slate-500">{c.code}</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{c.address}</p>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-600 tabular-nums">{teamsHere.length} Chi đội</span>
                <span className="text-slate-600 tabular-nums">{membersHere} đội viên (mẫu)</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ==================== 2. QUẢN LÝ CHI ĐỘI ==================== */
export const TeamsView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [search, setSearch] = useState('');
  const [campusFilter, setCampusFilter] = useState<CampusId | 'ALL'>('ALL');
  const [gradeFilter, setGradeFilter] = useState<string>('ALL');
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Team | null>(null);

  const [form, setForm] = useState<Omit<Team, 'id'>>({
    code: '',
    name: '',
    grade: 6,
    className: '',
    campusId: 'MAIN',
    homeroomTeacher: '',
    teamLeaderName: '',
    memberCount: 35,
    status: 'Hoạt động',
    academicYear: currentYear,
  });

  const filtered = useMemo(() => {
    return state.teams
      .filter((t) => t.academicYear === currentYear)
      .filter((t) => campusFilter === 'ALL' || t.campusId === campusFilter)
      .filter((t) => gradeFilter === 'ALL' || String(t.grade) === gradeFilter)
      .filter((t) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return (
          t.code.toLowerCase().includes(q) ||
          t.name.toLowerCase().includes(q) ||
          t.homeroomTeacher.toLowerCase().includes(q) ||
          t.teamLeaderName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => (sortAsc ? a.code.localeCompare(b.code) : b.code.localeCompare(a.code)));
  }, [state.teams, currentYear, campusFilter, gradeFilter, search, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openAdd = () => {
    setEditingTeam(null);
    setForm({
      code: '',
      name: '',
      grade: 6,
      className: '',
      campusId: 'MAIN',
      homeroomTeacher: '',
      teamLeaderName: '',
      memberCount: 35,
      status: 'Hoạt động',
      academicYear: currentYear,
    });
    setModalOpen(true);
  };

  const openEdit = (t: Team) => {
    setEditingTeam(t);
    setForm({ ...t });
    setModalOpen(true);
  };

  const handleSave = () => {
    if (!form.code.trim() || !form.name.trim()) {
      onNotify('error', 'Vui lòng nhập đầy đủ Mã Chi đội và Tên Chi đội.');
      return;
    }
    const dup = state.teams.find(
      (t) =>
        t.academicYear === form.academicYear &&
        t.code.toLowerCase() === form.code.trim().toLowerCase() &&
        t.id !== editingTeam?.id
    );
    if (dup) {
      onNotify('error', `Mã Chi đội ${form.code} đã tồn tại trong năm học ${form.academicYear}.`);
      return;
    }

    if (editingTeam) {
      onUpdateState(
        (prev) => ({
          ...prev,
          teams: prev.teams.map((t) => (t.id === editingTeam.id ? { ...form, id: editingTeam.id } : t)),
        }),
        'Chi đội',
        'UPDATE_TEAM',
        `Cập nhật ${form.name}`
      );
      onNotify('success', `Đã cập nhật ${form.name}.`);
    } else {
      const newTeam: Team = { ...form, id: `T-${form.code.trim().toUpperCase()}-${Date.now().toString(36).slice(-3)}` };
      onUpdateState(
        (prev) => ({ ...prev, teams: [...prev.teams, newTeam] }),
        'Chi đội',
        'CREATE_TEAM',
        `Thêm mới ${newTeam.name}`
      );
      onNotify('success', `Đã thêm ${newTeam.name}.`);
    }
    setModalOpen(false);
  };

  const handleExport = () => {
    exportRowsToExcel(
      filtered.map((t) => ({
        'Mã Chi đội': t.code,
        'Tên Chi đội': t.name,
        'Khối': t.grade,
        'Lớp': t.className,
        'Điểm trường': state.campuses.find((c) => c.id === t.campusId)?.name || t.campusId,
        'GVCN': t.homeroomTeacher,
        'Chi đội trưởng': t.teamLeaderName,
        'Số đội viên': t.memberCount,
        'Trạng thái': t.status,
        'Năm học': t.academicYear,
      })),
      'Chi_doi',
      `Danh_sach_Chi_doi_${currentYear}.xlsx`
    );
    onNotify('success', 'Đã xuất file Excel danh sách Chi đội.');
  };

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Tìm mã, tên Chi đội, GVCN..."
                className="h-9 pl-9 pr-3 w-64 max-w-full rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500"
              />
            </div>
            <select
              value={campusFilter}
              onChange={(e) => { setCampusFilter(e.target.value as CampusId | 'ALL'); setPage(1); }}
              className="h-9 px-2.5 rounded-lg border border-slate-200 text-sm bg-white cursor-pointer"
            >
              <option value="ALL">Tất cả điểm trường</option>
              {state.campuses.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <select
              value={gradeFilter}
              onChange={(e) => { setGradeFilter(e.target.value); setPage(1); }}
              className="h-9 px-2.5 rounded-lg border border-slate-200 text-sm bg-white cursor-pointer"
            >
              <option value="ALL">Tất cả khối</option>
              <option value="6">Khối 6</option>
              <option value="7">Khối 7</option>
              <option value="8">Khối 8</option>
              <option value="9">Khối 9</option>
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-[#243247] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 text-[#0D9488]" /> Xuất Excel
            </button>
            {perms.canEditTeams && (
              <button
                type="button"
                onClick={openAdd}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D9488] hover:bg-teal-700 text-white text-sm font-medium cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" /> Thêm Chi đội
              </button>
            )}
          </div>
        </div>

        {/* Summary strip */}
        <div className="text-xs text-slate-500 mb-3 tabular-nums">
          Hiển thị {filtered.length} Chi đội · Tổng {filtered.reduce((s, t) => s + t.memberCount, 0)} đội viên (theo sĩ số Chi đội)
        </div>

        {/* Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-sm text-left min-w-[780px]">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-3">
                  <button type="button" onClick={() => setSortAsc((v) => !v)} className="inline-flex items-center gap-1 cursor-pointer">
                    Mã <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="px-3.5 py-3">Tên Chi đội</th>
                <th className="px-3.5 py-3">Khối</th>
                <th className="px-3.5 py-3">Điểm trường</th>
                <th className="px-3.5 py-3">Giáo viên chủ nhiệm</th>
                <th className="px-3.5 py-3">Chi đội trưởng</th>
                <th className="px-3.5 py-3 text-right">Sĩ số</th>
                <th className="px-3.5 py-3">Trạng thái</th>
                {perms.canEditTeams && <th className="px-3.5 py-3 text-right">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paged.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400">
                    Chưa có dữ liệu Chi đội phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                paged.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-3.5 py-2.5 font-mono text-xs font-semibold text-[#0D9488]">{t.code}</td>
                    <td className="px-3.5 py-2.5 font-medium text-[#243247]">{t.name}</td>
                    <td className="px-3.5 py-2.5 tabular-nums text-slate-600">{t.grade}</td>
                    <td className="px-3.5 py-2.5 text-slate-600">
                      {state.campuses.find((c) => c.id === t.campusId)?.name || t.campusId}
                    </td>
                    <td className="px-3.5 py-2.5 text-slate-700">{t.homeroomTeacher}</td>
                    <td className="px-3.5 py-2.5 text-slate-600">{t.teamLeaderName}</td>
                    <td className="px-3.5 py-2.5 text-right font-medium tabular-nums">{t.memberCount}</td>
                    <td className="px-3.5 py-2.5 text-xs text-emerald-700 font-medium">{t.status}</td>
                    {perms.canEditTeams && (
                      <td className="px-3.5 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => openEdit(t)} className="p-1.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer" title="Sửa">
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {perms.canDeleteRecords && (
                            <button type="button" onClick={() => setDeleteTarget(t)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600 cursor-pointer" title="Xóa">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <span className="tabular-nums">Trang {page} / {totalPages}</span>
          <div className="flex items-center gap-1">
            <button type="button" disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="p-1.5 rounded border border-slate-200 disabled:opacity-40 cursor-pointer">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button type="button" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="p-1.5 rounded border border-slate-200 disabled:opacity-40 cursor-pointer">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Add/Edit Modal */}
      <Modal open={modalOpen} title={editingTeam ? 'Cập nhật Chi đội' : 'Thêm Chi đội mới'} onClose={() => setModalOpen(false)} maxWidthClass="max-w-xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Mã Chi đội *</label>
            <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value, className: e.target.value })} placeholder="VD: 6A3" className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Tên Chi đội *</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="VD: Chi đội 6A3" className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Khối</label>
            <select value={form.grade} onChange={(e) => setForm({ ...form, grade: Number(e.target.value) as 6 | 7 | 8 | 9 })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              <option value={6}>Khối 6</option>
              <option value={7}>Khối 7</option>
              <option value={8}>Khối 8</option>
              <option value={9}>Khối 9</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Điểm trường</label>
            <select value={form.campusId} onChange={(e) => setForm({ ...form, campusId: e.target.value as CampusId })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              {state.campuses.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Giáo viên chủ nhiệm</label>
            <input value={form.homeroomTeacher} onChange={(e) => setForm({ ...form, homeroomTeacher: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Chi đội trưởng</label>
            <input value={form.teamLeaderName} onChange={(e) => setForm({ ...form, teamLeaderName: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Số lượng đội viên</label>
            <input type="number" min={0} value={form.memberCount} onChange={(e) => setForm({ ...form, memberCount: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Năm học</label>
            <select value={form.academicYear} onChange={(e) => setForm({ ...form, academicYear: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              {state.academicYears.map((y) => (
                <option key={y.id} value={y.label}>{y.label}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={handleSave} className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-sm font-medium cursor-pointer">Lưu Chi đội</button>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        danger
        title="Xóa Chi đội?"
        description={`Bạn sắp xóa "${deleteTarget?.name}". Hãy kiểm tra kỹ các dữ liệu đội viên và điểm thi đua liên quan trước khi xác nhận.`}
        confirmLabel="Xóa"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          onUpdateState(
            (prev) => ({ ...prev, teams: prev.teams.filter((t) => t.id !== deleteTarget.id) }),
            'Chi đội',
            'DELETE_TEAM',
            `Xóa ${deleteTarget.name}`
          );
          setDeleteTarget(null);
          onNotify('success', 'Đã xóa Chi đội.');
        }}
      />
    </div>
  );
};

/* ==================== 3. QUẢN LÝ ĐỘI VIÊN ==================== */
export const StudentsView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [search, setSearch] = useState('');
  const [teamFilter, setTeamFilter] = useState('ALL');
  const [campusFilter, setCampusFilter] = useState<CampusId | 'ALL'>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState<Omit<Student, 'id'>>({
    studentCode: '',
    fullName: '',
    className: '6A1',
    teamId: 'T-6A1',
    campusId: 'MAIN',
    admissionDate: '',
    status: 'Đội viên',
    trainingResult: 'Đang rèn luyện',
    academicYear: currentYear,
  });

  const filtered = useMemo(() => {
    return state.students
      .filter((s) => s.academicYear === currentYear)
      .filter((s) => campusFilter === 'ALL' || s.campusId === campusFilter)
      .filter((s) => teamFilter === 'ALL' || s.teamId === teamFilter)
      .filter((s) => {
        const q = search.trim().toLowerCase();
        if (!q) return true;
        return s.fullName.toLowerCase().includes(q) || s.studentCode.toLowerCase().includes(q) || s.className.toLowerCase().includes(q);
      });
  }, [state.students, currentYear, campusFilter, teamFilter, search]);

  const handleImportExcel = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const rows = await parseExcelFile(file);
      if (rows.length === 0) {
        onNotify('error', 'Tệp Excel không có dữ liệu.');
        return;
      }
      const imported: Student[] = rows
        .map((r, i): Student | null => {
          const fullName = String(r['Họ tên'] || r['Ho ten'] || r['fullName'] || '').trim();
          if (!fullName) return null;
          const className = String(r['Lớp'] || r['Lop'] || r['className'] || '6A1').trim();
          const team = state.teams.find((t) => t.code.toLowerCase() === className.toLowerCase());
          return {
            id: generateId('ST'),
            studentCode: String(r['Mã HS'] || r['Ma HS'] || r['studentCode'] || `HS-IMP-${i + 1}`).trim(),
            fullName,
            className,
            teamId: team?.id || state.teams[0]?.id || 'T-6A1',
            campusId: team?.campusId || 'MAIN',
            admissionDate: String(r['Ngày kết nạp'] || r['admissionDate'] || ''),
            status: 'Đội viên',
            trainingResult: String(r['Kết quả rèn luyện'] || 'Đang rèn luyện'),
            academicYear: currentYear,
          };
        })
        .filter((x): x is Student => x !== null);
      if (imported.length === 0) {
        onNotify('error', 'Không tìm thấy cột "Họ tên" hợp lệ trong file Excel.');
        return;
      }
      onUpdateState(
        (prev) => ({ ...prev, students: [...prev.students, ...imported] }),
        'Đội viên',
        'IMPORT_EXCEL',
        `Nhập ${imported.length} đội viên từ tệp ${file.name}`
      );
      onNotify('success', `Đã nhập thành công ${imported.length} đội viên từ Excel.`);
    } catch {
      onNotify('error', 'Lỗi đọc file Excel. Vui lòng kiểm tra định dạng .xlsx / .xls.');
    }
    e.target.value = '';
  };

  const handleSave = () => {
    if (!form.fullName.trim() || !form.studentCode.trim()) {
      onNotify('error', 'Vui lòng nhập Mã học sinh và Họ tên.');
      return;
    }
    const team = state.teams.find((t) => t.id === form.teamId);
    const rec = {
      ...form,
      className: team?.className || form.className,
      campusId: team?.campusId || form.campusId,
    };
    if (editing) {
      onUpdateState(
        (prev) => ({ ...prev, students: prev.students.map((s) => (s.id === editing.id ? { ...rec, id: editing.id } : s)) }),
        'Đội viên',
        'UPDATE_STUDENT',
        `Cập nhật ${rec.fullName}`
      );
    } else {
      onUpdateState(
        (prev) => ({ ...prev, students: [...prev.students, { ...rec, id: generateId('ST') }] }),
        'Đội viên',
        'CREATE_STUDENT',
        `Thêm đội viên ${rec.fullName}`
      );
    }
    setModalOpen(false);
    onNotify('success', 'Đã lưu thông tin đội viên.');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-teal-50/70 border border-teal-100 text-xs text-slate-700">
        <Info className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          Theo Hướng dẫn 283-HD/HĐĐTW, ưu tiên khai thác dữ liệu học sinh tối thiểu từ nguồn dùng chung của nhà trường (hỗ trợ nhập file Excel khi chưa kết nối trực tiếp). Không lưu thông tin cá nhân nhạy cảm không cần thiết và không công khai danh sách học sinh.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm họ tên, mã HS..." className="h-9 pl-9 pr-3 w-56 rounded-lg border border-slate-200 text-sm" />
            </div>
            <select value={campusFilter} onChange={(e) => setCampusFilter(e.target.value as CampusId | 'ALL')} className="h-9 px-2.5 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="ALL">Tất cả điểm trường</option>
              {state.campuses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)} className="h-9 px-2.5 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="ALL">Tất cả Chi đội</option>
              {state.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={handleImportExcel} />
            {perms.canEditTeams && (
              <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium cursor-pointer">
                <Upload className="w-4 h-4 text-[#0D9488]" /> Nhập Excel
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                exportRowsToExcel(
                  filtered.map((s) => ({
                    'Mã HS': s.studentCode,
                    'Họ tên': s.fullName,
                    'Lớp': s.className,
                    'Điểm trường': state.campuses.find((c) => c.id === s.campusId)?.name || s.campusId,
                    'Ngày kết nạp': s.admissionDate,
                    'Trạng thái': s.status,
                    'Kết quả rèn luyện': s.trainingResult,
                  })),
                  'Doi_vien',
                  `Danh_sach_doi_vien_${currentYear}.xlsx`
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-sm font-medium cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#0D9488]" /> Xuất Excel
            </button>
            {perms.canEditTeams && (
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setForm({ studentCode: '', fullName: '', className: '6A1', teamId: state.teams[0]?.id || 'T-6A1', campusId: 'MAIN', admissionDate: '', status: 'Đội viên', trainingResult: 'Đang rèn luyện', academicYear: currentYear });
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D9488] hover:bg-teal-700 text-white text-sm font-medium cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Thêm đội viên
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-sm text-left min-w-[740px]">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-3">Mã HS</th>
                <th className="px-3.5 py-3">Họ tên</th>
                <th className="px-3.5 py-3">Chi đội</th>
                <th className="px-3.5 py-3">Điểm trường</th>
                <th className="px-3.5 py-3">Ngày kết nạp</th>
                <th className="px-3.5 py-3">Trạng thái</th>
                <th className="px-3.5 py-3">Rèn luyện</th>
                {perms.canEditTeams && <th className="px-3.5 py-3 text-right">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-400">Chưa có dữ liệu đội viên.</td></tr>
              ) : (
                filtered.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-3.5 py-2.5 font-mono text-xs text-slate-600">{s.studentCode}</td>
                    <td className="px-3.5 py-2.5 font-medium text-[#243247]">{s.fullName}</td>
                    <td className="px-3.5 py-2.5 text-slate-600">{s.className}</td>
                    <td className="px-3.5 py-2.5 text-slate-600">{state.campuses.find((c) => c.id === s.campusId)?.shortName || s.campusId}</td>
                    <td className="px-3.5 py-2.5 text-slate-500 tabular-nums">{s.admissionDate || '—'}</td>
                    <td className="px-3.5 py-2.5 text-xs font-medium text-teal-700">{s.status}</td>
                    <td className="px-3.5 py-2.5 text-xs text-slate-600">{s.trainingResult}</td>
                    {perms.canEditTeams && (
                      <td className="px-3.5 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => { setEditing(s); setForm({ ...s }); setModalOpen(true); }} className="p-1.5 rounded hover:bg-slate-100 cursor-pointer"><Pencil className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => setDeleteTarget(s)} className="p-1.5 rounded hover:bg-rose-50 text-rose-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title={editing ? 'Cập nhật đội viên' : 'Thêm đội viên / kết nạp'} onClose={() => setModalOpen(false)} maxWidthClass="max-w-lg">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Mã HS / Mã đội viên *</label>
            <input value={form.studentCode} onChange={(e) => setForm({ ...form, studentCode: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Họ tên *</label>
            <input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Chi đội</label>
            <select value={form.teamId} onChange={(e) => setForm({ ...form, teamId: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              {state.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Ngày kết nạp</label>
            <input type="date" value={form.admissionDate} onChange={(e) => setForm({ ...form, admissionDate: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Trạng thái đội viên</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Student['status'] })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="Đội viên">Đội viên</option>
              <option value="Chưa kết nạp">Chưa kết nạp</option>
              <option value="Trưởng thành Đội">Trưởng thành Đội</option>
              <option value="Chuyển sinh hoạt">Chuyển sinh hoạt</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Kết quả rèn luyện</label>
            <input value={form.trainingResult} onChange={(e) => setForm({ ...form, trainingResult: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={handleSave} className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-sm font-medium cursor-pointer">Lưu</button>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        danger
        title="Xóa bản ghi đội viên?"
        description={`Xác nhận xóa "${deleteTarget?.fullName}" khỏi danh sách hiện tại.`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          onUpdateState((prev) => ({ ...prev, students: prev.students.filter((s) => s.id !== deleteTarget.id) }), 'Đội viên', 'DELETE_STUDENT', `Xóa ${deleteTarget.fullName}`);
          setDeleteTarget(null);
          onNotify('success', 'Đã xóa bản ghi.');
        }}
      />
    </div>
  );
};

/* ==================== 4. BAN CHỈ HUY LIÊN ĐỘI ==================== */
export const LeadersView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<Omit<TeamLeader, 'id'>>({
    fullName: '',
    position: 'Ủy viên BCH Liên đội',
    teamId: state.teams[0]?.id || 'T-6A1',
    campusId: 'MAIN',
    responsibility: '',
    term: currentYear,
    status: 'Đang nhiệm kỳ',
    academicYear: currentYear,
  });
  const rows = state.leaders.filter((l) => l.academicYear === currentYear);

  return (
    <div className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-base font-semibold text-[#243247]">Ban Chỉ huy Liên đội ({currentYear})</h2>
            <p className="text-xs text-slate-500 mt-0.5">Một Ban Chỉ huy Liên đội thống nhất toàn trường — không lập BCH Liên đội riêng tại điểm trường lẻ.</p>
          </div>
          {perms.canEditUnionData && (
            <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0D9488] text-white text-sm font-medium cursor-pointer">
              <Plus className="w-4 h-4" /> Thêm thành viên
            </button>
          )}
        </div>
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-sm text-left min-w-[700px]">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3.5 py-3">Họ tên</th>
                <th className="px-3.5 py-3">Chức vụ</th>
                <th className="px-3.5 py-3">Chi đội</th>
                <th className="px-3.5 py-3">Điểm trường</th>
                <th className="px-3.5 py-3">Nhiệm vụ phân công</th>
                <th className="px-3.5 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.length === 0 ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Chưa có dữ liệu Ban Chỉ huy.</td></tr>
              ) : rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50/70">
                  <td className="px-3.5 py-2.5 font-medium text-[#243247]">{r.fullName}</td>
                  <td className="px-3.5 py-2.5 text-teal-700 font-medium">{r.position}</td>
                  <td className="px-3.5 py-2.5">{state.teams.find((t) => t.id === r.teamId)?.code || r.teamId}</td>
                  <td className="px-3.5 py-2.5 text-slate-600">{state.campuses.find((c) => c.id === r.campusId)?.shortName}</td>
                  <td className="px-3.5 py-2.5 text-slate-600">{r.responsibility}</td>
                  <td className="px-3.5 py-2.5 text-xs text-slate-600">{r.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} title="Thêm thành viên Ban Chỉ huy Liên đội" onClose={() => setModalOpen(false)} maxWidthClass="max-w-lg">
        <div className="space-y-3">
          <input placeholder="Họ và tên *" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <input placeholder="Chức vụ (Liên đội trưởng/phó/Ủy viên)" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
          <select value={form.teamId} onChange={(e) => { const t = state.teams.find((x) => x.id === e.target.value); setForm({ ...form, teamId: e.target.value, campusId: t?.campusId || 'MAIN' }); }} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
            {state.teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
          <textarea rows={2} placeholder="Nhiệm vụ phân công" value={form.responsibility} onChange={(e) => setForm({ ...form, responsibility: e.target.value })} className="w-full p-3 rounded-lg border border-slate-200 text-sm" />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={() => {
            if (!form.fullName.trim()) return onNotify('error', 'Vui lòng nhập họ tên.');
            onUpdateState((prev) => ({ ...prev, leaders: [...prev.leaders, { ...form, id: generateId('LD') }] }), 'BCH Liên đội', 'CREATE_LEADER', `Thêm ${form.fullName}`);
            setModalOpen(false);
            onNotify('success', 'Đã thêm thành viên BCH Liên đội.');
          }} className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-sm font-medium cursor-pointer">Lưu</button>
        </div>
      </Modal>
    </div>
  );
};

/* ==================== 5. ĐẠI HỘI LIÊN ĐỘI ==================== */
export const CongressView: React.FC<BaseProps> = ({ state, currentYear, currentRole, onUpdateState, onNotify }) => {
  const perms = getPermissions(currentRole);
  const record = state.congressRecords.find((c) => c.academicYear === currentYear);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<CongressRecord>(
    record || {
      id: generateId('CG'),
      academicYear: currentYear,
      title: `Đại hội Liên đội nhiệm kỳ ${currentYear}`,
      dateTime: '',
      location: '',
      delegateCount: 0,
      agenda: '',
      minutesRef: '',
      resolutionSummary: '',
      electionResult: '',
      recognitionDecision: '',
      followUpItems: '',
      status: 'Đang chuẩn bị',
    }
  );

  const save = () => {
    onUpdateState(
      (prev) => {
        const exists = prev.congressRecords.some((c) => c.id === form.id);
        return {
          ...prev,
          congressRecords: exists
            ? prev.congressRecords.map((c) => (c.id === form.id ? form : c))
            : [...prev.congressRecords, form],
        };
      },
      'Đại hội Liên đội',
      'SAVE_CONGRESS',
      `Lưu thông tin ${form.title}`
    );
    setEditing(false);
    onNotify('success', 'Đã lưu hồ sơ Đại hội Liên đội.');
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div>
          <h2 className="text-lg font-semibold text-[#243247]">{record?.title || `Đại hội Liên đội năm học ${currentYear}`}</h2>
          <p className="text-xs text-slate-500 mt-0.5">Theo Hướng dẫn 269-HD/HĐĐTW ngày 11/09/2026</p>
        </div>
        {perms.canEditUnionData && !editing && (
          <button type="button" onClick={() => { if (record) setForm(record); setEditing(true); }} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0D9488] text-white text-sm font-medium cursor-pointer">
            <Pencil className="w-4 h-4" /> Cập nhật thông tin
          </button>
        )}
      </div>

      {!record && !editing ? (
        <p className="text-sm text-slate-400 py-8 text-center">Chưa có dữ liệu Đại hội cho năm học {currentYear}.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { k: 'dateTime', label: 'Thời gian tổ chức' },
            { k: 'location', label: 'Địa điểm' },
            { k: 'minutesRef', label: 'Tham chiếu biên bản' },
            { k: 'recognitionDecision', label: 'Quyết định công nhận BCH' },
          ].map((f) => (
            <div key={f.k}>
              <label className="block text-xs font-medium text-slate-500 mb-1">{f.label}</label>
              {editing ? (
                <input value={String(form[f.k as keyof CongressRecord] || '')} onChange={(e) => setForm({ ...form, [f.k]: e.target.value })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
              ) : (
                <div className="text-sm text-[#243247] font-medium">{String(record?.[f.k as keyof CongressRecord] || 'Chưa cập nhật')}</div>
              )}
            </div>
          ))}
          {[
            { k: 'agenda', label: 'Chương trình Đại hội' },
            { k: 'resolutionSummary', label: 'Nghị quyết Đại hội' },
            { k: 'electionResult', label: 'Kết quả bầu cử' },
            { k: 'followUpItems', label: 'Nội dung cần theo dõi sau Đại hội' },
          ].map((f) => (
            <div key={f.k} className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-500 mb-1">{f.label}</label>
              {editing ? (
                <textarea rows={2} value={String(form[f.k as keyof CongressRecord] || '')} onChange={(e) => setForm({ ...form, [f.k]: e.target.value })} className="w-full p-3 rounded-lg border border-slate-200 text-sm" />
              ) : (
                <p className="text-sm text-slate-700 leading-relaxed">{String(record?.[f.k as keyof CongressRecord] || 'Chưa cập nhật')}</p>
              )}
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div className="pt-4 border-t border-slate-100 flex justify-end gap-2">
          <button type="button" onClick={() => setEditing(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={save} className="px-4 py-2 rounded-lg bg-[#0D9488] text-white text-sm font-medium cursor-pointer">Lưu hồ sơ</button>
        </div>
      )}
    </div>
  );
};

/* ==================== 6. XÂY DỰNG TỔ CHỨC ĐỘI ==================== */
export const OrgBuildingView: React.FC<BaseProps> = ({ state, currentYear }) => {
  const teams = state.teams.filter((t) => t.academicYear === currentYear);
  const students = state.students.filter((s) => s.academicYear === currentYear);
  const admitted = students.filter((s) => s.status === 'Đội viên').length;
  const graduated = students.filter((s) => s.status === 'Trưởng thành Đội').length;
  const transferred = students.filter((s) => s.status === 'Chuyển sinh hoạt').length;
  const leadersCount = state.leaders.filter((l) => l.academicYear === currentYear).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Chi đội đang hoạt động', val: teams.length },
          { label: 'Ủy viên BCH Liên đội', val: leadersCount },
          { label: 'Đội viên (bản ghi chi tiết)', val: admitted },
          { label: 'Trưởng thành / Chuyển SH', val: `${graduated} / ${transferred}` },
        ].map((k) => (
          <div key={k.label} className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="text-xs font-medium text-slate-500">{k.label}</div>
            <div className="mt-2 text-2xl font-bold text-[#243247] tabular-nums">{k.val}</div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h3 className="text-base font-semibold text-[#243247]">Nguyên tắc củng cố tổ chức Đội (Năm học {currentYear})</h3>
        <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5 leading-relaxed">
          <li>Vận hành một Liên đội thống nhất trên cả 3 địa điểm: Điểm chính, Điểm trường 1, Điểm trường 2 (Hướng dẫn 269-HD/HĐĐTW).</li>
          <li>Không thành lập cấp trung gian giữa Chi đội và Liên đội; không lập Ban Chỉ huy Liên đội riêng tại điểm trường lẻ.</li>
          <li>Công tác kết nạp đội viên mới, xét trưởng thành Đội và chuyển sinh hoạt Đội thực hiện theo Quyết định 55-QĐ/HĐĐTW về Điều lệ Đội khóa X.</li>
          <li>Số liệu tự động liên kết từ phân hệ Quản lý Chi đội, Đội viên và Ban Chỉ huy Liên đội — không nhập lặp.</li>
        </ul>
      </div>
    </div>
  );
};
