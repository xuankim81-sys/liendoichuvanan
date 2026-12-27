import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  Menu,
  Settings,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Calendar,
  ChevronDown,
  CheckCheck,
  School,
  Camera,
  Award,
  Eye,
  ShieldCheck,
  Lock,
  KeyRound,
  Cloud,
  CloudOff,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
} from 'lucide-react';
import {
  AcademicYear,
  ConnectionSettings,
  MenuId,
  NotificationItem,
  UserRole,
} from '../types';
import { ROLE_LABELS } from '../utils/permissions';

interface HeaderProps {
  schoolName: string;
  tptName?: string;
  tptAvatarUrl?: string;
  canEditIdentity?: boolean;
  onOpenAvatarModal?: () => void;
  onOpenEmblemModal?: () => void;
  passwordConfigured?: boolean;
  passwordEnvManaged?: boolean;
  onOpenPasswordModal?: () => void;
  cloudUserEmail?: string | null;
  cloudUserName?: string | null;
  cloudSyncStatus?: 'idle' | 'syncing' | 'synced' | 'error';
  cloudLastSyncedAt?: string | null;
  onSignInGoogle?: () => void;
  onSignOutGoogle?: () => void;
  onSyncNow?: () => void;
  currentYear: string;
  academicYears: AcademicYear[];
  onChangeYear: (yearLabel: string) => void;
  currentRole: UserRole;
  onChangeRole: (role: UserRole) => void;
  connectionSettings: ConnectionSettings;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onNavigate: (menu: MenuId) => void;
  onOpenMobileMenu: () => void;
  pageTitle: string;
  groupTitle: string;
}

export const Header: React.FC<HeaderProps> = ({
  schoolName,
  tptName,
  tptAvatarUrl,
  canEditIdentity = false,
  onOpenAvatarModal,
  onOpenEmblemModal,
  passwordConfigured = false,
  passwordEnvManaged = false,
  onOpenPasswordModal,
  cloudUserEmail = null,
  cloudUserName = null,
  cloudSyncStatus = 'idle',
  cloudLastSyncedAt = null,
  onSignInGoogle,
  onSignOutGoogle,
  onSyncNow,
  currentYear,
  academicYears,
  onChangeYear,
  currentRole,
  onChangeRole,
  connectionSettings,
  notifications,
  onMarkAllRead,
  onNavigate,
  onOpenMobileMenu,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const accRef = useRef<HTMLDivElement>(null);

  const unreadCount = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (accRef.current && !accRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const isProdConnected =
    connectionSettings.mode === 'PRODUCTION' && Boolean(connectionSettings.gasWebAppUrl?.trim());

  return (
    <header className="sticky top-0 z-30 h-16 bg-gradient-to-r from-[#0B5FD7] via-[#1366DA] to-[#0E74E8] text-white shadow-sm px-4 lg:px-6 flex items-center justify-between gap-3 no-print">
      {/* Left zone: Hamburger + School Name + Academic Year Pill */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="md:hidden p-2 -ml-1 rounded-lg text-white hover:bg-white/15 transition-colors cursor-pointer"
          aria-label="Mở menu điều hướng"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('dashboard')}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
            <School className="w-[18px] h-[18px] text-white" />
          </span>
          <span className="text-[15px] sm:text-base font-bold tracking-tight text-white truncate whitespace-nowrap">
            {schoolName}
          </span>
        </button>

        <span aria-hidden="true" className="hidden sm:block h-5 w-px bg-white/30 mx-1 shrink-0" />

        {/* Academic Year White Pill Dropdown */}
        <div className="hidden sm:flex items-center relative">
          <Calendar className="w-4 h-4 text-[#0B5FD7] absolute left-3 pointer-events-none" />
          <label className="sr-only" htmlFor="header-year-select">Năm học đang sử dụng</label>
          <select
            id="header-year-select"
            value={currentYear}
            onChange={(e) => onChangeYear(e.target.value)}
            className="appearance-none h-9 pl-9 pr-8 rounded-full bg-white text-[#1E3A8A] text-[13px] font-semibold shadow-xs focus:outline-none focus:ring-2 focus:ring-white/60 cursor-pointer"
          >
            {academicYears.map((y) => (
              <option key={y.id} value={y.label}>
                Năm học: {y.label}{y.isLocked ? ' (Khóa)' : ''}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#1E3A8A] absolute right-2.5 pointer-events-none" />
        </div>
      </div>

      {/* Right zone: Quick Admin/Read-Only toggle, Connection Pill, Notifications, Account, Settings */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Quick Admin (Edit) / Chỉ xem (Read-Only) Segmented Switch */}
        <div
          role="group"
          aria-label="Chế độ quyền truy cập"
          className="hidden md:flex items-center p-0.5 rounded-full bg-black/15 border border-white/25 backdrop-blur-xs shrink-0"
        >
          <button
            type="button"
            onClick={() => onChangeRole('ADMIN')}
            aria-pressed={currentRole === 'ADMIN'}
            title="Chế độ Admin: toàn quyền thêm, sửa, xóa và thay đổi hình ảnh"
            className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[11.5px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
              currentRole === 'ADMIN'
                ? 'bg-white text-[#0B5FD7] shadow-xs'
                : 'text-white/90 hover:text-white hover:bg-white/10'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeRole('VIEWER')}
            aria-pressed={currentRole === 'VIEWER'}
            title="Chế độ Chỉ xem: khóa toàn bộ thao tác thêm, sửa, xóa"
            className={`inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-[11.5px] font-semibold transition-all whitespace-nowrap cursor-pointer ${
              currentRole === 'VIEWER'
                ? 'bg-amber-400 text-slate-900 shadow-xs'
                : 'text-white/90 hover:text-white hover:bg-white/10'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Chỉ xem</span>
          </button>
        </div>

        {/* Cloud Account Sync Pill */}
        {cloudUserEmail ? (
          <button
            type="button"
            onClick={() => (onSyncNow ? onSyncNow() : onNavigate('settings'))}
            title={
              cloudSyncStatus === 'synced' && cloudLastSyncedAt
                ? `Đã lưu lên tài khoản ${cloudUserEmail} lúc ${cloudLastSyncedAt} — nhấn để đồng bộ lại`
                : `Đang đăng nhập: ${cloudUserEmail} — nhấn để lưu lên tài khoản`
            }
            className={`hidden xl:inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              cloudSyncStatus === 'error'
                ? 'bg-rose-500 hover:bg-rose-600 text-white'
                : cloudSyncStatus === 'syncing'
                ? 'bg-sky-500 text-white'
                : 'bg-[#16A34A] hover:bg-emerald-600 text-white'
            }`}
          >
            {cloudSyncStatus === 'syncing' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : cloudSyncStatus === 'error' ? (
              <CloudOff className="w-3.5 h-3.5" />
            ) : (
              <Cloud className="w-3.5 h-3.5" />
            )}
            <span>
              {cloudSyncStatus === 'syncing'
                ? 'Đang lưu...'
                : cloudSyncStatus === 'error'
                ? 'Lỗi đồng bộ'
                : 'Đã lưu tài khoản'}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => (onSignInGoogle ? onSignInGoogle() : onNavigate('settings'))}
            title="Đăng nhập Google để lưu vĩnh viễn dữ liệu trên tài khoản và đồng bộ khi đổi máy/deploy Vercel"
            className="hidden xl:inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-900 shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isProdConnected ? <CheckCircle2 className="w-3.5 h-3.5" /> : <LogIn className="w-3.5 h-3.5" />}
            <span>Lưu tài khoản</span>
          </button>
        )}

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((o) => !o)}
            className="relative w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/15 transition-colors cursor-pointer"
            aria-label="Thông báo"
          >
            <Bell className="w-[19px] h-[19px]" />
            {unreadCount > 0 && (
              <span className="absolute top-0.5 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#EF4444] text-white text-[10px] font-bold flex items-center justify-center leading-none tabular-nums ring-2 ring-[#0E6BE0]">
                {unreadCount}
              </span>
            )}
          </button>
          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl bg-white text-[#243247] border border-slate-200 shadow-xl overflow-hidden z-40">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
                <span className="text-sm font-semibold text-[#243247]">Thông báo</span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:underline cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Đã đọc tất cả
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto custom-scrollbar divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-slate-500">Không có thông báo mới</p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        if (n.targetMenu) onNavigate(n.targetMenu);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${
                        !n.read ? 'bg-blue-50/50' : ''
                      }`}
                    >
                      <div className="text-[13px] font-medium text-[#243247]">{n.title}</div>
                      <p className="text-xs text-slate-600 mt-0.5 leading-snug">{n.message}</p>
                      <div className="text-[11px] text-slate-400 mt-1 tabular-nums">{n.createdAt}</div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Account & Role switcher */}
        <div className="relative" ref={accRef}>
          <button
            type="button"
            onClick={() => setAccountOpen((o) => !o)}
            className="flex items-center gap-2 pl-1 pr-2.5 h-10 rounded-full hover:bg-white/15 transition-colors cursor-pointer"
          >
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 overflow-hidden ${
                tptAvatarUrl ? '' : 'bg-white/95 text-[#0B5FD7]'
              }`}
            >
              {tptAvatarUrl ? (
                <img
                  src={tptAvatarUrl}
                  alt={tptName || 'Tổng phụ trách Đội'}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <UserCheck className="w-[18px] h-[18px]" />
              )}
            </div>
            <div className="hidden md:flex flex-col items-start leading-tight text-left max-w-[140px]">
              <span className="text-[12.5px] font-semibold text-white truncate max-w-full">
                {tptName && tptName !== 'Giáo viên Tổng phụ trách Đội' ? tptName : 'Tổng phụ trách'}
              </span>
              <span className="text-[11px] text-blue-100 whitespace-nowrap">
                {ROLE_LABELS[currentRole]}
              </span>
            </div>
            <ChevronDown className="hidden md:block w-3.5 h-3.5 text-white/80" />
          </button>

          {accountOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl bg-white text-[#243247] border border-slate-200 shadow-xl p-2 z-40">
              {/* Google Account Cloud Persistence Section */}
              <div className="pb-2 mb-2 border-b border-slate-100 space-y-1">
                <div className="px-2.5 pt-1 pb-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Lưu trữ đám mây (tài khoản)
                </div>
                {cloudUserEmail ? (
                  <>
                    <div className="px-2.5 py-1.5 rounded-lg bg-emerald-50/70 border border-emerald-100">
                      <div className="text-xs font-semibold text-emerald-900 truncate">
                        {cloudUserName || 'Tài khoản Google'}
                      </div>
                      <div className="text-[11px] text-emerald-700 truncate">{cloudUserEmail}</div>
                    </div>
                    {onSyncNow && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          onSyncNow();
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium text-[#1E293B] hover:bg-blue-50 hover:text-[#0B5FD7] transition-colors cursor-pointer text-left"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#0B5FD7]" />
                        <span>Lưu lên tài khoản ngay</span>
                      </button>
                    )}
                    {onSignOutGoogle && (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          onSignOutGoogle();
                        }}
                        className="w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-[12.5px] font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer text-left"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Đăng xuất tài khoản Google</span>
                      </button>
                    )}
                  </>
                ) : (
                  onSignInGoogle && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        onSignInGoogle();
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-semibold bg-[#0B5FD7] hover:bg-blue-700 text-white transition-colors cursor-pointer text-left"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>Đăng nhập Google lưu vĩnh viễn</span>
                    </button>
                  )
                )}
              </div>

              {canEditIdentity && (onOpenAvatarModal || onOpenEmblemModal) && (
                <div className="pb-2 mb-2 border-b border-slate-100 space-y-1">
                  <div className="px-2.5 pt-1 pb-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                    Hình ảnh nhận diện
                  </div>
                  {onOpenAvatarModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        onOpenAvatarModal();
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-[#1E293B] hover:bg-blue-50 hover:text-[#0B5FD7] transition-colors cursor-pointer text-left"
                    >
                      <span className="w-7 h-7 rounded-lg bg-blue-50 text-[#0B5FD7] flex items-center justify-center shrink-0">
                        <Camera className="w-4 h-4" />
                      </span>
                      <span>Thay ảnh Tổng phụ trách</span>
                    </button>
                  )}
                  {onOpenEmblemModal && (
                    <button
                      type="button"
                      onClick={() => {
                        setAccountOpen(false);
                        onOpenEmblemModal();
                      }}
                      className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-[#1E293B] hover:bg-amber-50 hover:text-amber-700 transition-colors cursor-pointer text-left"
                    >
                      <span className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <Award className="w-4 h-4" />
                      </span>
                      <span>Thay ảnh Huy hiệu Măng non</span>
                    </button>
                  )}
                </div>
              )}

              {onOpenPasswordModal && (
                <div className="pb-2 mb-2 border-b border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setAccountOpen(false);
                      onOpenPasswordModal();
                    }}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-[#1E293B] hover:bg-slate-50 transition-colors cursor-pointer text-left"
                  >
                    <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                      <KeyRound className="w-4 h-4" />
                    </span>
                    <span className="flex-1 min-w-0 truncate">
                      {!passwordConfigured
                        ? 'Thiết lập mật khẩu Admin'
                        : passwordEnvManaged
                        ? 'Thông tin mật khẩu máy chủ'
                        : 'Đổi mật khẩu Admin'}
                    </span>
                  </button>
                </div>
              )}

              <div className="px-2.5 py-1.5 mb-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#243247]">Chế độ & Vai trò xem thử</span>
                  {currentRole === 'VIEWER' ? (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-full">
                      <Lock className="w-2.5 h-2.5" /> Khóa sửa
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded-full">
                      <ShieldCheck className="w-2.5 h-2.5" /> Được sửa
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Kiểm tra phân quyền giao diện (backend Apps Script kiểm tra độc lập)
                </div>
              </div>
              {(['ADMIN', 'TPT', 'GVPT', 'VIEWER'] as UserRole[]).map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => {
                    onChangeRole(role);
                    setAccountOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] transition-colors cursor-pointer ${
                    currentRole === role
                      ? role === 'VIEWER'
                        ? 'bg-amber-50 text-amber-800 font-semibold'
                        : 'bg-blue-50 text-[#2563EB] font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>
                    {ROLE_LABELS[role]}
                    {role === 'ADMIN' ? ' (chỉnh sửa)' : role === 'VIEWER' ? ' (không sửa)' : ''}
                  </span>
                  {currentRole === role && <span className="text-[11px]">Đang chọn</span>}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Settings */}
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="w-9 h-9 rounded-full flex items-center justify-center text-white hover:bg-white/15 transition-colors cursor-pointer"
          aria-label="Cài đặt"
          title="Cài đặt hệ thống"
        >
          <Settings className="w-[19px] h-[19px]" />
        </button>
      </div>
    </header>
  );
};
