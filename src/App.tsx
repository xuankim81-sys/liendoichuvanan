import { useEffect, useState, useCallback, useRef } from 'react';
import { Eye, ShieldCheck } from 'lucide-react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { ToastContainer, ToastMessage } from './components/ConfirmModal';
import { IdentityImageModal, IdentityImageMode } from './components/IdentityImageModal';
import { PasswordModal, PasswordModalIntent } from './components/PasswordModal';
import { getAuthStatus } from './services/authApi';
import { auth } from './services/firebase';
import {
  formatCloudError,
  loadWorkspaceFromCloud,
  saveWorkspaceToCloud,
  signInWithGoogleAccount,
  signOutGoogleAccount,
} from './services/cloudSync';
import { DashboardView } from './views/DashboardView';
import {
  SchoolInfoView,
  TeamsView,
  NhiDongView,
  NhiDongStudentsView,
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
  const [currentRole, setCurrentRole] = useState<UserRole>('VIEWER');
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [passwordConfigured, setPasswordConfigured] = useState<boolean>(false);
  const [passwordEnvManaged, setPasswordEnvManaged] = useState<boolean>(false);
  const [passwordModalIntent, setPasswordModalIntent] = useState<PasswordModalIntent | null>(null);
  const [identityModalMode, setIdentityModalMode] = useState<IdentityImageMode | null>(null);
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');
  const [cloudLastSyncedAt, setCloudLastSyncedAt] = useState<string | null>(null);
  const [cloudSyncError, setCloudSyncError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const syncHashesRef = useRef<Record<string, string>>({});
  const syncRevisionRef = useRef<number>(0);
  const skipNextAutoSyncRef = useRef<boolean>(false);
  const hydratedUidRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    getAuthStatus(adminToken).then((status) => {
      if (!active) return;
      setPasswordConfigured(status.configured);
      setPasswordEnvManaged(status.envManaged);
    });
    return () => {
      active = false;
    };
  }, [adminToken]);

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

  // Listen to Firebase Auth readiness and hydrate cloud workspace once per signed-in session
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCloudUser(user);
      setAuthReady(true);
      if (!user) {
        hydratedUidRef.current = null;
        syncHashesRef.current = {};
        syncRevisionRef.current = 0;
        setCloudSyncStatus('idle');
        setCloudSyncError(null);
        return;
      }
      if (hydratedUidRef.current === user.uid) return;
      hydratedUidRef.current = user.uid;

      if (!user.emailVerified) {
        setCloudSyncStatus('error');
        setCloudSyncError('Email tài khoản Google chưa được xác minh nên chưa thể đồng bộ đám mây.');
        return;
      }

      setCloudSyncStatus('syncing');
      setCloudSyncError(null);
      const loaded = await loadWorkspaceFromCloud(user.uid);
      if (!loaded.ok) {
        setCloudSyncStatus('error');
        setCloudSyncError(loaded.error || 'Không thể tải dữ liệu từ tài khoản.');
        return;
      }
      if (loaded.found && loaded.state) {
        skipNextAutoSyncRef.current = true;
        syncHashesRef.current = loaded.updatedHashes || {};
        syncRevisionRef.current = loaded.revision || 0;
        setState(loaded.state);
        if (loaded.currentYear) setCurrentYear(loaded.currentYear);
        setCloudSyncStatus('synced');
        setCloudLastSyncedAt(
          new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
        );
        notify('success', `Đã tải dữ liệu mới nhất từ tài khoản ${user.email}.`);
      } else {
        setCloudSyncStatus('idle');
      }
    });
    return unsubscribe;
  }, [notify]);

  const handleSignInGoogle = useCallback(async () => {
    try {
      setCloudSyncError(null);
      const user = await signInWithGoogleAccount();
      notify('success', `Đã đăng nhập tài khoản ${user.email}.`);
    } catch (error) {
      const msg = formatCloudError(error);
      setCloudSyncError(msg);
      notify('error', msg);
    }
  }, [notify]);

  const handleSignOutGoogle = useCallback(async () => {
    try {
      await signOutGoogleAccount();
      setCloudLastSyncedAt(null);
      notify('info', 'Đã đăng xuất tài khoản Google. Dữ liệu vẫn được giữ trên máy tính này.');
    } catch (error) {
      notify('error', formatCloudError(error));
    }
  }, [notify]);

  const handleSyncNow = useCallback(async () => {
    if (!cloudUser) {
      await handleSignInGoogle();
      return;
    }
    setCloudSyncStatus('syncing');
    setCloudSyncError(null);
    const res = await saveWorkspaceToCloud(
      cloudUser.uid,
      state,
      currentYear,
      syncHashesRef.current,
      syncRevisionRef.current
    );
    if (res.ok) {
      syncHashesRef.current = res.updatedHashes || syncHashesRef.current;
      syncRevisionRef.current = res.revision || syncRevisionRef.current;
      setCloudSyncStatus('synced');
      setCloudLastSyncedAt(res.syncedAt || null);
      notify('success', 'Đã lưu toàn bộ nội dung lên tài khoản Google và máy tính.');
    } else {
      setCloudSyncStatus('error');
      setCloudSyncError(res.error || 'Lỗi đồng bộ dữ liệu.');
      notify('error', res.error || 'Không thể lưu lên tài khoản.');
    }
  }, [cloudUser, state, currentYear, handleSignInGoogle, notify]);

  const handlePullFromCloud = useCallback(async () => {
    if (!cloudUser) return;
    setCloudSyncStatus('syncing');
    setCloudSyncError(null);
    const loaded = await loadWorkspaceFromCloud(cloudUser.uid);
    if (!loaded.ok) {
      setCloudSyncStatus('error');
      setCloudSyncError(loaded.error || 'Không thể tải dữ liệu.');
      notify('error', loaded.error || 'Không thể tải dữ liệu từ tài khoản.');
      return;
    }
    if (!loaded.found || !loaded.state) {
      setCloudSyncStatus('idle');
      notify('info', 'Tài khoản này chưa có dữ liệu lưu trên đám mây. Nhấn "Lưu lên tài khoản ngay" để đồng bộ.');
      return;
    }
    skipNextAutoSyncRef.current = true;
    syncHashesRef.current = loaded.updatedHashes || {};
    syncRevisionRef.current = loaded.revision || 0;
    setState(loaded.state);
    if (loaded.currentYear) setCurrentYear(loaded.currentYear);
    setCloudSyncStatus('synced');
    setCloudLastSyncedAt(
      new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    );
    notify('success', 'Đã khôi phục dữ liệu mới nhất từ tài khoản Google về máy tính.');
  }, [cloudUser, notify]);

  // Debounced automatic cloud sync when signed in and editing (never writes during read-only view or immediately after hydration)
  useEffect(() => {
    if (!authReady || !cloudUser || !cloudUser.emailVerified) return;
    if (currentRole === 'VIEWER') return;
    if (skipNextAutoSyncRef.current) {
      skipNextAutoSyncRef.current = false;
      return;
    }
    const timer = window.setTimeout(async () => {
      setCloudSyncStatus('syncing');
      const res = await saveWorkspaceToCloud(
        cloudUser.uid,
        state,
        currentYear,
        syncHashesRef.current,
        syncRevisionRef.current
      );
      if (res.ok) {
        syncHashesRef.current = res.updatedHashes || syncHashesRef.current;
        syncRevisionRef.current = res.revision || syncRevisionRef.current;
        setCloudSyncStatus('synced');
        setCloudLastSyncedAt(res.syncedAt || null);
        setCloudSyncError(null);
      } else {
        setCloudSyncStatus('error');
        setCloudSyncError(res.error || 'Không thể đồng bộ tự động.');
      }
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [authReady, cloudUser, currentRole, state, currentYear]);

  const updateStateWithLog = useCallback(
    (
      updater: (prev: AppState) => AppState,
      logModule: string,
      logAction: string,
      logDetail: string
    ) => {
      if (currentRole === 'VIEWER') {
        notify('info', 'Đang ở chế độ Chỉ xem — không thể chỉnh sửa dữ liệu.');
        return;
      }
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
    [currentRole, notify]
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

  const handleSaveBannerText = (yearLabel: string, slogan: string) => {
    updateStateWithLog(
      (prev) => ({
        ...prev,
        schoolInfo: {
          ...prev.schoolInfo,
          bannerYearLabel: yearLabel,
          bannerSlogan: slogan,
        },
      }),
      'Ảnh bìa Liên đội',
      'UPDATE_BANNER_TEXT',
      `Cập nhật năm học "${yearLabel}" và khẩu hiệu "${slogan}"`
    );
    notify('success', 'Đã cập nhật năm học và khẩu hiệu trên ảnh bìa.');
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
    if (currentRole === 'VIEWER' || currentRole === 'GVPT') {
      notify('info', 'Vai trò hiện tại chỉ có quyền xem, không thể đổi trạng thái nhiệm vụ.');
      return;
    }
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

  const canEditIdentity = currentRole === 'ADMIN' || currentRole === 'TPT';
  const isReadOnly = currentRole === 'VIEWER';

  const handleChangeRole = (targetRole: UserRole) => {
    if (targetRole === currentRole) return;
    setPasswordModalIntent({ type: 'switch_role', targetRole });
  };

  const applyRoleChange = (r: UserRole, token?: string | null) => {
    setCurrentRole(r);
    if (r === 'VIEWER' || r === 'GVPT') {
      setAdminToken(null);
      setIdentityModalMode(null);
    } else if (token !== undefined) {
      setAdminToken(token);
    }
    if (r === 'ADMIN') {
      notify('success', 'Đã mở khóa quyền Admin (được phép chỉnh sửa).');
    } else if (r === 'VIEWER') {
      notify('info', 'Đã khóa chỉnh sửa và chuyển sang chế độ Chỉ xem.');
    } else {
      notify('info', `Đã chuyển sang vai trò: ${ROLE_LABELS[r]}.`);
    }
  };

  const handleOpenPasswordModal = () => {
    setPasswordModalIntent(passwordConfigured ? { type: 'change' } : { type: 'setup' });
  };

  const handleSaveIdentityImage = (
    mode: IdentityImageMode,
    dataUrl: string | undefined,
    actionLabel: string
  ) => {
    if (!canEditIdentity) {
      notify('info', 'Đang ở chế độ Chỉ xem — không thể thay đổi hình ảnh.');
      return;
    }
    if (mode === 'avatar') {
      updateStateWithLog(
        (prev) => ({
          ...prev,
          schoolInfo: { ...prev.schoolInfo, tptAvatarUrl: dataUrl },
        }),
        'Nhận diện',
        dataUrl ? 'UPDATE_TPT_AVATAR' : 'RESET_TPT_AVATAR',
        actionLabel
      );
      notify('success', dataUrl ? 'Đã cập nhật ảnh đại diện Tổng phụ trách.' : 'Đã gỡ ảnh đại diện Tổng phụ trách.');
    } else {
      updateStateWithLog(
        (prev) => ({
          ...prev,
          schoolInfo: { ...prev.schoolInfo, emblemUrl: dataUrl },
        }),
        'Nhận diện',
        dataUrl ? 'UPDATE_EMBLEM' : 'RESET_EMBLEM',
        actionLabel
      );
      notify('success', dataUrl ? 'Đã cập nhật ảnh Huy hiệu Măng non.' : 'Đã khôi phục Huy hiệu Măng non mặc định.');
    }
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
            onSaveBannerText={handleSaveBannerText}
            onRestoreCover={handleRestoreCover}
            onDeleteCover={handleDeleteCover}
            onToggleTaskStatus={handleToggleTaskStatus}
            onNotify={notify}
          />
        );
      case 'school-info':
        return (
          <SchoolInfoView
            {...commonProps}
            onOpenAvatarModal={() => setIdentityModalMode('avatar')}
            onOpenEmblemModal={() => setIdentityModalMode('emblem')}
          />
        );
      case 'teams':
        return <TeamsView {...commonProps} />;
      case 'nhi-dong':
        return <NhiDongView {...commonProps} />;
      case 'nhi-dong-students':
        return <NhiDongStudentsView {...commonProps} />;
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
            onOpenAvatarModal={() => setIdentityModalMode('avatar')}
            onOpenEmblemModal={() => setIdentityModalMode('emblem')}
            passwordConfigured={passwordConfigured}
            passwordEnvManaged={passwordEnvManaged}
            onOpenPasswordModal={handleOpenPasswordModal}
            cloudUserEmail={cloudUser?.email || null}
            cloudUserName={cloudUser?.displayName || null}
            cloudSyncStatus={cloudSyncStatus}
            cloudLastSyncedAt={cloudLastSyncedAt}
            cloudSyncError={cloudSyncError}
            onSignInGoogle={handleSignInGoogle}
            onSignOutGoogle={handleSignOutGoogle}
            onSyncNow={handleSyncNow}
            onPullFromCloud={handlePullFromCloud}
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
        emblemUrl={state.schoolInfo.emblemUrl}
        canEditIdentity={canEditIdentity}
        onOpenEmblemModal={() => setIdentityModalMode('emblem')}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          schoolName={state.schoolInfo.schoolName}
          tptName={state.schoolInfo.tptName}
          tptAvatarUrl={state.schoolInfo.tptAvatarUrl}
          canEditIdentity={canEditIdentity}
          onOpenAvatarModal={() => setIdentityModalMode('avatar')}
          onOpenEmblemModal={() => setIdentityModalMode('emblem')}
          passwordConfigured={passwordConfigured}
          passwordEnvManaged={passwordEnvManaged}
          onOpenPasswordModal={handleOpenPasswordModal}
          cloudUserEmail={cloudUser?.email || null}
          cloudUserName={cloudUser?.displayName || null}
          cloudSyncStatus={cloudSyncStatus}
          cloudLastSyncedAt={cloudLastSyncedAt}
          onSignInGoogle={handleSignInGoogle}
          onSignOutGoogle={handleSignOutGoogle}
          onSyncNow={handleSyncNow}
          currentYear={currentYear}
          academicYears={state.academicYears}
          onChangeYear={(y) => {
            setCurrentYear(y);
            notify('info', `Đã chuyển sang xem dữ liệu năm học ${y}.`);
          }}
          currentRole={currentRole}
          onChangeRole={handleChangeRole}
          connectionSettings={state.connectionSettings}
          notifications={state.notifications}
          onMarkAllRead={handleMarkAllRead}
          onNavigate={setActiveMenu}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          pageTitle={item.label}
          groupTitle={group.title}
        />

        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto space-y-4">
          {isReadOnly && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200/90 text-amber-900 text-xs sm:text-[13px] no-print"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Eye className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Đang xem dưới chế độ <strong>Chỉ xem</strong> — mọi thao tác thêm, sửa, xóa và thay đổi hình ảnh đều đã bị khóa.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleChangeRole('ADMIN')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B5FD7] hover:bg-blue-700 text-white text-xs font-semibold shadow-xs transition-colors shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Chuyển sang quyền Admin
              </button>
            </div>
          )}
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

      <IdentityImageModal
        open={identityModalMode !== null}
        mode={identityModalMode || 'avatar'}
        currentUrl={
          identityModalMode === 'emblem'
            ? state.schoolInfo.emblemUrl
            : state.schoolInfo.tptAvatarUrl
        }
        tptName={state.schoolInfo.tptName}
        isProduction={state.connectionSettings.mode === 'PRODUCTION'}
        onClose={() => setIdentityModalMode(null)}
        onSave={(dataUrl, label) => {
          if (identityModalMode) {
            handleSaveIdentityImage(identityModalMode, dataUrl, label);
          }
        }}
        onNotify={notify}
      />

      <PasswordModal
        open={passwordModalIntent !== null}
        intent={passwordModalIntent}
        configured={passwordConfigured}
        envManaged={passwordEnvManaged}
        sessionToken={adminToken}
        onClose={() => setPasswordModalIntent(null)}
        onSuccessSwitch={(targetRole, token) => {
          setPasswordModalIntent(null);
          applyRoleChange(targetRole, token);
        }}
        onSuccessSetup={(token, pendingRole) => {
          setPasswordConfigured(true);
          setPasswordModalIntent(null);
          notify('success', 'Đã thiết lập mật khẩu Admin thành công.');
          if (pendingRole) {
            applyRoleChange(pendingRole, pendingRole === 'VIEWER' || pendingRole === 'GVPT' ? null : token || null);
          }
        }}
        onSuccessChange={(token) => {
          if (token !== undefined) setAdminToken(token);
          setPasswordModalIntent(null);
          notify('success', 'Đã cập nhật mật khẩu quản trị mới.');
        }}
        onSwitchToChangeMode={() => setPasswordModalIntent({ type: 'change' })}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
