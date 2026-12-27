import { GroupColorKey, MenuId } from '../types';

export interface NavItemConfig {
  id: MenuId;
  label: string;
  iconName: string;
}

export interface NavGroupConfig {
  id: string;
  title: string;
  colorKey: GroupColorKey;
  accentHex: string;
  pastelBg: string;
  hoverBg: string;
  activeBg: string;
  textHex: string;
  ringHex: string;
  items: NavItemConfig[];
}

export const GROUP_COLORS: Record<
  GroupColorKey,
  { accent: string; pastel: string; activeBg: string; text: string; border: string }
> = {
  blue: {
    accent: '#2563EB',
    pastel: 'bg-blue-50',
    activeBg: 'bg-blue-50/90',
    text: 'text-blue-700',
    border: 'border-blue-600',
  },
  teal: {
    accent: '#0D9488',
    pastel: 'bg-teal-50',
    activeBg: 'bg-teal-50/90',
    text: 'text-teal-700',
    border: 'border-teal-600',
  },
  amber: {
    accent: '#D97706',
    pastel: 'bg-amber-50',
    activeBg: 'bg-amber-50/90',
    text: 'text-amber-700',
    border: 'border-amber-600',
  },
  red: {
    accent: '#DB2777',
    pastel: 'bg-pink-50',
    activeBg: 'bg-pink-50/90',
    text: 'text-pink-700',
    border: 'border-pink-600',
  },
  purple: {
    accent: '#7C3AED',
    pastel: 'bg-violet-50',
    activeBg: 'bg-violet-50/90',
    text: 'text-violet-700',
    border: 'border-violet-600',
  },
  green: {
    accent: '#16A34A',
    pastel: 'bg-emerald-50',
    activeBg: 'bg-emerald-50/90',
    text: 'text-emerald-700',
    border: 'border-emerald-600',
  },
};

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'overview',
    title: 'Tổng quan',
    colorKey: 'blue',
    accentHex: '#2563EB',
    pastelBg: '#EFF6FF',
    hoverBg: '#F1F7FF',
    activeBg: '#E0EDFF',
    textHex: '#1D4ED8',
    ringHex: '#BFDBFE',
    items: [
      { id: 'dashboard', label: 'Dashboard', iconName: 'LayoutDashboard' },
      { id: 'school-info', label: 'Thông tin Liên đội', iconName: 'School' },
    ],
  },
  {
    id: 'organization',
    title: 'Tổ chức Đội',
    colorKey: 'teal',
    accentHex: '#0D9488',
    pastelBg: '#F0FDFA',
    hoverBg: '#F0FCF9',
    activeBg: '#D5F7F0',
    textHex: '#0F766E',
    ringHex: '#99F6E4',
    items: [
      { id: 'teams', label: 'Quản lý Chi đội', iconName: 'Users' },
      { id: 'nhi-dong', label: 'Quản lý lớp Nhi đồng', iconName: 'Star' },
      { id: 'nhi-dong-students', label: 'Quản lý học sinh Nhi đồng', iconName: 'Smile' },
      { id: 'students', label: 'Quản lý đội viên', iconName: 'GraduationCap' },
      { id: 'leaders', label: 'Ban Chỉ huy Liên đội', iconName: 'Award' },
      { id: 'congress', label: 'Đại hội Liên đội', iconName: 'Landmark' },
      { id: 'org-building', label: 'Xây dựng tổ chức Đội', iconName: 'Network' },
    ],
  },
  {
    id: 'plans',
    title: 'Kế hoạch & Hoạt động',
    colorKey: 'amber',
    accentHex: '#D97706',
    pastelBg: '#FFFBEB',
    hoverBg: '#FFF9E8',
    activeBg: '#FEF0C7',
    textHex: '#B45309',
    ringHex: '#FDE68A',
    items: [
      { id: 'annual-program', label: 'Chương trình năm học', iconName: 'Compass' },
      { id: 'monthly-plan', label: 'Kế hoạch tháng', iconName: 'CalendarDays' },
      { id: 'weekly-plan', label: 'Kế hoạch tuần', iconName: 'CalendarCheck' },
      { id: 'work-diary', label: 'Nhật ký công tác', iconName: 'NotebookPen' },
      { id: 'activities', label: 'Quản lý hoạt động', iconName: 'Flag' },
      { id: 'schedule', label: 'Lịch công tác', iconName: 'Clock' },
    ],
  },
  {
    id: 'competition',
    title: 'Thi đua & Phong trào',
    colorKey: 'red',
    accentHex: '#DB2777',
    pastelBg: '#FDF2F8',
    hoverBg: '#FEF3F9',
    activeBg: '#FCE2F1',
    textHex: '#BE185D',
    ringHex: '#FBCFE8',
    items: [
      { id: 'competitions', label: 'Quản lý thi đua', iconName: 'Trophy' },
      { id: 'movements', label: 'Phong trào', iconName: 'HeartHandshake' },
      { id: 'youth-projects', label: 'Công trình măng non', iconName: 'Sprout' },
      { id: 'member-training', label: 'Rèn luyện đội viên', iconName: 'Target' },
      { id: 'rewards', label: 'Khen thưởng', iconName: 'Medal' },
    ],
  },
  {
    id: 'records',
    title: 'Hồ sơ & Báo cáo',
    colorKey: 'purple',
    accentHex: '#7C3AED',
    pastelBg: '#F5F3FF',
    hoverBg: '#F7F4FF',
    activeBg: '#EAE3FF',
    textHex: '#6D28D9',
    ringHex: '#DDD6FE',
    items: [
      { id: 'documents', label: 'Văn bản & Tài liệu', iconName: 'FileText' },
      { id: 'evidences', label: 'Minh chứng hoạt động', iconName: 'FolderCheck' },
      { id: 'reports', label: 'Báo cáo thống kê', iconName: 'BarChart3' },
      { id: 'handovers', label: 'Bàn giao dữ liệu', iconName: 'ArrowLeftRight' },
      { id: 'gallery', label: 'Thư viện ảnh truyền thống', iconName: 'Images' },
    ],
  },
  {
    id: 'system',
    title: 'Hệ thống',
    colorKey: 'green',
    accentHex: '#16A34A',
    pastelBg: '#F0FDF4',
    hoverBg: '#F1FCF5',
    activeBg: '#DCFCE7',
    textHex: '#15803D',
    ringHex: '#BBF7D0',
    items: [
      { id: 'ai-assistant', label: 'Trợ lý AI', iconName: 'Sparkles' },
      { id: 'legal-basis', label: 'Căn cứ pháp lý', iconName: 'Scale' },
      { id: 'users', label: 'Quản lý người dùng', iconName: 'ShieldCheck' },
      { id: 'settings', label: 'Cài đặt', iconName: 'Settings' },
      { id: 'backup', label: 'Sao lưu & Phục hồi', iconName: 'DatabaseBackup' },
    ],
  },
];

export const findMenuMeta = (menuId: MenuId) => {
  for (const group of NAV_GROUPS) {
    const item = group.items.find((i) => i.id === menuId);
    if (item) {
      return { group, item };
    }
  }
  return { group: NAV_GROUPS[0], item: NAV_GROUPS[0].items[0] };
};
