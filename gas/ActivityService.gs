/**
 * ActivityService.gs — Quản lý hoạt động với mã duy nhất dùng chung
 */

function saveActivity(payload, user) {
  requireRole(user, [APP_CONFIG.ROLES.ADMIN, APP_CONFIG.ROLES.TPT]);
  const name = sanitizeString(payload.name, 200);
  if (!name) throw new Error('Thiếu tên hoạt động.');

  const all = readAllRows('14_ACTIVITIES');
  const year = sanitizeString(payload.academic_year || APP_CONFIG.DEFAULT_YEAR, 20);
  const seq = String(all.length + 1).padStart(3, '0');
  const code = payload.code || ('HD-' + year.slice(2, 4) + year.slice(-2) + '-' + seq);

  const record = {
    activity_id: payload.activity_id || genId('ACT'),
    code: code,
    academic_year: year,
    name: name,
    theme: sanitizeString(payload.theme, 150),
    date: sanitizeString(payload.date, 20),
    campus_id: sanitizeString(payload.campus_id || 'ALL', 20),
    objective: sanitizeString(payload.objective, 500),
    content: sanitizeString(payload.content, 1000),
    participants: sanitizeString(payload.participants, 200),
    owner: sanitizeString(payload.owner, 120),
    result: sanitizeString(payload.result, 500),
    linked_plan_id: sanitizeString(payload.linked_plan_id, 60),
    movement_id: sanitizeString(payload.movement_id, 60),
    status: sanitizeString(payload.status || 'Dự kiến', 40),
    updated_at: nowFormatted(),
  };

  if (payload.activity_id) {
    updateRowByKey('14_ACTIVITIES', 'activity_id', payload.activity_id, record);
    writeAuditLog(user.email, user.role, 'Hoạt động', 'UPDATE_ACTIVITY', code);
  } else {
    insertRow('14_ACTIVITIES', record);
    writeAuditLog(user.email, user.role, 'Hoạt động', 'CREATE_ACTIVITY', code);
  }
  return record;
}
