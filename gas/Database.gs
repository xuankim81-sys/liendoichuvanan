/**
 * Database.gs — Lớp truy cập Google Sheets có LockService & kiểm tra cấu trúc
 */

function getSpreadsheet() {
  const id = getScriptProp('SPREADSHEET_ID');
  if (id) {
    return SpreadsheetApp.openById(id);
  }
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active) {
    throw new Error('Chưa cấu hình SPREADSHEET_ID trong PropertiesService.');
  }
  return active;
}

/**
 * Tự động tạo đủ 30 Sheet và tiêu đề cột, không tạo trùng, không xóa dữ liệu cũ.
 */
function initializeDatabase() {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = getSpreadsheet();
    const created = [];

    Object.keys(SHEET_DEFINITIONS).forEach(function (sheetName) {
      const headers = SHEET_DEFINITIONS[sheetName];
      let sheet = ss.getSheetByName(sheetName);
      if (!sheet) {
        sheet = ss.insertSheet(sheetName);
        sheet.appendRow(headers);
        sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#EFF6FF');
        sheet.setFrozenRows(1);
        created.push(sheetName);
      } else if (sheet.getLastRow() === 0) {
        sheet.appendRow(headers);
        sheet.setFrozenRows(1);
      }
    });

    // Seed 3 điểm trường nếu 04_CAMPUSES đang trống
    const campusRows = readAllRows('04_CAMPUSES');
    if (campusRows.length === 0) {
      APP_CONFIG.CAMPUSES.forEach(function (c) {
        insertRow('04_CAMPUSES', {
          campus_id: c.campus_id,
          code: c.code,
          name: c.name,
          short_name: c.short_name,
          address: '',
          description: '',
          status: 'Hoạt động',
        });
      });
    }

    return okResponse({ createdSheets: created, totalSheets: Object.keys(SHEET_DEFINITIONS).length });
  } finally {
    lock.releaseLock();
  }
}

function readAllRows(sheetName) {
  const ss = getSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet || sheet.getLastRow() <= 1) return [];
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  return data.slice(1).map(function (row) {
    const obj = {};
    headers.forEach(function (h, i) {
      obj[h] = row[i];
    });
    return obj;
  });
}

function insertRow(sheetName, record) {
  const headers = SHEET_DEFINITIONS[sheetName];
  if (!headers) throw new Error('Sheet không hợp lệ: ' + sheetName);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);
    if (!sheet) throw new Error('Chưa khởi tạo Sheet: ' + sheetName);
    const row = headers.map(function (h) {
      return record[h] !== undefined ? record[h] : '';
    });
    sheet.appendRow(row);
    return record;
  } finally {
    lock.releaseLock();
  }
}

function updateRowByKey(sheetName, keyCol, keyVal, patch) {
  const headers = SHEET_DEFINITIONS[sheetName];
  if (!headers) throw new Error('Sheet không hợp lệ: ' + sheetName);
  const keyIdx = headers.indexOf(keyCol);
  if (keyIdx < 0) throw new Error('Không tìm thấy cột khóa: ' + keyCol);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const ss = getSpreadsheet();
    const sheet = ss.getSheetByName(sheetName);
    const values = sheet.getDataRange().getValues();
    for (let r = 1; r < values.length; r++) {
      if (String(values[r][keyIdx]) === String(keyVal)) {
        headers.forEach(function (h, c) {
          if (patch[h] !== undefined) {
            values[r][c] = patch[h];
          }
        });
        sheet.getRange(r + 1, 1, 1, headers.length).setValues([values[r]]);
        return true;
      }
    }
    return false;
  } finally {
    lock.releaseLock();
  }
}

function writeAuditLog(actor, role, moduleName, action, detail) {
  try {
    insertRow('28_AUDIT_LOGS', {
      log_id: genId('LOG'),
      timestamp: nowFormatted(),
      actor: sanitizeString(actor, 120),
      role: sanitizeString(role, 20),
      module: sanitizeString(moduleName, 80),
      action: sanitizeString(action, 80),
      detail: sanitizeString(detail, 500),
    });
  } catch (e) {
    Logger.log('Audit log error: ' + e.message);
  }
}
