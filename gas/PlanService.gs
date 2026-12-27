/**
 * PlanService.gs — Chương trình năm học, kế hoạch tháng/tuần và nhật ký công tác
 */

function saveMonthlyPlan(payload, user) {
  requireRole(user, [APP_CONFIG.ROLES.ADMIN, APP_CONFIG.ROLES.TPT]);
  const record = {
    monthly_plan_id: payload.monthly_plan_id || genId('MP'),
    academic_year: sanitizeString(payload.academic_year || APP_CONFIG.DEFAULT_YEAR, 20),
    month: Number(payload.month || 1),
    theme: sanitizeString(payload.theme, 200),
    content: sanitizeString(payload.content, 1000),
    time_range: sanitizeString(payload.time_range, 100),
    owner: sanitizeString(payload.owner, 120),
    campus_id: sanitizeString(payload.campus_id || 'ALL', 20),
    progress: Number(payload.progress || 0),
    result: sanitizeString(payload.result, 400),
    note: sanitizeString(payload.note, 400),
    status: sanitizeString(payload.status || 'Kế hoạch', 40),
  };
  if (payload.monthly_plan_id) {
    updateRowByKey('10_MONTHLY_PLANS', 'monthly_plan_id', payload.monthly_plan_id, record);
  } else {
    insertRow('10_MONTHLY_PLANS', record);
  }
  writeAuditLog(user.email, user.role, 'Kế hoạch tháng', 'SAVE_MONTHLY', 'Tháng ' + record.month);
  return record;
}

function saveWorkDiary(payload, user) {
  requireRole(user, [APP_CONFIG.ROLES.ADMIN, APP_CONFIG.ROLES.TPT]);
  const record = {
    diary_id: genId('WD'),
    academic_year: sanitizeString(payload.academic_year || APP_CONFIG.DEFAULT_YEAR, 20),
    date: sanitizeString(payload.date, 20),
    content: sanitizeString(payload.content, 1200),
    campus_id: sanitizeString(payload.campus_id || 'ALL', 20),
    result: sanitizeString(payload.result, 500),
    issues: sanitizeString(payload.issues, 500),
    resolution: sanitizeString(payload.resolution, 500),
    next_step: sanitizeString(payload.next_step, 500),
    created_by: user.full_name || user.email,
    created_at: nowFormatted(),
  };
  insertRow('13_WORK_DIARY', record);
  writeAuditLog(user.email, user.role, 'Nhật ký', 'CREATE_DIARY', record.date);
  return record;
}
