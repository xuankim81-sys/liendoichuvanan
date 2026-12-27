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

      {/* Right zone: Connection Pill, Notifications, Account, Settings */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Connection status pill (honest Preview vs Production) */}
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          title="Nhấn để xem cấu hình kết nối Google Sheets & Apps Script"
          className={`hidden lg:inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-semibold shadow-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isProdConnected
              ? 'bg-[#16A34A] hover:bg-emerald-600 text-white'
              : 'bg-amber-500 hover:bg-amber-600 text-white'
          }`}
        >
          {isProdConnected ? (
            <CheckCircle2 className="w-3.5 h-3.5" />
          ) : (
            <AlertCircle className="w-3.5 h-3.5" />
          )}
          <span>{isProdConnected ? 'Đã kết nối' : 'Xem trước (mẫu)'}</span>
        </button>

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
            <div className="w-8 h-8 rounded-full bg-white text-[#0B5FD7] flex items-center justify-center shrink-0 shadow-xs ring-2 ring-white/40">
              <UserCheck className="w-4 h-4" />
            </div>
            <div className="hidden md:flex flex-col items-start leading-tight text-left">
              <span className="text-[12.5px] font-semibold text-white whitespace-nowrap">
                Tổng phụ trách
              </span>
              <span className="text-[11px] text-blue-100 whitespace-nowrap">
                {ROLE_LABELS[currentRole]}
              </span>
            </div>
            <ChevronDown className="hidden md:block w-3.5 h-3.5 text-white/80" />
          </button>

          {accountOpen && (
            <div className="absolute right-0 mt-2 w-64 rounded-xl bg-white text-[#243247] border border-slate-200 shadow-xl p-2 z-40">
              <div className="px-2.5 py-2 border-b border-slate-100 mb-1">
                <div className="text-xs font-semibold text-[#243247]">Chuyển vai trò xem thử</div>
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
                      ? 'bg-blue-50 text-[#2563EB] font-semibold'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{ROLE_LABELS[role]}</span>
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
