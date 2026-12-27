/**
 * DriveService.gs — Quản lý tải ảnh bìa Liên đội, văn bản và minh chứng lên Google Drive
 * KHÔNG công khai không kiểm soát dữ liệu học sinh.
 */

function getOrCreateSubFolder(parentFolder, folderName) {
  const it = parentFolder.getFoldersByName(folderName);
  if (it.hasNext()) return it.next();
  return parentFolder.createFolder(folderName);
}

function uploadCoverImage(payload, user) {
  requireRole(user, [APP_CONFIG.ROLES.ADMIN]);
  const rootId = getScriptProp('DRIVE_ROOT_FOLDER_ID');
  if (!rootId) throw new Error('Chưa cấu hình DRIVE_ROOT_FOLDER_ID.');

  const root = DriveApp.getFolderById(rootId);
  const coverFolder = getOrCreateSubFolder(root, '01_ANH_BIA_LIEN_DOI');

  const base64Data = String(payload.base64Data || '').replace(/^data:image\/\w+;base64,/, '');
  const mimeType = sanitizeString(payload.mimeType || 'image/jpeg', 60);
  const fileName = sanitizeString(payload.fileName || 'anh_bia_lien_doi.jpg', 120);

  const blob = Utilities.newBlob(Utilities.base64Decode(base64Data), mimeType, fileName);
  const file = coverFolder.createFile(blob);
  // Chỉ chia sẻ trong phạm vi tổ chức/người có link phù hợp (admin kiểm soát quyền thư mục gốc)
  file.setDescription('Ảnh bìa Liên đội Trường THCS Chu Văn An — Năm học ' + sanitizeString(payload.academicYear, 20));

  const record = {
    cover_id: genId('CVR'),
    drive_file_id: file.getId(),
    file_name: fileName,
    url: 'https://drive.google.com/uc?export=view&id=' + file.getId(),
    academic_year: sanitizeString(payload.academicYear || APP_CONFIG.DEFAULT_YEAR, 20),
    pos_x: Number(payload.posX || 50),
    pos_y: Number(payload.posY || 50),
    zoom: Number(payload.zoom || 1),
    is_default: false,
    updated_at: nowFormatted(),
    updated_by: user.full_name || user.email,
    note: sanitizeString(payload.note || '', 300),
  };

  insertRow('25_COVER_IMAGES', record);
  writeAuditLog(user.email, user.role, 'Ảnh bìa', 'UPLOAD_COVER', fileName + ' (' + file.getId() + ')');
  return record;
}
