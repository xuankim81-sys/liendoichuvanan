import React, { useMemo, useState } from 'react';
import {
  Users,
  Trophy,
  ClipboardList,
  Calendar,
  CalendarDays,
  Megaphone,
  AlertCircle,
  ArrowRight,
  ChevronRight,
  BarChart3,
  MapPin,
  Medal,
  Star,
  Smile,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  AppState,
  CampusId,
  CoverImageRecord,
  MenuId,
  UserRole,
} from '../types';
import { CoverBanner } from '../components/CoverBanner';
import { calcFinalScore } from '../utils/exporters';
import { getPermissions, ROLE_LABELS } from '../utils/permissions';

interface DashboardViewProps {
  state: AppState;
  currentYear: string;
  campusFilter: CampusId | 'ALL';
  onChangeCampusFilter: (c: CampusId | 'ALL') => void;
  currentRole: UserRole;
  onNavigate: (menu: MenuId) => void;
  onSaveCover: (record: CoverImageRecord, actionLabel: string) => void;
  onSaveBannerText: (yearLabel: string, slogan: string) => void;
  onRestoreCover: () => void;
  onDeleteCover: (id: string) => void;
  onToggleTaskStatus: (taskId: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const FALLBACK_THUMBS = [
  '/src/assets/images/lien_doi_cover_banner_1798337700825.jpg',
  '/src/assets/images/gallery_green_campus_1798337701730.jpg',
  '/src/assets/images/gallery_reading_corner_1798337701836.jpg',
];

function formatDateBox(dateStr: string): { day: string; monthLabel: string } {
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return { day: parts[2], monthLabel: `Th${Number(parts[1])}` };
  }
  const slash = dateStr.split('/');
  if (slash.length >= 2) {
    return { day: slash[0].padStart(2, '0'), monthLabel: `Th${Number(slash[1])}` };
  }
  return { day: '--', monthLabel: 'Lịch' };
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  state,
  currentYear,
  currentRole,
  onNavigate,
  onSaveCover,
  onSaveBannerText,
  onRestoreCover,
  onDeleteCover,
  onToggleTaskStatus,
  onNotify,
}) => {
  const perms = getPermissions(currentRole);
  const [compTab, setCompTab] = useState<CampusId>('MAIN');

  const yearCovers = state.coverImages.filter((c) => c.academicYear === currentYear);
  const currentCover = yearCovers[0] || state.coverImages[0];

  const teams = useMemo(
    () => state.teams.filter((t) => t.academicYear === currentYear),
    [state.teams, currentYear]
  );

  const totalMembers = useMemo(
    () => teams.reduce((acc, t) => acc + Number(t.memberCount || 0), 0),
    [teams]
  );

  const nhiDongClasses = useMemo(
    () => (state.nhiDongClasses || []).filter((n) => n.academicYear === currentYear),
    [state.nhiDongClasses, currentYear]
  );

  const totalNhiDongStudents = useMemo(() => {
    const fromClasses = nhiDongClasses.reduce((acc, c) => acc + Number(c.studentCount || 0), 0);
    if (fromClasses > 0) return fromClasses;
    return (state.nhiDongStudents || []).filter((s) => s.academicYear === currentYear).length;
  }, [nhiDongClasses, state.nhiDongStudents, currentYear]);

  const activities = useMemo(
    () => state.activities.filter((a) => a.academicYear === currentYear),
    [state.activities, currentYear]
  );

  const tasks = useMemo(
    () => state.tasks.filter((t) => t.academicYear === currentYear),
    [state.tasks, currentYear]
  );

  const pendingTasks = tasks.filter((t) => t.status !== 'Hoàn thành');
  const dueSoonTasks = pendingTasks.filter((t) => t.priority === 'Cao' || t.status === 'Chờ xử lý');

  const programItems = state.annualProgram.filter((p) => p.academicYear === currentYear);
  const avgProgress =
    programItems.length > 0
      ? Math.round(programItems.reduce((s, p) => s + Number(p.progress || 0), 0) / programItems.length)
      : 0;

  // Upcoming schedule list (combined from weekly plans + upcoming activities)
  const upcomingItems = useMemo(() => {
    const weekly = state.weeklyPlans
      .filter((w) => w.academicYear === currentYear)
      .map((w) => ({
        id: w.id,
        dateRaw: w.dateText,
        title: w.content,
        location:
          w.campusId === 'ALL'
            ? 'Cả 3 điểm trường'
            : state.campuses.find((c) => c.id === w.campusId)?.name || 'Sân trường',
        status: w.status,
      }));
    const upcomingActs = activities
      .filter((a) => a.status !== 'Đã thực hiện')
      .map((a) => ({
        id: a.id,
        dateRaw: a.date,
        title: a.name,
        location:
          a.campusId === 'ALL'
            ? 'Cả 3 điểm trường'
            : state.campuses.find((c) => c.id === a.campusId)?.name || 'Sân trường',
        status: a.status,
      }));
    return [...weekly, ...upcomingActs].slice(0, 3);
  }, [state.weeklyPlans, state.campuses, activities, currentYear]);

  // Recent activities with thumbnails
  const recentActivities = useMemo(() => {
    return [...activities]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 3)
      .map((a, idx) => {
        const evidenceImg = state.evidences.find((e) => e.activityId === a.id && e.type === 'Ảnh')?.driveUrl;
        const galleryImg = state.galleryPhotos.find((g) => g.activityId === a.id)?.url;
        return {
          ...a,
          thumb: evidenceImg || galleryImg || FALLBACK_THUMBS[idx % FALLBACK_THUMBS.length],
        };
      });
  }, [activities, state.evidences, state.galleryPhotos]);

  // Competition mini table inside card (dynamically sorted descending by final score!)
  const latestWeek = useMemo(() => {
    const weeks = state.competitionScores
      .filter((s) => s.academicYear === currentYear)
      .map((s) => s.weekNumber);
    return weeks.length > 0 ? Math.max(...weeks) : null;
  }, [state.competitionScores, currentYear]);

  const topCampusScores = useMemo(() => {
    if (!latestWeek) return [];
    const list = state.teams
      .filter((t) => t.academicYear === currentYear && t.campusId === compTab)
      .map((team) => {
        const sc = state.competitionScores.find(
          (s) => s.academicYear === currentYear && s.weekNumber === latestWeek && s.teamId === team.id
        );
        const finalScore = sc
          ? calcFinalScore(sc.baseScore, sc.bonusScore, sc.penaltyScore)
          : state.competitionConfig.defaultBaseScore;
        return { team, finalScore };
      })
      .sort((a, b) => b.finalScore - a.finalScore || a.team.code.localeCompare(b.team.code));

    return list.slice(0, 3).map((item, idx) => ({
      ...item,
      rank: idx + 1,
      rankLabel: idx === 0 ? 'Nhất' : idx === 1 ? 'Nhì' : 'Ba',
    }));
  }, [state.teams, state.competitionScores, state.competitionConfig, currentYear, latestWeek, compTab]);

  // Movement chart data by month (dynamic counts per month!)
  const movementChartData = useMemo(() => {
    const months = [9, 10, 11, 12];
    return months.map((m) => {
      const mActs = activities.filter((a) => {
        const mm = Number((a.date || '').split('-')[1]);
        return mm === m;
      }).length;
      const mPlans = state.monthlyPlans.filter((p) => p.academicYear === currentYear && p.month === m).length;
      const mScores = state.competitionScores.filter(
        (s) => s.academicYear === currentYear && s.month === m
      ).length;
      const mMovements = state.movements.filter((mv) => {
        if (mv.academicYear !== currentYear) return false;
        const mm = Number((mv.startDate || '').split('-')[1]);
        return mm === m;
      }).length;
      return {
        label: `Tháng ${m}`,
        hoatDong: mActs,
        keHoach: mPlans,
        phongTrao: mMovements,
        thiDua: Math.min(mScores, 15),
      };
    });
  }, [activities, state.monthlyPlans, state.competitionScores, state.movements, currentYear]);

  // SVG progress ring math
  const ringRadius = 21;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc - (Math.min(100, Math.max(0, avgProgress)) / 100) * ringCirc;

  return (
    <div className="space-y-4">
      {/* 1. Bright Horizontal Hero Cover Banner */}
      <CoverBanner
        currentCover={currentCover}
        history={state.coverImages}
        academicYear={currentYear}
        bannerYearLabel={state.schoolInfo.bannerYearLabel}
        bannerSlogan={state.schoolInfo.bannerSlogan}
        unionName={state.schoolInfo.unionName}
        canManageCover={perms.canManageCover}
        isProduction={state.connectionSettings.mode === 'PRODUCTION'}
        actorLabel={ROLE_LABELS[currentRole]}
        onSaveCover={onSaveCover}
        onSaveBannerText={onSaveBannerText}
        onRestoreDefault={onRestoreCover}
        onDeleteCover={onDeleteCover}
        onNotify={onNotify}
      />

      {/* 2. Eight Pastel Horizontal KPI Cards (2 rows x 4 cols) */}
      <section aria-label="Thống kê tổng quan" className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {/* Card 1: Chi đội (Blue pastel) */}
        <button
          type="button"
          onClick={() => onNavigate('teams')}
          className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#EAF3FF] border border-[#CFE3FF] hover:border-[#93C5FD] transition-colors text-left cursor-pointer"
        >
          <span className="w-12 h-12 rounded-full bg-[#BFDBFE]/80 text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[22px] font-extrabold text-[#1E3A8A] tabular-nums">
              {teams.length > 0 ? teams.length : '—'}
            </div>
            <div className="text-[12.5px] font-semibold text-[#1E40AF]/85 truncate">Chi đội</div>
          </div>
        </button>

        {/* Card 2: Đội viên (Teal pastel) */}
        <button
          type="button"
          onClick={() => onNavigate('students')}
          className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#E4F8F4] border border-[#BCEEE4] hover:border-[#5EEAD4] transition-colors text-left cursor-pointer"
        >
          <span className="w-12 h-12 rounded-full bg-[#99F6E4]/80 text-[#0F766E] flex items-center justify-center shrink-0">
            <Users className="w-6 h-6" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[22px] font-extrabold text-[#0F4C46] tabular-nums">
              {totalMembers > 0 ? totalMembers.toLocaleString('vi-VN') : '—'}
            </div>
            <div className="text-[12.5px] font-semibold text-[#0F766E]/85 truncate">Đội viên</div>
          </div>
        </button>

        {/* Card 3: Lớp Nhi đồng (Sky pastel) */}
        <button
          type="button"
          onClick={() => onNavigate('nhi-dong')}
          className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#E6F7FF] border border-[#BFE9FF] hover:border-[#7DD3FC] transition-colors text-left cursor-pointer"
        >
          <span className="w-12 h-12 rounded-full bg-[#BAE6FD]/90 text-[#0284C7] flex items-center justify-center shrink-0">
            <Star className="w-6 h-6" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[22px] font-extrabold text-[#0C4A6E] tabular-nums">
              {nhiDongClasses.length > 0 ? nhiDongClasses.length : '—'}
            </div>
            <div className="text-[12.5px] font-semibold text-[#0369A1]/85 truncate">Lớp Nhi đồng</div>
          </div>
        </button>

        {/* Card 4: Học sinh Nhi đồng (Peach/Orange pastel) */}
        <button
          type="button"
          onClick={() => onNavigate('nhi-dong-students')}
          className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#FFF1E6] border border-[#FFD8BA] hover:border-[#FDBA74] transition-colors text-left cursor-pointer"
        >
          <span className="w-12 h-12 rounded-full bg-[#FED7AA]/90 text-[#EA580C] flex items-center justify-center shrink-0">
            <Smile className="w-6 h-6" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[22px] font-extrabold text-[#7C2D12] tabular-nums">
              {totalNhiDongStudents > 0 ? totalNhiDongStudents.toLocaleString('vi-VN') : '—'}
            </div>
            <div className="text-[12.5px] font-semibold text-[#C2410C]/85 truncate">HS Nhi đồng</div>
          </div>
        </button>

        {/* Card 3: Hoạt động (Amber pastel) */}
        <button
          type="button"
          onClick={() => onNavigate('activities')}
          className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#FFF6DF] border border-[#FCE6B0] hover:border-[#FCD34D] transition-colors text-left cursor-pointer"
        >
          <span className="w-12 h-12 rounded-full bg-[#FDE68A]/85 text-[#D97706] flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[22px] font-extrabold text-[#92400E] tabular-nums">
              {activities.length > 0 ? activities.length : '—'}
            </div>
            <div className="text-[12.5px] font-semibold text-[#B45309]/85 truncate">Hoạt động</div>
          </div>
        </button>

        {/* Card 4: Nhiệm vụ (Pink pastel) */}
        <button
          type="button"
          onClick={() => onNavigate('schedule')}
          className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#FFEAF0] border border-[#FCCAD9] hover:border-[#F9A8D4] transition-colors text-left cursor-pointer"
        >
          <span className="w-12 h-12 rounded-full bg-[#FBCFE8]/90 text-[#DB2777] flex items-center justify-center shrink-0">
            <ClipboardList className="w-6 h-6" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[22px] font-extrabold text-[#9D174D] tabular-nums">
              {tasks.length > 0 ? tasks.length : '—'}
            </div>
            <div className="text-[12.5px] font-semibold text-[#BE185D]/85 truncate">Nhiệm vụ</div>
          </div>
        </button>

        {/* Card 5: Sắp đến hạn (Purple pastel) */}
        <button
          type="button"
          onClick={() => onNavigate('schedule')}
          className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[#F0ECFF] border border-[#D8CFFE] hover:border-[#C4B5FD] transition-colors text-left cursor-pointer"
        >
          <span className="w-12 h-12 rounded-full bg-[#DDD6FE]/90 text-[#7C3AED] flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="text-[22px] font-extrabold text-[#4C1D95] tabular-nums">
              {dueSoonTasks.length > 0 ? dueSoonTasks.length : '0'}
            </div>
            <div className="text-[12.5px] font-semibold text-[#6D28D9]/85 truncate">Sắp đến hạn</div>
          </div>
        </button>

        {/* Card 6: Tiến độ CTCĐ (Green pastel with circular progress ring!) */}
        <button
          type="button"
          onClick={() => onNavigate('annual-program')}
          className="flex items-center gap-3 p-3.5 rounded-2xl bg-[#E7F8EE] border border-[#BCEBD0] hover:border-[#86EFAC] transition-colors text-left cursor-pointer"
        >
          <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
            <svg viewBox="0 0 52 52" className="w-12 h-12 -rotate-90">
              <circle cx="26" cy="26" r={ringRadius} fill="none" stroke="#BBF7D0" strokeWidth="5.5" />
              <circle
                cx="26"
                cy="26"
                r={ringRadius}
                fill="none"
                stroke="#16A34A"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={ringCirc}
                strokeDashoffset={ringOffset}
              />
            </svg>
            <span className="absolute text-[11px] font-extrabold text-[#14532D] tabular-nums">
              {programItems.length > 0 ? `${avgProgress}%` : '—'}
            </span>
          </div>
          <div className="min-w-0 leading-tight">
            <div className="text-[13px] font-bold text-[#14532D]">Tiến độ</div>
            <div className="text-[12px] font-semibold text-[#15803D]">CTCĐ</div>
          </div>
        </button>
      </section>

      {/* 3. Middle 3-Column Row: Lịch công tác | Hoạt động gần đây | Kết quả thi đua */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Column 1: Lịch công tác sắp tới */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-[18px] h-[18px] text-[#0B5FD7]" />
              <h3 className="text-[14px] font-bold text-[#1E293B] uppercase tracking-tight">
                Lịch công tác sắp tới
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('weekly-plan')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#0B5FD7] hover:underline whitespace-nowrap cursor-pointer"
            >
              Xem thêm <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-3 space-y-2.5 flex-1">
            {upcomingItems.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">Chưa có dữ liệu lịch công tác.</p>
            ) : (
              upcomingItems.map((item) => {
                const { day, monthLabel } = formatDateBox(item.dateRaw);
                const statusColor =
                  item.status === 'Hoàn thành'
                    ? 'bg-emerald-50 text-emerald-700'
                    : item.status === 'Đang thực hiện' || item.status === 'Đang triển khai'
                    ? 'bg-sky-50 text-[#0B5FD7]'
                    : 'bg-amber-50 text-amber-700';
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50/70 hover:bg-blue-50/40 transition-colors"
                  >
                    <div className="w-12 h-12 rounded-xl bg-[#EBF3FF] text-[#0B5FD7] flex flex-col items-center justify-center shrink-0 leading-none">
                      <span className="text-[16px] font-extrabold tabular-nums">{day}</span>
                      <span className="text-[10.5px] font-semibold mt-0.5">{monthLabel}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold text-[#1E293B] truncate">
                        {item.title}
                      </div>
                      <div className="flex items-center gap-1 text-[11.5px] text-slate-500 mt-0.5 truncate">
                        <MapPin className="w-3 h-3 text-[#0B5FD7] shrink-0" />
                        <span className="truncate">{item.location}</span>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0 whitespace-nowrap ${statusColor}`}
                    >
                      {item.status}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Column 2: Hoạt động gần đây */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Megaphone className="w-[18px] h-[18px] text-[#0B5FD7]" />
              <h3 className="text-[14px] font-bold text-[#1E293B] uppercase tracking-tight">
                Hoạt động gần đây
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('activities')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#0B5FD7] hover:underline whitespace-nowrap cursor-pointer"
            >
              Xem thêm <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-3 space-y-2.5 flex-1">
            {recentActivities.length === 0 ? (
              <p className="text-sm text-slate-400 py-8 text-center">Chưa có dữ liệu hoạt động.</p>
            ) : (
              recentActivities.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => onNavigate('activities')}
                  className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors text-left cursor-pointer"
                >
                  <div className="w-20 h-14 rounded-lg overflow-hidden bg-slate-100 shrink-0 border border-slate-200/60">
                    <img
                      src={act.thumb}
                      alt={act.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-[#1E293B] line-clamp-2 leading-snug">
                      {act.name}
                    </div>
                    <div className="text-[11.5px] text-slate-500 mt-1 truncate tabular-nums">
                      Ngày {act.date} ·{' '}
                      {act.campusId === 'ALL'
                        ? 'Toàn Liên đội'
                        : state.campuses.find((c) => c.id === act.campusId)?.shortName}
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Column 3: Kết quả thi đua (3 Campus Tabs!) */}
        <section className="bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Trophy className="w-[18px] h-[18px] text-[#F59E0B]" />
              <h3 className="text-[14px] font-bold text-[#1E293B] uppercase tracking-tight">
                Kết quả thi đua
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('competitions')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#0B5FD7] hover:underline whitespace-nowrap cursor-pointer"
            >
              Xem chi tiết <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* 3 Campus Tab Pills */}
          <div className="grid grid-cols-3 gap-1.5 mt-3">
            {state.campuses.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCompTab(c.id)}
                className={`h-8 rounded-lg text-[11.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  compTab === c.id
                    ? 'bg-[#0B5FD7] text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {c.shortName}
              </button>
            ))}
          </div>

          {/* Ranked mini table */}
          <div className="mt-3 overflow-x-auto flex-1">
            <table className="w-full text-[13px]">
              <thead className="text-[11.5px] text-slate-500 border-b border-slate-100">
                <tr>
                  <th className="py-1.5 text-center font-semibold">Hạng</th>
                  <th className="py-1.5 text-left font-semibold">Chi đội</th>
                  <th className="py-1.5 text-right font-semibold">Điểm</th>
                  <th className="py-1.5 text-right font-semibold">Xếp hạng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topCampusScores.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-xs text-slate-400">
                      Chưa có điểm thi đua.
                    </td>
                  </tr>
                ) : (
                  topCampusScores.map((row) => {
                    const medalColor =
                      row.rank === 1
                        ? 'text-amber-500'
                        : row.rank === 2
                        ? 'text-slate-400'
                        : 'text-amber-700';
                    return (
                      <tr key={row.team.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 text-center">
                          <Medal className={`w-4 h-4 mx-auto ${medalColor}`} />
                        </td>
                        <td className="py-2.5 font-semibold text-[#1E293B]">{row.team.code}</td>
                        <td className="py-2.5 text-right font-bold text-[#0B5FD7] tabular-nums">
                          {row.finalScore}
                        </td>
                        <td className="py-2.5 text-right text-xs font-semibold text-slate-700">
                          {row.rankLabel}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {latestWeek && (
            <div className="pt-2 text-[11px] text-slate-400 text-right tabular-nums">
              Số liệu Tuần {latestWeek}
              {state.connectionSettings.mode === 'PRODUCTION' ? '' : ' · Xem trước (mẫu)'}
            </div>
          )}
        </section>
      </div>

      {/* 4. Bottom 2-Column Row: Nhiệm vụ cần xử lý (Pink banner) | Thống kê phong trào */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Nhiệm vụ cần xử lý */}
        <section className="lg:col-span-7 rounded-2xl bg-gradient-to-r from-[#FFE7EC] via-[#FFF1F4] to-[#FFE9EE] border border-[#FCCAD9] p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          {/* Decorative Youth Pioneer flag illustration emblem */}
          <div className="hidden sm:flex w-20 h-20 rounded-2xl bg-white/80 border border-rose-200/70 items-center justify-center shrink-0 shadow-xs">
            <svg viewBox="0 0 64 64" className="w-14 h-14" fill="none" aria-hidden="true">
              <rect x="14" y="10" width="3" height="44" rx="1.5" fill="#78350F" />
              <path d="M17 12 C28 8, 40 16, 52 12 L52 32 C40 36, 28 28, 17 32 Z" fill="#EF4444" />
              <path d="M34 16 L35.6 20.6 L40.5 20.6 L36.6 23.4 L38.1 28 L34 25.1 L29.9 28 L31.4 23.4 L27.5 20.6 L32.4 20.6 Z" fill="#FDE047" />
              <circle cx="24" cy="48" r="5" fill="#2563EB" />
              <circle cx="38" cy="48" r="5" fill="#0D9488" />
            </svg>
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-[15px] font-bold text-[#9F1239] uppercase tracking-tight">
                Nhiệm vụ cần xử lý
              </h3>
              <span className="min-w-[22px] h-[22px] px-1.5 rounded-full bg-[#E11D48] text-white text-xs font-bold flex items-center justify-center tabular-nums">
                {pendingTasks.length}
              </span>
            </div>

            <div className="mt-2.5 space-y-1.5">
              {pendingTasks.length === 0 ? (
                <p className="text-xs text-rose-800/80">Hiện không có nhiệm vụ tồn đọng.</p>
              ) : (
                pendingTasks.slice(0, 3).map((t) =>
                  perms.canEditUnionData ? (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onToggleTaskStatus(t.id)}
                      title="Nhấn để đánh dấu hoàn thành"
                      className="w-full flex items-center gap-2 text-left text-[13px] font-medium text-[#881337] hover:text-[#BE123C] cursor-pointer"
                    >
                      <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0" />
                      <span className="truncate">{t.title}</span>
                    </button>
                  ) : (
                    <div
                      key={t.id}
                      className="w-full flex items-center gap-2 text-left text-[13px] font-medium text-[#881337]/90 cursor-default"
                    >
                      <AlertCircle className="w-4 h-4 text-[#E11D48] shrink-0" />
                      <span className="truncate">{t.title}</span>
                    </div>
                  )
                )
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('schedule')}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-full bg-[#E11D48] hover:bg-rose-700 text-white text-xs font-semibold shadow-sm transition-colors shrink-0 whitespace-nowrap cursor-pointer"
          >
            Xem chi tiết <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </section>

        {/* Thống kê phong trào */}
        <section className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-[18px] h-[18px] text-[#0B5FD7]" />
              <h3 className="text-[14px] font-bold text-[#1E293B] uppercase tracking-tight">
                Thống kê phong trào
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#0B5FD7] hover:underline whitespace-nowrap cursor-pointer"
            >
              Xem báo cáo <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="w-full h-[140px] flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={movementChartData} margin={{ top: 8, right: 4, left: 4, bottom: 0 }} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="#F1F5F9" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11.5, fill: '#475569' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid #E2E8F0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="hoatDong" name="Hoạt động" fill="#2563EB" radius={[4, 4, 0, 0]} maxBarSize={14} />
                <Bar dataKey="keHoach" name="Kế hoạch" fill="#F59E0B" radius={[4, 4, 0, 0]} maxBarSize={14} />
                <Bar dataKey="phongTrao" name="Phong trào" fill="#7C3AED" radius={[4, 4, 0, 0]} maxBarSize={14} />
                <Bar dataKey="thiDua" name="Lượt thi đua" fill="#16A34A" radius={[4, 4, 0, 0]} maxBarSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
};
