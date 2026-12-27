/**
 * Config.gs — Cấu hình hệ thống Sổ Công tác Đội điện tử
 * Liên đội Trường THCS Chu Văn An (3 điểm trường, năm học 2026–2027)
 * Lưu SPREADSHEET_ID và DRIVE_ROOT_FOLDER_ID trong PropertiesService (không hardcode mật khẩu).
 */

const APP_CONFIG = {
  APP_NAME: 'Sổ Công tác Đội điện tử - THCS Chu Văn An',
  DEFAULT_YEAR: '2026–2027',
  TIMEZONE: 'Asia/Ho_Chi_Minh',
  ROLES: {
    ADMIN: 'ADMIN',
    TPT: 'TPT',
    GVPT: 'GVPT',
    VIEWER: 'VIEWER',
  },
  CAMPUSES: [
    { campus_id: 'MAIN', code: 'DC', name: 'Điểm chính', short_name: 'Điểm chính' },
    { campus_id: 'CAMPUS_1', code: 'DT1', name: 'Điểm trường 1', short_name: 'Điểm trường 1' },
    { campus_id: 'CAMPUS_2', code: 'DT2', name: 'Điểm trường 2', short_name: 'Điểm trường 2' },
  ],
};

const SHEET_DEFINITIONS = {
  '00_CONFIG': ['config_key', 'config_value', 'group_name', 'description', 'updated_at', 'updated_by'],
  '01_USERS': ['user_id', 'full_name', 'email', 'role', 'assigned_campus_id', 'assigned_team_id', 'status', 'last_active', 'created_at', 'updated_at'],
  '02_SCHOOL_INFO': ['info_id', 'union_name', 'school_name', 'council_parent', 'address', 'email', 'phone', 'tpt_name', 'principal_name', 'founded_year', 'updated_at'],
  '03_ACADEMIC_YEARS': ['year_id', 'label', 'start_date', 'end_date', 'is_current', 'is_locked', 'theme', 'created_at', 'updated_at'],
  '04_CAMPUSES': ['campus_id', 'code', 'name', 'short_name', 'address', 'description', 'status'],
  '05_TEAMS': ['team_id', 'code', 'name', 'grade', 'class_name', 'campus_id', 'homeroom_teacher', 'team_leader_name', 'member_count', 'status', 'academic_year', 'created_at', 'updated_at'],
  '06_STUDENTS': ['student_id', 'student_code', 'full_name', 'class_name', 'team_id', 'campus_id', 'admission_date', 'status', 'training_result', 'academic_year', 'updated_at'],
  '07_TEAM_LEADERS': ['leader_id', 'full_name', 'position', 'team_id', 'campus_id', 'responsibility', 'term', 'status', 'academic_year', 'updated_at'],
  '08_PROGRAMS': ['congress_id', 'academic_year', 'title', 'date_time', 'location', 'delegate_count', 'agenda', 'minutes_ref', 'resolution_summary', 'election_result', 'recognition_decision', 'follow_up_items', 'status'],
  '09_ANNUAL_PLANS': ['annual_plan_id', 'academic_year', 'theme', 'objective', 'target', 'focus_content', 'task', 'timeline', 'owner', 'result', 'progress', 'status'],
  '10_MONTHLY_PLANS': ['monthly_plan_id', 'academic_year', 'month', 'theme', 'content', 'time_range', 'owner', 'campus_id', 'progress', 'result', 'note', 'status'],
  '11_WEEKLY_PLANS': ['weekly_plan_id', 'academic_year', 'week_number', 'date_text', 'content', 'owner', 'campus_id', 'status'],
  '12_TASKS': ['task_id', 'academic_year', 'title', 'due_date', 'campus_id', 'owner', 'priority', 'status', 'linked_activity_id'],
  '13_WORK_DIARY': ['diary_id', 'academic_year', 'date', 'content', 'campus_id', 'result', 'issues', 'resolution', 'next_step', 'created_by', 'created_at'],
  '14_ACTIVITIES': ['activity_id', 'code', 'academic_year', 'name', 'theme', 'date', 'campus_id', 'objective', 'content', 'participants', 'owner', 'result', 'linked_plan_id', 'movement_id', 'status', 'updated_at'],
  '15_ACTIVITY_PARTICIPANTS': ['participant_id', 'activity_id', 'team_id', 'role_note', 'created_at'],
  '16_MOVEMENTS': ['movement_id', 'academic_year', 'name', 'group_name', 'description', 'start_date', 'end_date', 'status'],
  '17_TEAM_TRAINING': ['training_id', 'record_type', 'academic_year', 'team_id', 'title', 'period', 'participant_count', 'completed_count', 'evidence_note', 'status'],
  '18_COMPETITIONS': ['lock_id', 'academic_year', 'week_number', 'campus_id', 'is_locked', 'locked_by', 'locked_at', 'reason'],
  '19_COMPETITION_CRITERIA': ['criteria_id', 'name', 'type', 'points', 'category', 'description', 'is_active'],
  '20_COMPETITION_SCORES': ['score_id', 'academic_year', 'week_number', 'month', 'campus_id', 'team_id', 'base_score', 'bonus_score', 'penalty_score', 'final_score', 'bonus_note', 'penalty_note', 'updated_by', 'updated_at'],
  '21_COMPETITION_HISTORY': ['history_id', 'academic_year', 'week_number', 'team_id', 'campus_id', 'old_base', 'old_bonus', 'old_penalty', 'old_final', 'new_base', 'new_bonus', 'new_penalty', 'new_final', 'change_detail', 'reason', 'changed_by', 'changed_at', 'post_lock_edit'],
  '22_REWARDS': ['reward_id', 'academic_year', 'scope', 'recipient_name', 'team_id', 'achievement', 'title', 'level', 'decision_date', 'decision_number', 'attachment_url'],
  '23_DOCUMENTS': ['doc_id', 'code', 'name', 'symbol', 'issued_date', 'category', 'academic_year', 'drive_url', 'updated_by', 'updated_at', 'note'],
  '24_EVIDENCES': ['evidence_id', 'title', 'activity_id', 'type', 'academic_year', 'campus_id', 'drive_url', 'uploaded_by', 'uploaded_at', 'note'],
  '25_COVER_IMAGES': ['cover_id', 'drive_file_id', 'file_name', 'url', 'academic_year', 'pos_x', 'pos_y', 'zoom', 'is_default', 'updated_at', 'updated_by', 'note'],
  '26_HANDOVERS': ['handover_id', 'academic_year', 'handover_date', 'from_person', 'to_person', 'scope_summary', 'included_modules', 'status', 'note'],
  '27_NOTIFICATIONS': ['notification_id', 'title', 'message', 'created_at', 'is_read', 'target_menu'],
  '28_AUDIT_LOGS': ['log_id', 'timestamp', 'actor', 'role', 'module', 'action', 'detail'],
  '29_BACKUP_LOGS': ['backup_id', 'timestamp', 'file_name', 'created_by', 'record_count', 'note'],
};

function getScriptProp(key) {
  return PropertiesService.getScriptProperties().getProperty(key) || '';
}

function setScriptProp(key, value) {
  PropertiesService.getScriptProperties().setProperty(key, String(value || ''));
}
