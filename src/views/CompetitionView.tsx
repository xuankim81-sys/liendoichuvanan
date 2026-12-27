import React, { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  Printer,
  Lock,
  Unlock,
  History,
  Pencil,
  Search,
  Settings2,
  Info,
} from 'lucide-react';
import {
  AppState,
  CampusId,
  CompetitionConfig,
  CompetitionHistoryEntry,
  CompetitionScore,
  UserRole,
} from '../types';
import { ConfirmModal, Modal } from '../components/ConfirmModal';
import {
  calcFinalScore,
  exportHtmlToWord,
  exportRowsToExcel,
  formatDateTimeNow,
  generateId,
} from '../utils/exporters';
import { getPermissions, ROLE_LABELS } from '../utils/permissions';

type CompTab = 'MAIN' | 'CAMPUS_1' | 'CAMPUS_2' | 'SUMMARY';

interface CompetitionViewProps {
  state: AppState;
  currentYear: string;
  currentRole: UserRole;
  onUpdateState: (updater: (prev: AppState) => AppState, logModule: string, logAction: string, logDetail: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export const CompetitionView: React.FC<CompetitionViewProps> = ({
  state,
  currentYear,
  currentRole,
  onUpdateState,
  onNotify,
}) => {
  const perms = getPermissions(currentRole);
  const [activeTab, setActiveTab] = useState<CompTab>('MAIN');
  const [weekNumber, setWeekNumber] = useState<number>(16);
  const [monthFilter, setMonthFilter] = useState<number>(12);
  const [search, setSearch] = useState('');

  // Modals
  const [editTarget, setEditTarget] = useState<{
    teamId: string;
    teamName: string;
    campusId: CampusId;
    score: CompetitionScore;
  } | null>(null);
  const [baseInput, setBaseInput] = useState(100);
  const [bonusInput, setBonusInput] = useState(0);
  const [penaltyInput, setPenaltyInput] = useState(0);
  const [bonusNoteInput, setBonusNoteInput] = useState('');
  const [penaltyNoteInput, setPenaltyNoteInput] = useState('');
  const [reasonInput, setReasonInput] = useState('');

  const [historyOpen, setHistoryOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [lockConfirm, setLockConfirm] = useState<'LOCK' | 'UNLOCK' | null>(null);
  const [ruleDraft, setRuleDraft] = useState<CompetitionConfig>(state.competitionConfig);

  const isWeekLocked = useMemo(() => {
    return state.competitionWeekLocks.some(
      (l) =>
        l.academicYear === currentYear &&
        l.weekNumber === weekNumber &&
        l.isLocked &&
        (l.campusId === 'ALL' || l.campusId === activeTab)
    );
  }, [state.competitionWeekLocks, currentYear, weekNumber, activeTab]);

  // Build rows with exact formula: Điểm cuối = Điểm nền + Điểm cộng - Điểm trừ
  const buildScoredRows = (campusFilter: CampusId | 'ALL') => {
    const teams = state.teams.filter(
      (t) =>
        t.academicYear === currentYear &&
        (campusFilter === 'ALL' || t.campusId === campusFilter)
    );

    const rows = teams.map((team) => {
      const existing = state.competitionScores.find(
        (s) =>
          s.academicYear === currentYear &&
          s.weekNumber === weekNumber &&
          s.teamId === team.id
      );
      const score: CompetitionScore = existing || {
        id: `SC-${weekNumber}-${team.code}`,
        academicYear: currentYear,
        weekNumber,
        month: monthFilter,
        campusId: team.campusId,
        teamId: team.id,
        baseScore: state.competitionConfig.defaultBaseScore,
        bonusScore: 0,
        penaltyScore: 0,
        bonusNote: '',
        penaltyNote: '',
        updatedBy: 'Chưa chấm',
        updatedAt: '—',
      };
      const finalScore = calcFinalScore(score.baseScore, score.bonusScore, score.penaltyScore);
      return { team, score, finalScore };
    });

    // Sort descending by finalScore, then code ascending
    rows.sort((a, b) => b.finalScore - a.finalScore || a.team.code.localeCompare(b.team.code));

    // Rank assignment (ties share rank)
    let rank = 1;
    return rows.map((r, idx) => {
      if (idx > 0 && r.finalScore < rows[idx - 1].finalScore) {
        rank = idx + 1;
      }
      return { ...r, rank };
    });
  };

  const currentRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list =
      activeTab === 'SUMMARY'
        ? buildScoredRows('ALL')
        : buildScoredRows(activeTab);
    if (!q) return list;
    return list.filter(
      (r) =>
        r.team.name.toLowerCase().includes(q) ||
        r.team.code.toLowerCase().includes(q) ||
        r.team.homeroomTeacher.toLowerCase().includes(q)
    );
  }, [state.teams, state.competitionScores, state.competitionConfig, currentYear, weekNumber, monthFilter, activeTab, search]);

  const campusCounts = useMemo(
    () => ({
      MAIN: state.teams.filter((t) => t.academicYear === currentYear && t.campusId === 'MAIN').length,
      CAMPUS_1: state.teams.filter((t) => t.academicYear === currentYear && t.campusId === 'CAMPUS_1').length,
      CAMPUS_2: state.teams.filter((t) => t.academicYear === currentYear && t.campusId === 'CAMPUS_2').length,
    }),
    [state.teams, currentYear]
  );

  const openEditScore = (team: typeof state.teams[number], score: CompetitionScore) => {
    if (isWeekLocked && !perms.canEditAfterLock) {
      onNotify('error', `Tuần ${weekNumber} đã khóa sổ. Chỉ Quản trị viên mới được phép mở khóa hoặc hiệu chỉnh sau khóa.`);
      return;
    }
    setEditTarget({ teamId: team.id, teamName: team.name, campusId: team.campusId, score });
    setBaseInput(score.baseScore);
    setBonusInput(score.bonusScore);
    setPenaltyInput(score.penaltyScore);
    setBonusNoteInput(score.bonusNote);
    setPenaltyNoteInput(score.penaltyNote);
    setReasonInput('');
  };

  const applyCriteria = (points: number, type: 'BONUS' | 'PENALTY', name: string) => {
    if (type === 'BONUS') {
      setBonusInput((v) => v + points);
      setBonusNoteInput((n) => (n ? `${n}, ${name} (+${points})` : `${name} (+${points})`));
    } else {
      setPenaltyInput((v) => v + points);
      setPenaltyNoteInput((n) => (n ? `${n}, ${name} (-${points})` : `${name} (-${points})`));
    }
  };

  const handleSaveScore = () => {
    if (!editTarget) return;
    if (bonusInput > 0 && !bonusNoteInput.trim()) {
      return onNotify('error', 'Vui lòng ghi rõ lý do cộng điểm.');
    }
    if (penaltyInput > 0 && !penaltyNoteInput.trim()) {
      return onNotify('error', 'Vui lòng ghi rõ lý do trừ điểm.');
    }
    if (isWeekLocked && !reasonInput.trim()) {
      return onNotify('error', 'Chỉnh sửa sau khi khóa sổ bắt buộc phải ghi rõ lý do.');
    }

    const oldFinal = calcFinalScore(editTarget.score.baseScore, editTarget.score.bonusScore, editTarget.score.penaltyScore);
    const newFinal = calcFinalScore(baseInput, bonusInput, penaltyInput);
    const now = formatDateTimeNow();

    const updatedScore: CompetitionScore = {
      ...editTarget.score,
      month: monthFilter,
      baseScore: Number(baseInput),
      bonusScore: Number(bonusInput),
      penaltyScore: Number(penaltyInput),
      bonusNote: bonusNoteInput.trim(),
      penaltyNote: penaltyNoteInput.trim(),
      updatedBy: ROLE_LABELS[currentRole],
      updatedAt: now,
    };

    const hist: CompetitionHistoryEntry = {
      id: generateId('CH'),
      academicYear: currentYear,
      weekNumber,
      teamId: editTarget.teamId,
      campusId: editTarget.campusId,
      oldBase: editTarget.score.baseScore,
      oldBonus: editTarget.score.bonusScore,
      oldPenalty: editTarget.score.penaltyScore,
      oldFinal,
      newBase: updatedScore.baseScore,
      newBonus: updatedScore.bonusScore,
      newPenalty: updatedScore.penaltyScore,
      newFinal,
      changeDetail: `${editTarget.teamName}: ${oldFinal} → ${newFinal} điểm (Nền ${updatedScore.baseScore} + Cộng ${updatedScore.bonusScore} - Trừ ${updatedScore.penaltyScore})`,
      reason: reasonInput.trim() || 'Chấm điểm thi đua tuần',
      changedBy: ROLE_LABELS[currentRole],
      changedAt: now,
      postLockEdit: isWeekLocked,
    };

    onUpdateState(
      (prev) => {
        const exists = prev.competitionScores.some(
          (s) => s.academicYear === currentYear && s.weekNumber === weekNumber && s.teamId === editTarget.teamId
        );
        return {
          ...prev,
          competitionScores: exists
            ? prev.competitionScores.map((s) =>
                s.academicYear === currentYear && s.weekNumber === weekNumber && s.teamId === editTarget.teamId
                  ? updatedScore
                  : s
              )
            : [...prev.competitionScores, updatedScore],
          competitionHistory: [hist, ...prev.competitionHistory],
        };
      },
      'Thi đua',
      isWeekLocked ? 'POST_LOCK_EDIT' : 'UPDATE_SCORE',
      hist.changeDetail
    );

    setEditTarget(null);
    onNotify('success', `Đã lưu điểm ${editTarget.teamName}: ${newFinal} điểm và ghi lịch sử chỉnh sửa.`);
  };

  const handleToggleLock = (action: 'LOCK' | 'UNLOCK') => {
    const scopeCampus = activeTab === 'SUMMARY' ? 'ALL' : activeTab;
    onUpdateState(
      (prev) => {
        const filteredLocks = prev.competitionWeekLocks.filter(
          (l) => !(l.academicYear === currentYear && l.weekNumber === weekNumber && l.campusId === scopeCampus)
        );
        return {
          ...prev,
          competitionWeekLocks:
            action === 'LOCK'
              ? [
                  ...filteredLocks,
                  {
                    academicYear: currentYear,
                    weekNumber,
                    campusId: scopeCampus,
                    isLocked: true,
                    lockedBy: ROLE_LABELS[currentRole],
                    lockedAt: formatDateTimeNow(),
                    reason: `Khóa sổ tuần ${weekNumber}`,
                  },
                ]
              : filteredLocks,
        };
      },
      'Thi đua',
      action === 'LOCK' ? 'LOCK_WEEK' : 'UNLOCK_WEEK',
      `${action === 'LOCK' ? 'Khóa' : 'Mở khóa'} tuần ${weekNumber} (${scopeCampus})`
    );
    setLockConfirm(null);
    onNotify('success', action === 'LOCK' ? `Đã khóa sổ tuần ${weekNumber}.` : `Đã mở khóa sổ tuần ${weekNumber}.`);
  };

  const tabTitle =
    activeTab === 'MAIN'
      ? 'Điểm chính'
      : activeTab === 'CAMPUS_1'
      ? 'Điểm trường 1'
      : activeTab === 'CAMPUS_2'
      ? 'Điểm trường 2'
      : 'Tổng hợp 3 điểm trường';

  const handleExportExcel = () => {
    exportRowsToExcel(
      currentRows.map((r) => ({
        'Hạng': r.rank,
        'Chi đội': r.team.code,
        'Điểm trường': state.campuses.find((c) => c.id === r.team.campusId)?.name || '',
        'GV phụ trách': r.team.homeroomTeacher,
        'Điểm nền': r.score.baseScore,
        'Điểm cộng': r.score.bonusScore,
        'Điểm trừ': r.score.penaltyScore,
        'Điểm cuối': r.finalScore,
        'Ghi chú cộng điểm': r.score.bonusNote,
        'Ghi chú trừ điểm': r.score.penaltyNote,
      })),
      `Tuan_${weekNumber}`,
      `Thi_dua_tuan_${weekNumber}_${activeTab}_${currentYear}.xlsx`
    );
    onNotify('success', 'Đã xuất bảng điểm thi đua ra Excel.');
  };

  const handleExportWord = () => {
    const htmlRows = currentRows
      .map(
        (r) => `
        <tr>
          <td class="center">${r.rank}</td>
          <td class="center"><strong>${r.team.code}</strong></td>
          <td>${r.team.homeroomTeacher}</td>
          <td class="num">${r.score.baseScore}</td>
          <td class="num">+${r.score.bonusScore}</td>
          <td class="num">-${r.score.penaltyScore}</td>
          <td class="num"><strong>${r.finalScore}</strong></td>
          <td>${r.score.bonusNote || '—'}</td>
          <td>${r.score.penaltyNote || '—'}</td>
        </tr>`
      )
      .join('');
    exportHtmlToWord(
      `BẢNG TỔNG HỢP THI ĐUA — ${tabTitle.toUpperCase()}`,
      `Tuần ${weekNumber} · Tháng ${monthFilter} · Năm học ${currentYear} (Công thức: Điểm cuối = Điểm nền + Điểm cộng − Điểm trừ)`,
      `<table>
        <thead>
          <tr>
            <th>Hạng</th><th>Chi đội</th><th>GV phụ trách</th>
            <th>Điểm nền</th><th>Điểm cộng</th><th>Điểm trừ</th><th>Điểm cuối</th>
            <th>Ghi chú cộng điểm</th><th>Ghi chú trừ điểm</th>
          </tr>
        </thead>
        <tbody>${htmlRows}</tbody>
      </table>`,
      `Bao_cao_thi_dua_tuan_${weekNumber}_${activeTab}.doc`
    );
    onNotify('success', 'Đã xuất báo cáo thi đua ra file Word (.doc).');
  };

  return (
    <div className="space-y-4 print-area">
      {/* 4 Campus Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80">
          {[
            { id: 'MAIN' as CompTab, label: `ĐIỂM CHÍNH (${campusCounts.MAIN})` },
            { id: 'CAMPUS_1' as CompTab, label: `ĐIỂM TRƯỜNG 1 (${campusCounts.CAMPUS_1})` },
            { id: 'CAMPUS_2' as CompTab, label: `ĐIỂM TRƯỜNG 2 (${campusCounts.CAMPUS_2})` },
            { id: 'SUMMARY' as CompTab, label: `TỔNG HỢP 3 ĐIỂM TRƯỜNG (${campusCounts.MAIN + campusCounts.CAMPUS_1 + campusCounts.CAMPUS_2})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-[#E64B55] shadow-xs'
                  : 'text-slate-600 hover:text-[#243247]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#243247] cursor-pointer whitespace-nowrap"
          >
            <History className="w-3.5 h-3.5 text-slate-500" />
            Lịch sử ({state.competitionHistory.length})
          </button>
          {perms.canManageSettings && (
            <button
              type="button"
              onClick={() => { setRuleDraft(state.competitionConfig); setRulesOpen(true); }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-[#243247] cursor-pointer whitespace-nowrap"
            >
              <Settings2 className="w-3.5 h-3.5 text-slate-500" />
              Quy tắc
            </button>
          )}
        </div>
      </div>

      {/* Main Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        {/* Summary Notice for tab 4 */}
        {activeTab === 'SUMMARY' && (
          <div className="flex items-start gap-2.5 p-3.5 mb-4 rounded-lg bg-rose-50/60 border border-rose-100 text-xs text-slate-700">
            <Info className="w-4 h-4 text-[#E64B55] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              <strong>Quy tắc tổng hợp đang áp dụng:</strong>{' '}
              {state.competitionConfig.combinedRankingMode === 'BY_CAMPUS'
                ? 'Không tự động gộp hạng trực tiếp giữa 3 địa điểm — hiển thị tham chiếu điểm để Ban thi đua theo dõi độc lập từng điểm trường.'
                : state.competitionConfig.combinedRankingMode === 'UNIFIED_RAW'
                ? 'Xếp hạng toàn Liên đội theo điểm cuối cùng.'
                : 'Xếp hạng theo điểm trung bình có trọng số.'}{' '}
              {state.competitionConfig.combinedRuleNote}
            </p>
          </div>
        )}

        {/* Controls Bar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 mb-4 no-print">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm Chi đội, GV phụ trách..."
                className="h-9 pl-9 pr-3 w-52 rounded-lg border border-slate-200 text-sm"
              />
            </div>
            <select value={weekNumber} onChange={(e) => setWeekNumber(Number(e.target.value))} className="h-9 px-2.5 rounded-lg border border-slate-200 text-sm bg-white tabular-nums cursor-pointer">
              {Array.from({ length: 35 }, (_, i) => i + 1).map((w) => (
                <option key={w} value={w}>Tuần {w}</option>
              ))}
            </select>
            <select value={monthFilter} onChange={(e) => setMonthFilter(Number(e.target.value))} className="h-9 px-2.5 rounded-lg border border-slate-200 text-sm bg-white cursor-pointer">
              {[9, 10, 11, 12, 1, 2, 3, 4, 5].map((m) => (
                <option key={m} value={m}>Tháng {m}</option>
              ))}
            </select>
            {isWeekLocked ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 px-2">
                <Lock className="w-3.5 h-3.5" /> Tuần {weekNumber} đã khóa sổ
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 px-2">
                <Unlock className="w-3.5 h-3.5" /> Đang mở chấm điểm
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!isWeekLocked && perms.canLockCompetition && (
              <button
                type="button"
                onClick={() => setLockConfirm('LOCK')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#E64B55] hover:bg-rose-600 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-3.5 h-3.5" /> Khóa sổ tuần {weekNumber}
              </button>
            )}
            {isWeekLocked && perms.canUnlockCompetition && (
              <button
                type="button"
                onClick={() => setLockConfirm('UNLOCK')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium cursor-pointer whitespace-nowrap"
              >
                <Unlock className="w-3.5 h-3.5" /> Mở khóa sổ
              </button>
            )}
            <button type="button" onClick={handleExportExcel} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium cursor-pointer whitespace-nowrap">
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" /> Xuất Excel
            </button>
            <button type="button" onClick={handleExportWord} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium cursor-pointer whitespace-nowrap">
              <FileText className="w-3.5 h-3.5 text-blue-600" /> Xuất Word
            </button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium cursor-pointer whitespace-nowrap">
              <Printer className="w-3.5 h-3.5 text-slate-600" /> In báo cáo
            </button>
          </div>
        </div>

        {/* Formula note */}
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            <strong className="text-[#243247]">{tabTitle}</strong> · Tuần {weekNumber} · Tháng {monthFilter} · Năm học {currentYear}
          </span>
          <span className="font-mono text-[11px] text-slate-600">
            Công thức: Điểm cuối = Điểm nền + Điểm cộng − Điểm trừ (VD: 100 + 9 − 2 = 107)
          </span>
        </div>

        {/* Exact 10-column scoring table */}
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full text-sm text-left min-w-[980px]">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-3 py-3 text-center w-14">Hạng</th>
                <th className="px-3 py-3 w-24">Chi đội</th>
                <th className="px-3 py-3 w-44">Giáo viên phụ trách</th>
                <th className="px-3 py-3 text-right w-20">Điểm nền</th>
                <th className="px-3 py-3 text-right w-20">Điểm cộng</th>
                <th className="px-3 py-3 text-right w-20">Điểm trừ</th>
                <th className="px-3 py-3 text-right w-24">Điểm cuối</th>
                <th className="px-3 py-3">Ghi chú cộng điểm</th>
                <th className="px-3 py-3">Ghi chú trừ điểm</th>
                <th className="px-3 py-3 text-right w-24 no-print">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {currentRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-400">
                    Chưa có dữ liệu thi đua cho lựa chọn này.
                  </td>
                </tr>
              ) : (
                currentRows.map(({ team, score, finalScore, rank }) => {
                  const isBelowWarning = finalScore < state.competitionConfig.minScoreWarning;
                  return (
                    <tr key={team.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-3 py-2.5 text-center font-bold tabular-nums text-[#243247]">
                        {activeTab === 'SUMMARY' && state.competitionConfig.combinedRankingMode === 'BY_CAMPUS' ? '—' : rank}
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-semibold text-[#243247]">{team.code}</div>
                        {activeTab === 'SUMMARY' && (
                          <div className="text-[11px] text-slate-500">
                            {state.campuses.find((c) => c.id === team.campusId)?.shortName}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-slate-700 text-xs">{team.homeroomTeacher}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-slate-600">{score.baseScore}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-medium text-emerald-700">
                        +{score.bonusScore}
                      </td>
                      <td className="px-3 py-2.5 text-right tabular-nums font-medium text-rose-600">
                        −{score.penaltyScore}
                      </td>
                      <td className={`px-3 py-2.5 text-right tabular-nums font-bold ${isBelowWarning ? 'text-rose-600' : 'text-[#2563EB]'}`}>
                        {finalScore}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-600 max-w-[200px] leading-snug">
                        {score.bonusNote || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-600 max-w-[200px] leading-snug">
                        {score.penaltyNote || '—'}
                      </td>
                      <td className="px-3 py-2.5 text-right no-print">
                        {(perms.canEditScores || perms.canEditAfterLock) ? (
                          <button
                            type="button"
                            onClick={() => openEditScore(team, score)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-200 hover:bg-slate-100 text-xs font-medium text-[#243247] cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" /> Chấm
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400">Chỉ xem</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Score Modal */}
      <Modal
        open={Boolean(editTarget)}
        title={`Chấm điểm thi đua — ${editTarget?.teamName}`}
        subtitle={`Tuần ${weekNumber} · Tháng ${monthFilter} · Năm học ${currentYear}`}
        maxWidthClass="max-w-2xl"
        onClose={() => setEditTarget(null)}
      >
        {editTarget && (
          <div className="space-y-4">
            {/* Live formula banner */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-slate-600">
                Công thức: <span className="font-mono">{baseInput} + {bonusInput} − {penaltyInput}</span>
              </div>
              <div className="text-2xl font-bold text-[#2563EB] tabular-nums">
                {calcFinalScore(baseInput, bonusInput, penaltyInput)} điểm
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Điểm nền</label>
                <input type="number" value={baseInput} onChange={(e) => setBaseInput(Number(e.target.value))} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-medium text-emerald-700 mb-1">Điểm cộng (+)</label>
                <input type="number" min={0} value={bonusInput} onChange={(e) => setBonusInput(Math.max(0, Number(e.target.value)))} className="w-full h-9 px-3 rounded-lg border border-emerald-200 text-sm tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-medium text-rose-700 mb-1">Điểm trừ (−)</label>
                <input type="number" min={0} value={penaltyInput} onChange={(e) => setPenaltyInput(Math.max(0, Number(e.target.value)))} className="w-full h-9 px-3 rounded-lg border border-rose-200 text-sm tabular-nums" />
              </div>
            </div>

            {/* Quick Criteria selector */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-600">Chọn nhanh tiêu chí cộng / trừ:</div>
              <div className="flex flex-wrap gap-1.5">
                {state.competitionCriteria.map((cr) => (
                  <button
                    key={cr.id}
                    type="button"
                    onClick={() => applyCriteria(cr.points, cr.type, cr.name)}
                    className={`px-2.5 py-1 rounded-md border text-[11px] font-medium cursor-pointer transition-colors ${
                      cr.type === 'BONUS'
                        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:bg-emerald-100'
                        : 'border-rose-200 bg-rose-50/70 text-rose-800 hover:bg-rose-100'
                    }`}
                  >
                    {cr.type === 'BONUS' ? '+' : '−'}{cr.points} {cr.name}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Ghi chú cộng điểm (bắt buộc khi có điểm cộng)</label>
              <textarea rows={2} value={bonusNoteInput} onChange={(e) => setBonusNoteInput(e.target.value)} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Ghi chú trừ điểm (bắt buộc khi có điểm trừ)</label>
              <textarea rows={2} value={penaltyNoteInput} onChange={(e) => setPenaltyNoteInput(e.target.value)} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Lý do cập nhật {isWeekLocked ? '(Bắt buộc sau khi khóa sổ)' : '(tùy chọn)'}
              </label>
              <input value={reasonInput} onChange={(e) => setReasonInput(e.target.value)} placeholder="VD: Cập nhật theo báo cáo trực tuần" className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm" />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={() => setEditTarget(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
              <button type="button" onClick={handleSaveScore} className="px-4 py-2 rounded-lg bg-[#E64B55] hover:bg-rose-600 text-white text-sm font-medium cursor-pointer">Lưu điểm & Ghi lịch sử</button>
            </div>
          </div>
        )}
      </Modal>

      {/* History Modal */}
      <Modal
        open={historyOpen}
        title="Lịch sử chấm điểm và chỉnh sửa"
        subtitle="Lưu trữ không thể xóa bằng thao tác thông thường (Sheet 21_COMPETITION_HISTORY)"
        maxWidthClass="max-w-3xl"
        onClose={() => setHistoryOpen(false)}
      >
        <div className="space-y-2.5">
          {state.competitionHistory.length === 0 ? (
            <p className="text-sm text-slate-400 text-center py-8">Chưa có lịch sử chỉnh sửa.</p>
          ) : (
            state.competitionHistory.map((h) => (
              <div key={h.id} className="p-3.5 rounded-lg border border-slate-200 bg-white space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#243247]">{h.changeDetail}</span>
                  <span className="text-slate-500 tabular-nums">{h.changedAt}</span>
                </div>
                <div className="text-xs text-slate-600">
                  Lý do: {h.reason} · Người thực hiện: <strong>{h.changedBy}</strong>
                  {h.postLockEdit && <span className="ml-2 text-rose-700 font-semibold">(Hiệu chỉnh sau khóa sổ)</span>}
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* Rules Config Modal */}
      <Modal open={rulesOpen} title="Cấu hình quy tắc thi đua" onClose={() => setRulesOpen(false)} maxWidthClass="max-w-lg">
        <div className="space-y-3.5">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Điểm nền mặc định</label>
            <input type="number" value={ruleDraft.defaultBaseScore} onChange={(e) => setRuleDraft({ ...ruleDraft, defaultBaseScore: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Ngưỡng điểm cảnh báo</label>
            <input type="number" value={ruleDraft.minScoreWarning} onChange={(e) => setRuleDraft({ ...ruleDraft, minScoreWarning: Number(e.target.value) })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm tabular-nums" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Cách tổng hợp 3 điểm trường</label>
            <select value={ruleDraft.combinedRankingMode} onChange={(e) => setRuleDraft({ ...ruleDraft, combinedRankingMode: e.target.value as CompetitionConfig['combinedRankingMode'] })} className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm bg-white">
              <option value="BY_CAMPUS">Xếp hạng riêng từng điểm trường (không tự gộp)</option>
              <option value="UNIFIED_RAW">Xếp hạng toàn Liên đội theo điểm cuối</option>
              <option value="WEIGHTED_AVERAGE">Xếp hạng theo điểm trung bình có trọng số</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Ghi chú công khai quy tắc</label>
            <textarea rows={3} value={ruleDraft.combinedRuleNote} onChange={(e) => setRuleDraft({ ...ruleDraft, combinedRuleNote: e.target.value })} className="w-full p-2.5 rounded-lg border border-slate-200 text-sm" />
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={() => setRulesOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm cursor-pointer">Hủy</button>
          <button type="button" onClick={() => {
            onUpdateState((prev) => ({ ...prev, competitionConfig: ruleDraft }), 'Thi đua', 'UPDATE_RULES', `Cập nhật quy tắc: ${ruleDraft.combinedRankingMode}`);
            setRulesOpen(false);
            onNotify('success', 'Đã lưu quy tắc thi đua.');
          }} className="px-4 py-2 rounded-lg bg-[#E64B55] text-white text-sm font-medium cursor-pointer">Lưu quy tắc</button>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(lockConfirm)}
        danger={lockConfirm === 'LOCK'}
        title={lockConfirm === 'LOCK' ? `Khóa sổ thi đua tuần ${weekNumber}?` : `Mở khóa sổ tuần ${weekNumber}?`}
        description={
          lockConfirm === 'LOCK'
            ? 'Sau khi khóa sổ, các tài khoản thông thường không thể sửa điểm. Mọi thay đổi sau khóa bởi Quản trị viên đều bắt buộc ghi lý do và lưu lịch sử.'
            : 'Mở lại quyền chỉnh sửa cho tuần thi đua này.'
        }
        confirmLabel={lockConfirm === 'LOCK' ? 'Khóa sổ' : 'Mở khóa'}
        onCancel={() => setLockConfirm(null)}
        onConfirm={() => lockConfirm && handleToggleLock(lockConfirm)}
      />
    </div>
  );
};
