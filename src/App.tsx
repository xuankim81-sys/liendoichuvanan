import { useEffect, useState, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ToastContainer, ToastMessage } from './components/ConfirmModal';
import { DashboardView } from './views/DashboardView';
import {
  SchoolInfoView,
  TeamsView,
  StudentsView,
  LeadersView,
  CongressView,
  OrgBuildingView,
} from './views/OrganizationViews';
import {
  AnnualProgramView,
  MonthlyPlanView,
  WeeklyPlanView,
  WorkDiaryView,
  ActivitiesView,
  ScheduleView,
} from './views/PlanningViews';
import { CompetitionView } from './views/CompetitionView';
import {
  MovementsView,
  YouthProjectsView,
  MemberTrainingView,
  RewardsView,
  DocumentsView,
  EvidencesView,
  ReportsView,
  HandoversView,
  GalleryView,
} from './views/MovementAndRecordsViews';
import {
  AIAssistantView,
  LegalBasisView,
  UsersView,
  SettingsView,
  BackupView,
} from './views/SystemViews';
import { findMenuMeta } from './data/navigation';
import { DEFAULT_COVER_URL } from './data/seedData';
import {
  loadAppState,
  resetToDefaultPreview,
  saveAppState,
} from './services/storage';
import {
  AppState,
  CampusId,
  CoverImageRecord,
  MenuId,
  UserRole,
} from './types';
import { formatDateTimeNow, generateId } from './utils/exporters';
import { ROLE_LABELS } from './utils/permissions';

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeMenu, setActiveMenu] = useState<MenuId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('cva_sidebar_collapsed_v1');
      if (saved !== null) return saved === 'true';
    } catch {
      // Ignore storage errors
    }
    return typeof window !== 'undefined' && window.innerWidth >= 768 && window.innerWidth < 1024;
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('cva_sidebar_collapsed_v1', String(sidebarCollapsed));
    } catch {
      // Ignore storage errors
    }
  }, [sidebarCollapsed]);
  const [currentYear, setCurrentYear] = useState<string>(() => {
    const initial = loadAppState();
    return initial.academicYears.find((y) => y.isCurrent)?.label || '2026–2027';
  });
  const [campusFilter, setCampusFilter] = useState<CampusId | 'ALL'>('ALL');
  const [currentRole, setCurrentRole] = useState<UserRole>('ADMIN');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    const id = generateId('TOAST');
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  useEffect(() => {
    const res = saveAppState(state);
    if (!res.ok && res.error) {
      notify('error', res.error);
    }
  }, [state, notify]);

  const updateStateWithLog = useCallback(
    (
      updater: (prev: AppState) => AppState,
      logModule: string,
      logAction: string,
      logDetail: string
    ) => {
      setState((prev) => {
        const next = updater(prev);
        const logEntry = {
          id: generateId('LOG'),
          timestamp: formatDateTimeNow(),
          actor: ROLE_LABELS[currentRole],
          role: currentRole,
          module: logModule,
          action: logAction,
          detail: logDetail,
        };
        return {
          ...next,
          auditLogs: [logEntry, ...next.auditLogs].slice(0, 200),
        };
      });
    },
    [currentRole]
  );

  const handleSaveCover = (record: CoverImageRecord, actionLabel: string) => {
    updateStateWithLog(
      (prev) => ({
        ...prev,
        coverImages: [record, ...prev.coverImages],
      }),
      'Ảnh bìa Liên đội',
      'UPDATE_COVER',
      `${actionLabel}: ${record.fileName} (${record.academicYear})`
    );
    notify(
      'success',
      state.connectionSettings.mode === 'PRODUCTION'
        ? 'Đã lưu thông tin ảnh bìa (cần đồng bộ Google Drive qua Apps Script).'
        : 'Đã lưu ảnh bìa Liên đội trên chế độ Xem trước.'
    );
  };

  const handleRestoreCover = () => {
    const def: CoverImageRecord = {
      id: generateId('CVR'),
      driveFileId: 'LOCAL_DEFAULT_ASSET',
      fileName: 'lien_doi_cover_banner.jpg',
      url: DEFAULT_COVER_URL,
      academicYear: currentYear,
      updatedAt: formatDateTimeNow(),
      updatedBy: ROLE_LABELS[currentRole],
      posX: 50,
      posY: 45,
      zoom: 1,
      isDefault: true,
      note: 'Khôi phục ảnh bìa mặc định',
    };
    handleSaveCover(def, 'Khôi phục mặc định');
  };

  const handleDeleteCover = (id: string) => {
    updateStateWithLog(
      (prev) => {
        const remaining = prev.coverImages.filter((c) => c.id !== id);
        if (remaining.length === 0) {
          return {
            ...prev,
            coverImages: [
              {
                id: 'CVR-DEFAULT',
                driveFileId: 'LOCAL_DEFAULT_ASSET',
                fileName: 'lien_doi_cover_banner.jpg',
                url: DEFAULT_COVER_URL,
                academicYear: currentYear,
                updatedAt: formatDateTimeNow(),
                updatedBy: 'Hệ thống mặc định',
                posX: 50,
                posY: 45,
                zoom: 1,
                isDefault: true,
              },
            ],
          };
        }
        return { ...prev, coverImages: remaining };
      },
      'Ảnh bìa Liên đội',
      'DELETE_COVER',
      `Gỡ ảnh bìa ID ${id}`
    );
    notify('success', 'Đã gỡ ảnh bìa hiện tại.');
  };

  const handleToggleTaskStatus = (taskId: string) => {
    updateStateWithLog(
      (prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: t.status === 'Hoàn thành' ? 'Đang thực hiện' : 'Hoàn thành',
              }
            : t
        ),
      }),
      'Nhiệm vụ',
      'TOGGLE_TASK',
      `Đổi trạng thái nhiệm vụ ${taskId}`
    );
  };

  const handleMarkAllRead = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const { group, item } = findMenuMeta(activeMenu);

  const commonProps = {
    state,
    currentYear,
    currentRole,
    onUpdateState: updateStateWithLog,
    onNotify: notify,
  };

  const renderContent = () => {
    switch (activeMenu) {
      case 'dashboard':
        return (
          <DashboardView
            state={state}
            currentYear={currentYear}
            campusFilter={campusFilter}
            onChangeCampusFilter={setCampusFilter}
            currentRole={currentRole}
            onNavigate={setActiveMenu}
            onSaveCover={handleSaveCover}
            onRestoreCover={handleRestoreCover}
            onDeleteCover={handleDeleteCover}
            onToggleTaskStatus={handleToggleTaskStatus}
            onNotify={notify}
          />
        );
      case 'school-info':
        return <SchoolInfoView {...commonProps} />;
      case 'teams':
        return <TeamsView {...commonProps} />;
      case 'students':
        return <StudentsView {...commonProps} />;
      case 'leaders':
        return <LeadersView {...commonProps} />;
      case 'congress':
        return <CongressView {...commonProps} />;
      case 'org-building':
        return <OrgBuildingView {...commonProps} />;
      case 'annual-program':
        return <AnnualProgramView {...commonProps} />;
      case 'monthly-plan':
        return <MonthlyPlanView {...commonProps} />;
      case 'weekly-plan':
        return <WeeklyPlanView {...commonProps} />;
      case 'work-diary':
        return <WorkDiaryView {...commonProps} />;
      case 'activities':
        return <ActivitiesView {...commonProps} />;
      case 'schedule':
        return <ScheduleView {...commonProps} />;
      case 'competitions':
        return <CompetitionView {...commonProps} />;
      case 'movements':
        return <MovementsView {...commonProps} />;
      case 'youth-projects':
        return <YouthProjectsView {...commonProps} />;
      case 'member-training':
        return <MemberTrainingView {...commonProps} />;
      case 'rewards':
        return <RewardsView {...commonProps} />;
      case 'documents':
        return <DocumentsView {...commonProps} />;
      case 'evidences':
        return <EvidencesView {...commonProps} />;
      case 'reports':
        return <ReportsView {...commonProps} />;
      case 'handovers':
        return <HandoversView {...commonProps} />;
      case 'gallery':
        return <GalleryView {...commonProps} />;
      case 'ai-assistant':
        return (
          <AIAssistantView
            {...commonProps}
            onReplaceState={(next) => setState(next)}
            onResetPreview={() => setState(resetToDefaultPreview())}
          />
        );
      case 'legal-basis':
        return (
          <LegalBasisView
            {...commonProps}
            onReplaceState={(next) => setState(next)}
            onResetPreview={() => setState(resetToDefaultPreview())}
          />
        );
      case 'users':
        return (
          <UsersView
            {...commonProps}
            onReplaceState={(next) => setState(next)}
            onResetPreview={() => setState(resetToDefaultPreview())}
          />
        );
      case 'settings':
        return (
          <SettingsView
            {...commonProps}
            onReplaceState={(next) => setState(next)}
            onResetPreview={() => setState(resetToDefaultPreview())}
          />
        );
      case 'backup':
        return (
          <BackupView
            {...commonProps}
            onReplaceState={(next) => setState(next)}
            onResetPreview={() => setState(resetToDefaultPreview())}
          />
        );
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F7F9FC] text-[#243247]">
      <Sidebar
        activeMenu={activeMenu}
        onSelect={setActiveMenu}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          schoolName={state.schoolInfo.schoolName}
          currentYear={currentYear}
          academicYears={state.academicYears}
          onChangeYear={(y) => {
            setCurrentYear(y);
            notify('info', `Đã chuyển sang xem dữ liệu năm học ${y}.`);
          }}
          currentRole={currentRole}
          onChangeRole={(r) => {
            setCurrentRole(r);
            notify('info', `Đã chuyển vai trò xem thử: ${ROLE_LABELS[r]}.`);
          }}
          connectionSettings={state.connectionSettings}
          notifications={state.notifications}
          onMarkAllRead={handleMarkAllRead}
          onNavigate={setActiveMenu}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          pageTitle={item.label}
          groupTitle={group.title}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {renderContent()}
        </main>

        <footer className="px-6 py-4 border-t border-slate-200/70 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-2 no-print">
          <span>
            {state.schoolInfo.unionName} · Sổ Công tác Đội điện tử
          </span>
          <span>
            Năm học {currentYear} · Một nguồn dữ liệu dùng chung
          </span>
        </footer>
      </div>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
