/**
 * BackupService.gs — Sao lưu định kỳ toàn bộ Google Spreadsheet sang Google Drive
 */

function createSpreadsheetBackup(user) {
  requireRole(user, [APP_CONFIG.ROLES.ADMIN, APP_CONFIG.ROLES.TPT]);
  const ss = getSpreadsheet();
  const rootId = getScriptProp('DRIVE_ROOT_FOLDER_ID');
  if (!rootId) throw new Error('Chưa cấu hình DRIVE_ROOT_FOLDER_ID.');
  const root = DriveApp.getFolderById(rootId);
  const backupFolder = getOrCreateSubFolder(root, '99_SAO_LUU');

  const fileName = 'BACKUP_LIEN_DOI_CVA_' + Utilities.formatDate(new Date(), APP_CONFIG.TIMEZONE, 'yyyyMMdd_HHmm');
  const copy = DriveApp.getFileById(ss.getId()).makeCopy(fileName, backupFolder);

  insertRow('29_BACKUP_LOGS', {
    backup_id: genId('BK'),
    timestamp: nowFormatted(),
    file_name: fileName + ' (' + copy.getId() + ')',
    created_by: user.full_name || user.email,
    record_count: Object.keys(SHEET_DEFINITIONS).length,
    note: 'Sao lưu toàn bộ Spreadsheet sang thư mục 99_SAO_LUU',
  });
  writeAuditLog(user.email, user.role, 'Sao lưu', 'BACKUP_SPREADSHEET', fileName);
  return { backupFileId: copy.getId(), fileName: fileName };
}
