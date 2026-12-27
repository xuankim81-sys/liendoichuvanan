/**
 * CompetitionService.gs — Thi đua 3 điểm trường
 * Giữ nguyên công thức: Điểm cuối = Điểm nền + Điểm cộng - Điểm trừ
 * Ghi lịch sử không thể xóa bằng thao tác thường & khóa/mở khóa theo quyền.
 */

function isCompetitionWeekLocked(academicYear, weekNumber, campusId) {
  const locks = readAllRows('18_COMPETITIONS');
  return locks.some(function (l) {
    return (
      String(l.academic_year) === String(academicYear) &&
      Number(l.week_number) === Number(weekNumber) &&
      (String(l.is_locked) === 'true' || l.is_locked === true) &&
      (String(l.campus_id) === 'ALL' || String(l.campus_id) === String(campusId))
    );
  });
}

function saveCompetitionScore(payload, user) {
  const year = sanitizeString(payload.academic_year || APP_CONFIG.DEFAULT_YEAR, 20);
  const weekNumber = Number(payload.week_number || 1);
  const campusId = sanitizeString(payload.campus_id || 'MAIN', 20);
  const teamId = sanitizeString(payload.team_id, 40);
  const locked = isCompetitionWeekLocked(year, weekNumber, campusId);

  if (locked) {
    requireRole(user, [APP_CONFIG.ROLES.ADMIN]);
    if (!sanitizeString(payload.reason, 300)) {
      throw new Error('Tuần đã khóa sổ — bắt buộc nhập lý do chỉnh sửa.');
    }
  } else {
    requireRole(user, [APP_CONFIG.ROLES.ADMIN, APP_CONFIG.ROLES.TPT]);
  }

  const baseScore = Number(payload.base_score || 100);
  const bonusScore = Math.max(0, Number(payload.bonus_score || 0));
  const penaltyScore = Math.max(0, Number(payload.penalty_score || 0));
  const finalScore = calcFinalScore(baseScore, bonusScore, penaltyScore);

  const bonusNote = sanitizeString(payload.bonus_note, 500);
  const penaltyNote = sanitizeString(payload.penalty_note, 500);
  if (bonusScore > 0 && !bonusNote) throw new Error('Vui lòng ghi rõ lý do cộng điểm.');
  if (penaltyScore > 0 && !penaltyNote) throw new Error('Vui lòng ghi rõ lý do trừ điểm.');

  const allScores = readAllRows('20_COMPETITION_SCORES');
  const existing = allScores.find(function (s) {
    return (
      String(s.academic_year) === year &&
      Number(s.week_number) === weekNumber &&
      String(s.team_id) === teamId
    );
  });

  const now = nowFormatted();
  const record = {
    score_id: existing ? existing.score_id : genId('SC'),
    academic_year: year,
    week_number: weekNumber,
    month: Number(payload.month || 1),
    campus_id: campusId,
    team_id: teamId,
    base_score: baseScore,
    bonus_score: bonusScore,
    penalty_score: penaltyScore,
    final_score: finalScore,
    bonus_note: bonusNote,
    penalty_note: penaltyNote,
    updated_by: user.full_name || user.email,
    updated_at: now,
  };

  if (existing) {
    updateRowByKey('20_COMPETITION_SCORES', 'score_id', existing.score_id, record);
  } else {
    insertRow('20_COMPETITION_SCORES', record);
  }

  // Luôn ghi lịch sử chỉnh sửa (không cho phép xóa thường)
  insertRow('21_COMPETITION_HISTORY', {
    history_id: genId('CH'),
    academic_year: year,
    week_number: weekNumber,
    team_id: teamId,
    campus_id: campusId,
    old_base: existing ? Number(existing.base_score) : baseScore,
    old_bonus: existing ? Number(existing.bonus_score) : 0,
    old_penalty: existing ? Number(existing.penalty_score) : 0,
    old_final: existing ? Number(existing.final_score) : baseScore,
    new_base: baseScore,
    new_bonus: bonusScore,
    new_penalty: penaltyScore,
    new_final: finalScore,
    change_detail: teamId + ': ' + (existing ? existing.final_score : baseScore) + ' -> ' + finalScore,
    reason: sanitizeString(payload.reason || 'Chấm điểm thi đua tuần', 300),
    changed_by: user.full_name || user.email,
    changed_at: now,
    post_lock_edit: locked,
  });

  writeAuditLog(user.email, user.role, 'Thi đua', locked ? 'POST_LOCK_EDIT' : 'SAVE_SCORE', teamId + ' tuần ' + weekNumber + ' = ' + finalScore);
  return record;
}

function setWeekLock(payload, user) {
  const isLocking = Boolean(payload.is_locked);
  requireRole(user, isLocking ? [APP_CONFIG.ROLES.ADMIN, APP_CONFIG.ROLES.TPT] : [APP_CONFIG.ROLES.ADMIN]);

  const year = sanitizeString(payload.academic_year || APP_CONFIG.DEFAULT_YEAR, 20);
  const weekNumber = Number(payload.week_number || 1);
  const campusId = sanitizeString(payload.campus_id || 'ALL', 20);
  const lockId = 'LOCK-' + year + '-W' + weekNumber + '-' + campusId;

  const updated = updateRowByKey('18_COMPETITIONS', 'lock_id', lockId, {
    is_locked: isLocking,
    locked_by: user.full_name || user.email,
    locked_at: nowFormatted(),
    reason: sanitizeString(payload.reason || '', 200),
  });
  if (!updated) {
    insertRow('18_COMPETITIONS', {
      lock_id: lockId,
      academic_year: year,
      week_number: weekNumber,
      campus_id: campusId,
      is_locked: isLocking,
      locked_by: user.full_name || user.email,
      locked_at: nowFormatted(),
      reason: sanitizeString(payload.reason || '', 200),
    });
  }
  writeAuditLog(user.email, user.role, 'Thi đua', isLocking ? 'LOCK_WEEK' : 'UNLOCK_WEEK', lockId);
  return { lock_id: lockId, is_locked: isLocking };
}
