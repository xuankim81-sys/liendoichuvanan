import React, { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  School,
  Users,
  GraduationCap,
  Award,
  Landmark,
  Network,
  Compass,
  CalendarDays,
  CalendarCheck,
  NotebookPen,
  Flag,
  Clock,
  Trophy,
  HeartHandshake,
  Sprout,
  Target,
  Medal,
  FileText,
  FolderCheck,
  BarChart3,
  ArrowLeftRight,
  Images,
  Sparkles,
  Scale,
  ShieldCheck,
  Settings,
  DatabaseBackup,
  ChevronDown,
  ChevronsLeft,
  ChevronsRight,
  X,
  Home,
  FileStack,
  Cpu,
  Camera,
  Star,
  Smile,
} from 'lucide-react';
import { NAV_GROUPS } from '../data/navigation';
import { MenuId } from '../types';
import { DefaultMangNonEmblem } from './IdentityImageModal';

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  School,
  Users,
  GraduationCap,
  Award,
  Landmark,
  Network,
  Compass,
  CalendarDays,
  CalendarCheck,
  NotebookPen,
  Flag,
  Clock,
  Trophy,
  HeartHandshake,
  Sprout,
  Target,
  Medal,
  FileText,
  FolderCheck,
  BarChart3,
  ArrowLeftRight,
  Images,
  Sparkles,
  Scale,
  ShieldCheck,
  Settings,
  DatabaseBackup,
  Star,
  Smile,
};

const GROUP_ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  overview: Home,
  organization: Users,
  plans: CalendarDays,
  competition: Trophy,
  records: FileStack,
  system: Cpu,
};

const OPEN_GROUPS_STORAGE_KEY = 'cva_sidebar_open_groups_v1';

interface TooltipState {
  label: string;
  groupTitle: string;
  accentHex: string;
  top: number;
  left: number;
}

interface SidebarProps {
  activeMenu: MenuId;
  onSelect: (menu: MenuId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  emblemUrl?: string;
  canEditIdentity?: boolean;
  onOpenEmblemModal?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeMenu,
  onSelect,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  emblemUrl,
  canEditIdentity = false,
  onOpenEmblemModal,
}) => {
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => {
    const defaults: Record<string, boolean> = {};
    NAV_GROUPS.forEach((g) => {
      defaults[g.id] = true;
    });
    try {
      const saved = localStorage.getItem(OPEN_GROUPS_STORAGE_KEY);
      if (saved) {
        return { ...defaults, ...JSON.parse(saved) };
      }
    } catch {
      // Ignore storage errors
    }
    return defaults;
  });

  const [tooltip, setTooltip] = useState<TooltipState | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(OPEN_GROUPS_STORAGE_KEY, JSON.stringify(openGroups));
    } catch {
      // Ignore storage errors
    }
  }, [openGroups]);

  useEffect(() => {
    if (!collapsed) setTooltip(null);
  }, [collapsed]);

  useEffect(() => {
    const owner = NAV_GROUPS.find((g) => g.items.some((i) => i.id === activeMenu));
    if (owner && openGroups[owner.id] === false) {
      setOpenGroups((prev) => ({ ...prev, [owner.id]: true }));
    }
  }, [activeMenu]);

  const toggleGroup = (id: string) => {
    setOpenGroups((prev) => ({ ...prev, [id]: prev[id] === false }));
  };

  const showTooltip = (
    e: React.MouseEvent<HTMLElement> | React.FocusEvent<HTMLElement>,
    label: string,
    groupTitle: string,
    accentHex: string
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setTooltip({
      label,
      groupTitle,
      accentHex,
      top: rect.top + rect.height / 2,
      left: rect.right + 10,
    });
  };

  const hideTooltip = () => setTooltip(null);

  /* Huy hiệu Măng non badge (frameless object-contain for uploaded image, default crest SVG otherwise) */
  const renderBrandEmblem = (compact = false) => {
    if (emblemUrl) {
      return (
        <div
          className={`${
            compact ? 'w-11 h-11' : 'w-16 h-16'
          } flex items-center justify-center shrink-0`}
        >
          <img
            src={emblemUrl}
            alt="Huy hiệu Măng non"
            className="w-full h-full object-contain"
          />
        </div>
      );
    }
    return (
      <div
        className={`${
          compact ? 'w-11 h-11' : 'w-14 h-14'
        } rounded-full bg-gradient-to-b from-[#EF4444] to-[#B91C1C] flex items-center justify-center shrink-0 overflow-hidden`}
      >
        <DefaultMangNonEmblem className={compact ? 'w-7 h-7' : 'w-9 h-9'} />
      </div>
    );
  };

  const renderSidebarBody = (isMobileDrawer = false) => {
    const isCollapsed = !isMobileDrawer && collapsed;

    return (
      <div className="relative flex flex-col h-full bg-white border-r border-slate-200/85 select-none overflow-hidden">
        {/* Top Centered Logo Block */}
        <div
          className={`relative flex flex-col items-center justify-center border-b border-slate-200/75 bg-gradient-to-b from-white to-[#F7FBFF] shrink-0 ${
            isCollapsed ? 'px-2 py-3.5' : 'px-4 pt-4 pb-3.5'
          }`}
        >
          {/* Floating collapse / close button top-right */}
          {!isMobileDrawer && !isCollapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Thu gọn thanh menu"
              aria-label="Thu gọn thanh menu"
              className="absolute top-3 right-3 w-7 h-7 rounded-lg bg-slate-100/90 hover:bg-blue-100 text-slate-600 hover:text-[#0B5FD7] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>
          )}
          {isMobileDrawer && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Đóng menu"
              className="absolute top-3 right-3 w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {!isCollapsed ? (
            <div className="flex flex-col items-center gap-2 text-center">
              <div className="relative group/emblem">
                <button
                  type="button"
                  onClick={() => {
                    onSelect('dashboard');
                    if (isMobileDrawer) onCloseMobile();
                  }}
                  className="block rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
                  aria-label="Về trang Tổng quan"
                >
                  {renderBrandEmblem(false)}
                </button>
                {canEditIdentity && onOpenEmblemModal && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenEmblemModal();
                    }}
                    title="Thay ảnh Huy hiệu Măng non"
                    aria-label="Thay ảnh Huy hiệu Măng non"
                    className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-white hover:bg-blue-50 text-[#0B5FD7] border border-blue-200 shadow-sm flex items-center justify-center transition-transform duration-150 hover:scale-110 cursor-pointer"
                  >
                    <Camera className="w-3 h-3" />
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelect('dashboard');
                  if (isMobileDrawer) onCloseMobile();
                }}
                className="leading-tight cursor-pointer group focus:outline-none"
              >
                <div className="text-[16px] font-bold tracking-tight text-[#0B5FD7] group-hover:text-blue-700 transition-colors">
                  SỔ CÔNG TÁC ĐỘI
                </div>
                <div className="text-[10.5px] font-bold tracking-wider text-[#DC2626] mt-0.5">
                  TH &amp; THCS CHU VĂN AN
                </div>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              onMouseEnter={(e) =>
                showTooltip(e, 'Sổ Công tác Đội — TH & THCS Chu Văn An', 'Mở rộng menu', '#0B5FD7')
              }
              onMouseLeave={hideTooltip}
              onFocus={(e) =>
                showTooltip(e, 'Sổ Công tác Đội — TH & THCS Chu Văn An', 'Mở rộng menu', '#0B5FD7')
              }
              onBlur={hideTooltip}
              aria-label="Mở rộng thanh menu"
              className="cursor-pointer transition-transform duration-150 hover:scale-105"
            >
              {renderBrandEmblem(true)}
            </button>
          )}
        </div>

        {/* Navigation Groups */}
        <nav
          className={`relative z-10 flex-1 overflow-y-auto custom-scrollbar py-3 ${
            isCollapsed ? 'px-2 space-y-2' : 'px-3 space-y-3'
          }`}
          aria-label="Điều hướng phân hệ"
        >
          {NAV_GROUPS.map((group) => {
            const isOpen = openGroups[group.id] !== false;
            const hasActiveChild = group.items.some((i) => i.id === activeMenu);
            const GroupIcon = GROUP_ICON_MAP[group.id] || Home;

            return (
              <div key={group.id} className="space-y-1">
                {!isCollapsed ? (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-2 px-1.5 py-1.5 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        style={{ backgroundColor: group.accentHex }}
                        className="w-6 h-6 rounded-md text-white flex items-center justify-center shrink-0 shadow-xs"
                      >
                        <GroupIcon className="w-3.5 h-3.5 stroke-[2.2]" />
                      </span>
                      <span
                        style={{ color: group.textHex }}
                        className="text-[12px] font-bold tracking-wide uppercase truncate"
                      >
                        {group.title}
                      </span>
                    </span>
                    <ChevronDown
                      style={{ color: group.accentHex }}
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-0' : '-rotate-90'
                      }`}
                    />
                  </button>
                ) : (
                  <div className="flex justify-center py-0.5">
                    <span
                      aria-hidden="true"
                      style={{ backgroundColor: hasActiveChild ? group.accentHex : '#E2E8F0' }}
                      className="w-7 h-[2px] rounded-full transition-colors"
                    />
                  </div>
                )}

                {(isOpen || isCollapsed) && (
                  <div className={isCollapsed ? 'space-y-1' : 'space-y-0.5 pl-1'}>
                    {group.items.map((item) => {
                      const Icon = ICON_MAP[item.iconName] || LayoutDashboard;
                      const isActive = activeMenu === item.id;
                      const cssVars = {
                        '--sb-hover-bg': group.hoverBg,
                        '--sb-active-bg': group.activeBg,
                        '--sb-text': group.textHex,
                      } as React.CSSProperties;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          data-active={isActive ? 'true' : 'false'}
                          onClick={() => {
                            onSelect(item.id);
                            if (isMobileDrawer) onCloseMobile();
                          }}
                          onMouseEnter={
                            isCollapsed
                              ? (e) => showTooltip(e, item.label, group.title, group.accentHex)
                              : undefined
                          }
                          onMouseLeave={isCollapsed ? hideTooltip : undefined}
                          onFocus={
                            isCollapsed
                              ? (e) => showTooltip(e, item.label, group.title, group.accentHex)
                              : undefined
                          }
                          onBlur={isCollapsed ? hideTooltip : undefined}
                          title={isCollapsed ? undefined : item.label}
                          style={cssVars}
                          className={`sidebar-nav-item group/btn relative w-full flex items-center rounded-xl transition-all duration-150 ease-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/35 ${
                            isCollapsed ? 'justify-center p-1.5' : 'gap-2.5 px-2.5 py-2'
                          } ${
                            isActive
                              ? 'font-semibold'
                              : 'text-[#243247]/90 font-medium'
                          }`}
                        >
                          {isActive && (
                            <span
                              aria-hidden="true"
                              style={{ backgroundColor: group.accentHex }}
                              className="absolute left-0 top-2 bottom-2 w-[3.5px] rounded-r-full"
                            />
                          )}

                          <span
                            style={{
                              backgroundColor: isActive ? '#FFFFFF' : group.pastelBg,
                              color: group.accentHex,
                            }}
                            className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-transform duration-150 ${
                              isActive ? 'shadow-xs' : 'group-hover/btn:scale-105'
                            }`}
                          >
                            <Icon className="w-[15px] h-[15px] stroke-[2]" />
                          </span>

                          {!isCollapsed && (
                            <span className="text-[13px] truncate whitespace-nowrap leading-snug flex-1 text-left">
                              {item.label}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Expand button when collapsed */}
        {isCollapsed && (
          <div className="relative z-10 p-2.5 border-t border-slate-200/70 bg-white/80 shrink-0">
            <button
              type="button"
              onClick={onToggleCollapse}
              onMouseEnter={(e) => showTooltip(e, 'Mở rộng thanh menu', 'Điều hướng', '#0B5FD7')}
              onMouseLeave={hideTooltip}
              className="w-full h-9 flex items-center justify-center rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0B5FD7] transition-colors cursor-pointer"
              aria-label="Mở rộng thanh menu"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Decorative subtle sky-blue wave footer matching reference */}
        <div
          aria-hidden="true"
          className="pointer-events-none h-16 -mt-8 shrink-0 relative overflow-hidden"
        >
          <svg
            viewBox="0 0 264 64"
            preserveAspectRatio="none"
            className="w-full h-full"
          >
            <path
              d="M0 32 C60 12, 110 52, 180 28 C215 16, 240 24, 264 18 L264 64 L0 64 Z"
              fill="#E0F2FE"
              fillOpacity="0.65"
            />
            <path
              d="M0 44 C70 26, 130 60, 210 38 C235 32, 250 34, 264 32 L264 64 L0 64 Z"
              fill="#BAE6FD"
              fillOpacity="0.55"
            />
          </svg>
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={`hidden md:block shrink-0 h-screen sticky top-0 transition-[width] duration-200 ease-out z-20 no-print ${
          collapsed ? 'w-[72px]' : 'w-[264px]'
        }`}
      >
        {renderSidebarBody(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1.5px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full shadow-2xl z-10">
            {renderSidebarBody(true)}
          </aside>
        </div>
      )}

      {collapsed && tooltip && (
        <div
          role="tooltip"
          style={{
            top: tooltip.top,
            left: tooltip.left,
            transform: 'translateY(-50%)',
          }}
          className="hidden md:flex fixed z-50 pointer-events-none items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1E293B] text-white shadow-lg border border-slate-700/80 whitespace-nowrap"
        >
          <span
            aria-hidden="true"
            style={{ backgroundColor: tooltip.accentHex }}
            className="w-2 h-2 rounded-full shrink-0"
          />
          <div className="flex flex-col leading-tight">
            <span className="text-[12.5px] font-semibold">{tooltip.label}</span>
            <span className="text-[10px] text-slate-300">{tooltip.groupTitle}</span>
          </div>
        </div>
      )}
    </>
  );
};
