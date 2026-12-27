/**
 * Utils.gs — Tiện ích dùng chung cho Google Apps Script
 */

function nowFormatted() {
  return Utilities.formatDate(new Date(), APP_CONFIG.TIMEZONE, 'yyyy-MM-dd HH:mm:ss');
}

function genId(prefix) {
  const ts = new Date().getTime().toString(36).toUpperCase();
  const rand = Utilities.getUuid().slice(0, 6).toUpperCase();
  return `${prefix}-${ts}-${rand}`;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function okResponse(data) {
  return { ok: true, data: data };
}

function errResponse(message) {
  return { ok: false, error: String(message || 'Lỗi xử lý trên máy chủ.') };
}

function sanitizeString(val, maxLen) {
  const s = String(val === undefined || val === null ? '' : val).trim();
  if (!maxLen) return s;
  return s.slice(0, maxLen);
}

function calcFinalScore(base, bonus, penalty) {
  return Number(base || 0) + Number(bonus || 0) - Number(penalty || 0);
}
