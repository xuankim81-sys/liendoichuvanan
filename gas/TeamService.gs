/**
 * TeamService.gs — Nghiệp vụ Quản lý Chi đội
 */

function listTeams(academicYear, campusId) {
  let rows = readAllRows('05_TEAMS');
  if (academicYear) rows = rows.filter(function (r) { return String(r.academic_year) === String(academicYear); });
  if (campusId && campusId !== 'ALL') rows = rows.filter(function (r) { return String(r.campus_id) === String(campusId); });
  return rows;
}

function saveTeam(payload, user) {
  requireRole(user, [APP_CONFIG.ROLES.ADMIN, APP_CONFIG.ROLES.TPT]);
  const code = sanitizeString(payload.code, 20);
  const name = sanitizeString(payload.name, 100);
  if (!code || !name) throw new Error('Thiếu mã hoặc tên Chi đội.');

  const now = nowFormatted();
  if (payload.team_id) {
    const ok = updateRowByKey('05_TEAMS', 'team_id', payload.team_id, {
      code: code,
      name: name,
      grade: Number(payload.grade || 6),
      class_name: sanitizeString(payload.class_name || code, 20),
      campus_id: sanitizeString(payload.campus_id || 'MAIN', 20),
      homeroom_teacher: sanitizeString(payload.homeroom_teacher, 120),
      team_leader_name: sanitizeString(payload.team_leader_name, 120),
      member_count: Number(payload.member_count || 0),
      status: sanitizeString(payload.status || 'Hoạt động', 30),
      updated_at: now,
    });
    if (!ok) throw new Error('Không tìm thấy Chi đội cần cập nhật.');
    writeAuditLog(user.email, user.role, 'Chi đội', 'UPDATE_TEAM', name);
    return { updated: true };
  }

  const record = {
    team_id: genId('T'),
    code: code,
    name: name,
    grade: Number(payload.grade || 6),
    class_name: sanitizeString(payload.class_name || code, 20),
    campus_id: sanitizeString(payload.campus_id || 'MAIN', 20),
    homeroom_teacher: sanitizeString(payload.homeroom_teacher, 120),
    team_leader_name: sanitizeString(payload.team_leader_name, 120),
    member_count: Number(payload.member_count || 0),
    status: sanitizeString(payload.status || 'Hoạt động', 30),
    academic_year: sanitizeString(payload.academic_year || APP_CONFIG.DEFAULT_YEAR, 20),
    created_at: now,
    updated_at: now,
  };
  insertRow('05_TEAMS', record);
  writeAuditLog(user.email, user.role, 'Chi đội', 'CREATE_TEAM', name);
  return record;
}
