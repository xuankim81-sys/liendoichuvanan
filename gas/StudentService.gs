/**
 * StudentService.gs — Quản lý đội viên (dữ liệu tối thiểu, bảo vệ dữ liệu học sinh)
 */

function listStudents(academicYear, campusId, teamId, user) {
  requireRole(user, [APP_CONFIG.ROLES.ADMIN, APP_CONFIG.ROLES.TPT, APP_CONFIG.ROLES.GVPT, APP_CONFIG.ROLES.VIEWER]);
  let rows = readAllRows('06_STUDENTS');
  if (academicYear) rows = rows.filter(function (r) { return String(r.academic_year) === String(academicYear); });
  if (campusId && campusId !== 'ALL') rows = rows.filter(function (r) { return String(r.campus_id) === String(campusId); });
  if (user.role === APP_CONFIG.ROLES.GVPT && user.assigned_team_id) {
    rows = rows.filter(function (r) { return String(r.team_id) === String(user.assigned_team_id); });
  } else if (teamId && teamId !== 'ALL') {
    rows = rows.filter(function (r) { return String(r.team_id) === String(teamId); });
  }
  return rows;
}

function saveStudent(payload, user) {
  requireRole(user, [APP_CONFIG.ROLES.ADMIN, APP_CONFIG.ROLES.TPT]);
  const fullName = sanitizeString(payload.full_name, 120);
  const studentCode = sanitizeString(payload.student_code, 40);
  if (!fullName || !studentCode) throw new Error('Thiếu mã học sinh hoặc họ tên.');

  const record = {
    student_id: payload.student_id || genId('ST'),
    student_code: studentCode,
    full_name: fullName,
    class_name: sanitizeString(payload.class_name, 20),
    team_id: sanitizeString(payload.team_id, 40),
    campus_id: sanitizeString(payload.campus_id || 'MAIN', 20),
    admission_date: sanitizeString(payload.admission_date, 20),
    status: sanitizeString(payload.status || 'Đội viên', 40),
    training_result: sanitizeString(payload.training_result, 100),
    academic_year: sanitizeString(payload.academic_year || APP_CONFIG.DEFAULT_YEAR, 20),
    updated_at: nowFormatted(),
  };

  if (payload.student_id) {
    updateRowByKey('06_STUDENTS', 'student_id', payload.student_id, record);
    writeAuditLog(user.email, user.role, 'Đội viên', 'UPDATE_STUDENT', studentCode);
  } else {
    insertRow('06_STUDENTS', record);
    writeAuditLog(user.email, user.role, 'Đội viên', 'CREATE_STUDENT', studentCode);
  }
  return record;
}
