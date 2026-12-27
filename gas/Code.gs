/**
 * Code.gs — Cổng API chính (Web App) cho Sổ Công tác Đội điện tử
 * Liên đội Trường THCS Chu Văn An
 */

function doGet() {
  return jsonResponse(
    okResponse({
      app: APP_CONFIG.APP_NAME,
      status: 'READY',
      serverTime: nowFormatted(),
      message: 'Endpoint hoạt động. Gửi yêu cầu POST JSON kèm action, payload và actorEmail.',
    })
  );
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = sanitizeString(body.action, 60);
    const payload = body.payload || {};
    const actorEmail = sanitizeString(body.actorEmail, 120);

    if (action === 'ping') {
      return jsonResponse(okResponse({ status: 'CONNECTED', serverTime: nowFormatted() }));
    }

    if (action === 'initDatabase') {
      const user = getCurrentUser(actorEmail);
      requireRole(user, [APP_CONFIG.ROLES.ADMIN]);
      return jsonResponse(initializeDatabase());
    }

    const user = getCurrentUser(actorEmail);
    if (!user) {
      return jsonResponse(errResponse('Tài khoản chưa được cấp quyền trong Sheet 01_USERS.'));
    }

    switch (action) {
      case 'listTeams':
        return jsonResponse(okResponse(listTeams(payload.academicYear, payload.campusId)));
      case 'saveTeam':
        return jsonResponse(okResponse(saveTeam(payload, user)));
      case 'listStudents':
        return jsonResponse(okResponse(listStudents(payload.academicYear, payload.campusId, payload.teamId, user)));
      case 'saveStudent':
        return jsonResponse(okResponse(saveStudent(payload, user)));
      case 'saveMonthlyPlan':
        return jsonResponse(okResponse(saveMonthlyPlan(payload, user)));
      case 'saveWorkDiary':
        return jsonResponse(okResponse(saveWorkDiary(payload, user)));
      case 'saveActivity':
        return jsonResponse(okResponse(saveActivity(payload, user)));
      case 'saveCompetitionScore':
        return jsonResponse(okResponse(saveCompetitionScore(payload, user)));
      case 'setWeekLock':
        return jsonResponse(okResponse(setWeekLock(payload, user)));
      case 'uploadCoverImage':
        return jsonResponse(okResponse(uploadCoverImage(payload, user)));
      case 'generateSummaryReport':
        return jsonResponse(okResponse(generateSummaryReport(payload.academicYear, payload.campusId)));
      case 'createBackup':
        return jsonResponse(okResponse(createSpreadsheetBackup(user)));
      default:
        return jsonResponse(errResponse('Không hỗ trợ action: ' + action));
    }
  } catch (err) {
    return jsonResponse(errResponse(err && err.message ? err.message : String(err)));
  }
}
