/**
 * ReportService.gs — Tổng hợp báo cáo tự động từ một nguồn dữ liệu
 */

function generateSummaryReport(academicYear, campusId) {
  const teams = listTeams(academicYear, campusId);
  const activities = readAllRows('14_ACTIVITIES').filter(function (a) {
    return (
      String(a.academic_year) === String(academicYear) &&
      (!campusId || campusId === 'ALL' || a.campus_id === 'ALL' || a.campus_id === campusId)
    );
  });
  const totalMembers = teams.reduce(function (s, t) {
    return s + Number(t.member_count || 0);
  }, 0);
  return {
    academicYear: academicYear,
    campusId: campusId || 'ALL',
    teamCount: teams.length,
    memberCount: totalMembers,
    activityTotal: activities.length,
    activityCompleted: activities.filter(function (a) { return a.status === 'Đã thực hiện'; }).length,
    generatedAt: nowFormatted(),
  };
}
