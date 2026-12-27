export type UserRole = 'ADMIN' | 'TPT' | 'GVPT' | 'VIEWER';

export type CampusId = 'MAIN' | 'CAMPUS_1' | 'CAMPUS_2';

export type MenuId =
  | 'dashboard'
  | 'school-info'
  | 'teams'
  | 'nhi-dong'
  | 'nhi-dong-students'
  | 'students'
  | 'leaders'
  | 'congress'
  | 'org-building'
  | 'annual-program'
  | 'monthly-plan'
  | 'weekly-plan'
  | 'work-diary'
  | 'activities'
  | 'schedule'
  | 'competitions'
  | 'movements'
  | 'youth-projects'
  | 'member-training'
  | 'rewards'
  | 'documents'
  | 'evidences'
  | 'reports'
  | 'handovers'
  | 'gallery'
  | 'ai-assistant'
  | 'legal-basis'
  | 'users'
  | 'settings'
  | 'backup';

export type GroupColorKey = 'blue' | 'teal' | 'amber' | 'red' | 'purple' | 'green';

export interface Campus {
  id: CampusId;
  code: string;
  name: string;
  shortName: string;
  address: string;
  description: string;
}

export interface AcademicYear {
  id: string;
  label: string;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
  isLocked: boolean;
  theme: string;
}

export interface SchoolInfo {
  unionName: string;
  schoolName: string;
  councilParent: string;
  address: string;
  email: string;
  phone: string;
  tptName: string;
  principalName: string;
  foundedYear: string;
  note: string;
  tptAvatarUrl?: string;
  emblemUrl?: string;
  bannerYearLabel?: string;
  bannerSlogan?: string;
}

export interface CoverImageRecord {
  id: string;
  driveFileId: string;
  fileName: string;
  url: string;
  academicYear: string;
  updatedAt: string;
  updatedBy: string;
  posX: number; // 0-100 %
  posY: number; // 0-100 %
  zoom: number; // 1 - 2.2
  isDefault: boolean;
  note?: string;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  academicYear: string;
  campusId: CampusId | 'ALL';
  capturedDate: string;
  url: string;
  driveFileId?: string;
  activityId?: string;
  caption: string;
  uploadedBy: string;
}

export interface Team {
  id: string;
  code: string;
  name: string;
  grade: 6 | 7 | 8 | 9;
  className: string;
  campusId: CampusId;
  homeroomTeacher: string;
  teamLeaderName: string;
  memberCount: number;
  status: 'Hoạt động' | 'Tạm dừng' | 'Chuyển năm';
  academicYear: string;
}

export interface NhiDongClass {
  id: string;
  code: string;
  name: string;
  grade: 1 | 2 | 3 | 4 | 5;
  className: string;
  campusId: CampusId;
  homeroomTeacher: string;
  starLeaderName: string;
  starCount: number;
  studentCount: number;
  status: 'Hoạt động' | 'Tạm dừng' | 'Chuyển năm';
  academicYear: string;
  note?: string;
}

export interface Student {
  id: string;
  studentCode: string;
  fullName: string;
  className: string;
  teamId: string;
  campusId: CampusId;
  admissionDate: string;
  status: 'Đội viên' | 'Chưa kết nạp' | 'Trưởng thành Đội' | 'Chuyển sinh hoạt';
  trainingResult: string;
  academicYear: string;
}

export interface NhiDongStudent {
  id: string;
  studentCode: string;
  fullName: string;
  className: string;
  nhiDongClassId: string;
  campusId: CampusId;
  joinDate: string;
  status: 'Nhi đồng' | 'Đang sinh hoạt Sao' | 'Chuẩn bị kết nạp Đội' | 'Đã kết nạp Đội' | 'Chuyển trường';
  trainingResult: string;
  academicYear: string;
}

export interface TeamLeader {
  id: string;
  fullName: string;
  position: string;
  teamId: string;
  campusId: CampusId;
  responsibility: string;
  term: string;
  status: 'Đang nhiệm kỳ' | 'Hoàn thành nhiệm kỳ';
  academicYear: string;
}

export interface CongressRecord {
  id: string;
  academicYear: string;
  title: string;
  dateTime: string;
  location: string;
  delegateCount: number;
  agenda: string;
  minutesRef: string;
  resolutionSummary: string;
  electionResult: string;
  recognitionDecision: string;
  followUpItems: string;
  status: 'Đang chuẩn bị' | 'Đã tổ chức' | 'Đã công nhận BCH';
}

export interface AnnualProgramItem {
  id: string;
  academicYear: string;
  theme: string;
  objective: string;
  target: string;
  focusContent: string;
  task: string;
  timeline: string;
  owner: string;
  result: string;
  progress: number;
  status: 'Chưa bắt đầu' | 'Đang thực hiện' | 'Hoàn thành';
}

export interface MonthlyPlan {
  id: string;
  academicYear: string;
  month: number;
  theme: string;
  content: string;
  timeRange: string;
  owner: string;
  campusId: CampusId | 'ALL';
  progress: number;
  result: string;
  note: string;
  status: 'Kế hoạch' | 'Đang triển khai' | 'Hoàn thành';
}

export interface WeeklyPlan {
  id: string;
  academicYear: string;
  weekNumber: number;
  dateText: string;
  content: string;
  owner: string;
  campusId: CampusId | 'ALL';
  status: 'Chưa thực hiện' | 'Đang thực hiện' | 'Hoàn thành';
}

export interface WorkDiaryEntry {
  id: string;
  academicYear: string;
  date: string;
  content: string;
  campusId: CampusId | 'ALL';
  result: string;
  issues: string;
  resolution: string;
  nextStep: string;
  createdBy: string;
}

export interface Activity {
  id: string;
  code: string;
  academicYear: string;
  name: string;
  theme: string;
  date: string;
  campusId: CampusId | 'ALL';
  objective: string;
  content: string;
  participants: string;
  owner: string;
  result: string;
  teamIds: string[];
  linkedPlanId?: string;
  movementId?: string;
  status: 'Dự kiến' | 'Đang triển khai' | 'Đã thực hiện';
  evidenceNote?: string;
}

export interface TaskItem {
  id: string;
  academicYear: string;
  title: string;
  dueDate: string;
  campusId: CampusId | 'ALL';
  owner: string;
  priority: 'Cao' | 'Trung bình' | 'Thường';
  status: 'Chờ xử lý' | 'Đang thực hiện' | 'Hoàn thành';
  linkedActivityId?: string;
}

export interface CompetitionCriteria {
  id: string;
  name: string;
  type: 'BONUS' | 'PENALTY';
  points: number;
  category: string;
  description: string;
}

export interface CompetitionScore {
  id: string;
  academicYear: string;
  weekNumber: number;
  month: number;
  campusId: CampusId;
  teamId: string;
  baseScore: number;
  bonusScore: number;
  penaltyScore: number;
  bonusNote: string;
  penaltyNote: string;
  updatedBy: string;
  updatedAt: string;
}

export interface CompetitionWeekLock {
  academicYear: string;
  weekNumber: number;
  campusId: CampusId | 'ALL';
  isLocked: boolean;
  lockedBy?: string;
  lockedAt?: string;
  reason?: string;
}

export interface CompetitionHistoryEntry {
  id: string;
  academicYear: string;
  weekNumber: number;
  teamId: string;
  campusId: CampusId;
  oldBase: number;
  oldBonus: number;
  oldPenalty: number;
  oldFinal: number;
  newBase: number;
  newBonus: number;
  newPenalty: number;
  newFinal: number;
  changeDetail: string;
  reason: string;
  changedBy: string;
  changedAt: string;
  postLockEdit: boolean;
}

export interface CompetitionConfig {
  defaultBaseScore: number;
  minScoreWarning: number;
  maxBonusPerWeek: number;
  combinedRankingMode: 'BY_CAMPUS' | 'UNIFIED_RAW' | 'WEIGHTED_AVERAGE';
  combinedRuleNote: string;
}

export interface Movement {
  id: string;
  academicYear: string;
  name: string;
  group: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'Đang triển khai' | 'Dự kiến' | 'Hoàn thành';
  linkedActivitiesCount: number;
  isCustom?: boolean;
}

export interface YouthProject {
  id: string;
  academicYear: string;
  name: string;
  level: 'Liên đội' | 'Chi đội';
  campusId: CampusId | 'ALL';
  target: string;
  progress: number;
  owner: string;
  startDate: string;
  status: 'Đang thực hiện' | 'Hoàn thành' | 'Dự kiến';
  note: string;
}

export interface MemberTrainingRecord {
  id: string;
  academicYear: string;
  teamId: string;
  topic: string;
  period: string;
  participantCount: number;
  completedCount: number;
  evidenceNote: string;
  status: 'Đang theo dõi' | 'Đã tổng hợp';
}

export interface RewardRecord {
  id: string;
  academicYear: string;
  scope: 'Tập thể' | 'Cá nhân';
  recipientName: string;
  teamId?: string;
  achievement: string;
  title: string;
  level: string;
  decisionDate: string;
  decisionNumber: string;
  attachmentUrl?: string;
}

export interface DocumentRecord {
  id: string;
  code: string;
  name: string;
  symbol: string;
  issuedDate: string;
  category:
    | 'Văn bản chỉ đạo'
    | 'Chương trình công tác'
    | 'Kế hoạch'
    | 'Báo cáo'
    | 'Nghị quyết'
    | 'Biên bản'
    | 'Quyết định'
    | 'Tài liệu bàn giao'
    | 'Tư liệu truyền thống';
  academicYear: string;
  driveUrl: string;
  updatedBy: string;
  updatedAt: string;
  note?: string;
}

export interface EvidenceRecord {
  id: string;
  title: string;
  activityId: string;
  type: 'Ảnh' | 'Video' | 'PDF' | 'Tài liệu';
  academicYear: string;
  campusId: CampusId | 'ALL';
  driveUrl: string;
  uploadedBy: string;
  uploadedAt: string;
  note?: string;
}

export interface HandoverRecord {
  id: string;
  academicYear: string;
  handoverDate: string;
  fromPerson: string;
  toPerson: string;
  scopeSummary: string;
  includedModules: string[];
  status: 'Nháp' | 'Đã bàn giao' | 'Đã xác nhận';
  note: string;
}

export interface LegalReference {
  id: string;
  symbol: string;
  title: string;
  issuer: string;
  issuedDate: string;
  effectiveStatus: string;
  applicableYear: string;
  summary: string;
  keyRules: string[];
  sourceNote: string;
}

export interface AppUser {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  assignedCampusId: CampusId | 'ALL';
  assignedTeamId?: string;
  status: 'Hoạt động' | 'Khóa';
  lastActive: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  role: UserRole;
  module: string;
  action: string;
  detail: string;
}

export interface BackupLogEntry {
  id: string;
  timestamp: string;
  fileName: string;
  createdBy: string;
  recordCount: number;
  note: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  read: boolean;
  targetMenu?: MenuId;
}

export interface ConnectionSettings {
  mode: 'PREVIEW' | 'PRODUCTION';
  gasWebAppUrl: string;
  spreadsheetId: string;
  driveFolderId: string;
  lastSyncedAt?: string;
}

export interface AppState {
  schoolInfo: SchoolInfo;
  academicYears: AcademicYear[];
  campuses: Campus[];
  coverImages: CoverImageRecord[];
  galleryPhotos: GalleryPhoto[];
  teams: Team[];
  nhiDongClasses: NhiDongClass[];
  nhiDongStudents: NhiDongStudent[];
  students: Student[];
  leaders: TeamLeader[];
  congressRecords: CongressRecord[];
  annualProgram: AnnualProgramItem[];
  monthlyPlans: MonthlyPlan[];
  weeklyPlans: WeeklyPlan[];
  workDiary: WorkDiaryEntry[];
  activities: Activity[];
  tasks: TaskItem[];
  competitionCriteria: CompetitionCriteria[];
  competitionScores: CompetitionScore[];
  competitionWeekLocks: CompetitionWeekLock[];
  competitionHistory: CompetitionHistoryEntry[];
  competitionConfig: CompetitionConfig;
  movements: Movement[];
  youthProjects: YouthProject[];
  memberTraining: MemberTrainingRecord[];
  rewards: RewardRecord[];
  documents: DocumentRecord[];
  evidences: EvidenceRecord[];
  handovers: HandoverRecord[];
  legalReferences: LegalReference[];
  users: AppUser[];
  auditLogs: AuditLogEntry[];
  backupLogs: BackupLogEntry[];
  notifications: NotificationItem[];
  connectionSettings: ConnectionSettings;
}
