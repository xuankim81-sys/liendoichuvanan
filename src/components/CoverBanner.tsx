import React, { useState, useRef } from 'react';
import {
  Camera,
  History,
  RotateCcw,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
  Move,
  Check,
  AlertCircle,
  Pencil,
} from 'lucide-react';
import { CoverImageRecord } from '../types';
import { DEFAULT_COVER_URL } from '../data/seedData';
import { Modal, ConfirmModal } from './ConfirmModal';
import { formatDateTimeNow, generateId } from '../utils/exporters';

interface CoverBannerProps {
  currentCover: CoverImageRecord;
  history: CoverImageRecord[];
  academicYear: string;
  bannerYearLabel?: string;
  bannerSlogan?: string;
  unionName: string;
  canManageCover: boolean;
  isProduction: boolean;
  actorLabel: string;
  onSaveCover: (record: CoverImageRecord, modeLabel: string) => void;
  onSaveBannerText?: (yearLabel: string, slogan: string) => void;
  onRestoreDefault: () => void;
  onDeleteCover: (id: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const DEFAULT_BANNER_SLOGAN = 'Thiếu nhi Việt Nam – Tiến bước lên Đoàn';

export const CoverBanner: React.FC<CoverBannerProps> = ({
  currentCover,
  history,
  academicYear,
  bannerYearLabel,
  bannerSlogan,
  unionName,
  canManageCover,
  isProduction,
  actorLabel,
  onSaveCover,
  onSaveBannerText,
  onRestoreDefault,
  onDeleteCover,
  onNotify,
}) => {
  const [editorOpen, setEditorOpen] = useState(false);
  const [textModalOpen, setTextModalOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [imgError, setImgError] = useState(false);

  const displayedYear = (bannerYearLabel || '').trim() || academicYear;
  const displayedSlogan = (bannerSlogan || '').trim() || DEFAULT_BANNER_SLOGAN;
  const [draftYearLabel, setDraftYearLabel] = useState(displayedYear);
  const [draftSlogan, setDraftSlogan] = useState(displayedSlogan);

  const [draftUrl, setDraftUrl] = useState(currentCover.url);
  const [draftFileName, setDraftFileName] = useState(currentCover.fileName);
  const [draftPosX, setDraftPosX] = useState(currentCover.posX);
  const [draftPosY, setDraftPosY] = useState(currentCover.posY);
  const [draftZoom, setDraftZoom] = useState(currentCover.zoom);
  const [draftNote, setDraftNote] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const dragOrigin = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const openEditor = () => {
    setDraftUrl(currentCover.url);
    setDraftFileName(currentCover.fileName);
    setDraftPosX(currentCover.posX);
    setDraftPosY(currentCover.posY);
    setDraftZoom(currentCover.zoom);
    setDraftNote('');
    setEditorOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      onNotify('error', 'Vui lòng chọn đúng định dạng tệp ảnh (JPG, PNG, WebP).');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      onNotify('error', 'Ảnh vượt quá 4MB. Vui lòng nén nhẹ để tối ưu tải trang và dung lượng Drive.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result === 'string') {
        setDraftUrl(result);
        setDraftFileName(file.name);
        setDraftPosX(50);
        setDraftPosY(50);
        setDraftZoom(1);
        setImgError(false);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    setIsDragging(true);
    dragOrigin.current = { x: e.clientX, y: e.clientY, px: draftPosX, py: draftPosY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOrigin.current) return;
    const dx = e.clientX - dragOrigin.current.x;
    const dy = e.clientY - dragOrigin.current.y;
    const sensitivity = 0.25 / Math.max(draftZoom, 1);
    setDraftPosX(Math.min(100, Math.max(0, Math.round(dragOrigin.current.px - dx * sensitivity))));
    setDraftPosY(Math.min(100, Math.max(0, Math.round(dragOrigin.current.py - dy * sensitivity))));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragOrigin.current = null;
  };

  const handleSave = () => {
    const newRecord: CoverImageRecord = {
      id: generateId('CVR'),
      driveFileId: isProduction ? 'PENDING_DRIVE_UPLOAD' : 'PREVIEW_LOCAL_DATAURL',
      fileName: draftFileName || 'anh_bia_lien_doi.jpg',
      url: draftUrl,
      academicYear,
      updatedAt: formatDateTimeNow(),
      updatedBy: actorLabel,
      posX: draftPosX,
      posY: draftPosY,
      zoom: draftZoom,
      isDefault: draftUrl === DEFAULT_COVER_URL,
      note: draftNote.trim() || (isProduction ? 'Đã lưu metadata (cần đồng bộ Drive)' : 'Cập nhật ảnh bìa trên Preview'),
    };
    onSaveCover(newRecord, draftUrl === currentCover.url ? 'Căn chỉnh ảnh bìa' : 'Thay ảnh bìa');
    setEditorOpen(false);
  };

  return (
    <section aria-label="Ảnh bìa Liên đội" className="w-full">
      {/* Bright horizontal hero banner matching reference layout: photo left blending into sunny sky typography right */}
      <div className="relative w-full aspect-[16/9] sm:aspect-auto sm:h-[268px] lg:h-[296px] rounded-2xl overflow-hidden border border-sky-200/80 bg-gradient-to-r from-[#DCEEFF] via-[#EAF5FF] to-[#CBE7FF] shadow-xs">
        {/* Background Photo (positioned across left/center, blended smoothly into bright sky gradient on right) */}
        <div className="w-full sm:w-[68%] h-full overflow-hidden">
          {!imgError ? (
            <img
              src={currentCover.url}
              alt="Ảnh bìa Liên đội trường TH & THCS Chu Văn An"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              style={{
                objectPosition: `${currentCover.posX}% ${currentCover.posY}%`,
                transform: `scale(${currentCover.zoom})`,
                transformOrigin: `${currentCover.posX}% ${currentCover.posY}%`,
              }}
              className="w-full h-full object-cover transition-transform duration-200"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-sky-200 to-blue-300 flex items-center justify-center text-sky-900 text-sm">
              Không tải được ảnh bìa
            </div>
          )}
        </div>

        {/* Smooth bright white-sky blend gradient between photo and typography panel */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute inset-0 bg-gradient-to-r from-transparent via-[#EAF5FF]/65 via-[48%] to-[#D6EEFF] to-[74%]"
        />
        <div
          aria-hidden="true"
          className="sm:hidden absolute inset-0 bg-gradient-to-t from-white/95 via-white/70 to-transparent"
        />

        {/* Subtle decorative red-gold ribbon sweep bottom-right */}
        <svg
          aria-hidden="true"
          viewBox="0 0 600 90"
          preserveAspectRatio="none"
          className="absolute bottom-0 right-0 w-[62%] h-14 sm:h-20 pointer-events-none"
        >
          <path
            d="M80 90 C220 75, 420 50, 600 10 L600 90 Z"
            fill="#FACC15"
            fillOpacity="0.88"
          />
          <path
            d="M150 90 C290 78, 450 58, 600 28 L600 90 Z"
            fill="#E11D48"
            fillOpacity="0.9"
          />
        </svg>

        {/* Top-right controls */}
        <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-2 z-20 no-print">
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/90 hover:bg-white text-slate-700 text-xs font-medium shadow-xs border border-slate-200/80 transition-colors cursor-pointer whitespace-nowrap"
          >
            <History className="w-3.5 h-3.5 text-[#0B5FD7]" />
            <span className="hidden sm:inline">Lịch sử</span>
          </button>
          {canManageCover && onSaveBannerText && (
            <button
              type="button"
              onClick={() => {
                setDraftYearLabel(displayedYear);
                setDraftSlogan(displayedSlogan);
                setTextModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-[#1E3A8A] text-xs font-semibold shadow-xs border border-blue-200/80 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5 text-[#0B5FD7]" />
              <span className="hidden sm:inline">Sửa năm học &amp; khẩu hiệu</span>
              <span className="sm:hidden">Sửa chữ</span>
            </button>
          )}
          {canManageCover && (
            <button
              type="button"
              onClick={openEditor}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/95 hover:bg-white text-[#1E3A8A] text-xs font-semibold shadow-xs border border-blue-200/80 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 text-[#0B5FD7]" />
              <span>Thay ảnh bìa</span>
            </button>
          )}
        </div>

        {/* Right Identity Typography Panel */}
        <div className="absolute inset-0 sm:left-[40%] flex flex-col items-center justify-end sm:justify-center text-center px-4 pb-5 sm:px-6 sm:py-6 z-10 pointer-events-none">
          <p className="text-[12px] sm:text-[15px] lg:text-[17px] font-bold tracking-wide text-[#0C3D86] uppercase drop-shadow-[0_1px_0_rgba(255,255,255,0.9)]">
            {unionName}
          </p>
          <h2
            style={{
              textShadow: '0 2px 0 #FFFFFF, 1px 0 0 #FFFFFF, -1px 0 0 #FFFFFF, 0 -1px 0 #FFFFFF',
            }}
            className="mt-1 text-xl sm:text-[26px] lg:text-[32px] font-extrabold tracking-tight text-[#DC2626] leading-tight uppercase [text-wrap:balance]"
          >
            Sổ Công tác Đội điện tử
          </h2>
          <div className="mt-2.5 inline-flex items-center px-5 py-1.5 rounded-full bg-gradient-to-r from-[#0B5FD7] to-[#1D4ED8] text-white text-xs sm:text-sm font-bold tracking-wide shadow-sm">
            NĂM HỌC {displayedYear}
          </div>
          <p
            style={{ textShadow: '0 1px 2px rgba(255,255,255,0.95)' }}
            className="mt-2 text-xs sm:text-[15px] font-semibold italic text-[#0B5FD7]"
          >
            {displayedSlogan}
          </p>
        </div>
      </div>

      {/* Editor Modal */}
      <Modal
        open={editorOpen}
        title="Quản lý Ảnh bìa Liên đội"
        subtitle="Tải ảnh chụp thật của Liên đội (tỷ lệ 16:9). Không tự chèn chữ hay làm biến dạng khuôn mặt học sinh."
        maxWidthClass="max-w-3xl"
        onClose={() => setEditorOpen(false)}
      >
        <div className="space-y-5">
          <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-blue-50/70 border border-blue-100 text-xs text-slate-700">
            <AlertCircle className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {isProduction
                ? 'Chế độ Production: Ảnh mới sẽ được gửi lên Google Drive qua Google Apps Script và lưu Drive File ID vào Sheet 25_COVER_IMAGES (không dùng URL blob tạm).'
                : 'Chế độ Xem trước: Ảnh được lưu cục bộ bằng dữ liệu DataURL để giữ lại sau khi tải lại trang. Khi kết nối Google Apps Script ở Production, ảnh sẽ được lưu trên Google Drive để hiển thị đồng bộ trên mọi thiết bị.'}
            </p>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-slate-600">
                Xem trước khung ảnh bìa (kéo ảnh để căn chỉnh vị trí)
              </span>
              <span className="text-xs text-slate-500 tabular-nums">
                X: {draftPosX}% · Y: {draftPosY}% · Zoom: {draftZoom.toFixed(2)}×
              </span>
            </div>
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`relative w-full aspect-[16/9] rounded-lg overflow-hidden border border-slate-300 bg-slate-900 select-none ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <img
                src={draftUrl}
                alt="Xem trước ảnh bìa"
                draggable={false}
                style={{
                  objectPosition: `${draftPosX}% ${draftPosY}%`,
                  transform: `scale(${draftZoom})`,
                  transformOrigin: `${draftPosX}% ${draftPosY}%`,
                }}
                className="w-full h-full object-cover pointer-events-none"
              />
              <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-1 rounded bg-black/50 text-white text-[11px] pointer-events-none">
                <Move className="w-3 h-3" />
                Kéo để căn chỉnh
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Vị trí ngang ({draftPosX}%)
              </label>
              <input type="range" min={0} max={100} value={draftPosX} onChange={(e) => setDraftPosX(Number(e.target.value))} className="w-full accent-[#2563EB]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Vị trí dọc ({draftPosY}%)
              </label>
              <input type="range" min={0} max={100} value={draftPosY} onChange={(e) => setDraftPosY(Number(e.target.value))} className="w-full accent-[#2563EB]" />
            </div>
            <div>
              <label className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1">
                <span>Phóng to / Thu nhỏ</span>
                <span className="tabular-nums">{draftZoom.toFixed(2)}×</span>
              </label>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setDraftZoom((z) => Math.max(1, Number((z - 0.1).toFixed(2))))} className="p-1.5 rounded-md border border-slate-200 hover:bg-slate-50 cursor-pointer" aria-label="Thu nhỏ">
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <input type="range" min={1} max={2.2} step={0.05} value={draftZoom} onChange={(e) => setDraftZoom(Number(e.target.value))} className="flex-1 accent-[#2563EB]" />
                <button type="button" onClick={() => setDraftZoom((z) => Math.min(2.2, Number((z + 0.1).toFixed(2))))} className="p-1.5 rounded-md border border-slate-200 hover:bg-slate-50 cursor-pointer" aria-label="Phóng to">
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Ghi chú cập nhật (tùy chọn)</label>
            <input type="text" value={draftNote} onChange={(e) => setDraftNote(e.target.value)} placeholder="Ví dụ: Ảnh tập thể khai giảng năm học 2026–2027 tại Điểm chính" className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500" />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              <button type="button" onClick={() => fileInputRef.current?.click()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-[#243247] cursor-pointer">
                <Upload className="w-4 h-4 text-[#2563EB]" /> Tải / Thay ảnh từ máy
              </button>
              <button type="button" onClick={() => { onRestoreDefault(); setEditorOpen(false); }} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-sm text-slate-700 cursor-pointer">
                <RotateCcw className="w-4 h-4" /> Khôi phục mặc định
              </button>
              {!currentCover.isDefault && (
                <button type="button" onClick={() => setConfirmDelete(true)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-sm cursor-pointer">
                  <Trash2 className="w-4 h-4" /> Xóa ảnh hiện tại
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setEditorOpen(false)} className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">Hủy</button>
              <button type="button" onClick={handleSave} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium cursor-pointer">
                <Check className="w-4 h-4" /> Lưu ảnh bìa
              </button>
            </div>
          </div>
        </div>
      </Modal>

      <Modal
        open={historyOpen}
        title="Lịch sử thay đổi Ảnh bìa Liên đội"
        subtitle="Lưu trữ metadata theo Sheet 25_COVER_IMAGES (tên ảnh, năm học, người và ngày cập nhật)"
        maxWidthClass="max-w-2xl"
        onClose={() => setHistoryOpen(false)}
      >
        <div className="space-y-3">
          {history.map((item, idx) => (
            <div key={item.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border border-slate-200 bg-white">
              <div className="w-full sm:w-28 aspect-[16/9] rounded-md overflow-hidden bg-slate-100 shrink-0">
                <img src={item.url} alt={item.fileName} className="w-full h-full object-cover" style={{ objectPosition: `${item.posX}% ${item.posY}%` }} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#243247] truncate">
                  <span className="truncate">{item.fileName}</span>
                  {idx === 0 && <span className="text-[11px] font-medium text-[#2563EB]">· Hiện tại</span>}
                </div>
                <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                  Năm học {item.academicYear} · {item.updatedAt} · {item.updatedBy}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 font-mono truncate">Drive ID: {item.driveFileId}</div>
                {item.note && <p className="text-xs text-slate-600 mt-1">{item.note}</p>}
              </div>
            </div>
          ))}
        </div>
      </Modal>

      <ConfirmModal
        open={confirmDelete}
        danger
        title="Xóa ảnh bìa hiện tại?"
        description="Hệ thống sẽ gỡ bản ghi ảnh bìa hiện tại và chuyển về ảnh trước đó hoặc ảnh mặc định. Thao tác này sẽ được ghi vào nhật ký hệ thống."
        confirmLabel="Xóa ảnh bìa"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          onDeleteCover(currentCover.id);
          setConfirmDelete(false);
          setEditorOpen(false);
        }}
      />
      <Modal
        open={textModalOpen}
        title="Chỉnh sửa năm học & khẩu hiệu"
        subtitle="Nội dung này hiển thị trực tiếp trên ảnh bìa trang Tổng quan và được lưu đồng bộ cùng tài khoản."
        maxWidthClass="max-w-xl"
        onClose={() => setTextModalOpen(false)}
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-sky-200 bg-gradient-to-r from-[#EAF5FF] to-[#D6EEFF] px-4 py-5 flex flex-col items-center text-center">
            <div className="text-[11px] font-bold uppercase tracking-wide text-[#0C3D86]">
              {unionName}
            </div>
            <div
              style={{ textShadow: '0 1px 0 #FFFFFF' }}
              className="mt-0.5 text-lg font-extrabold text-[#DC2626] uppercase"
            >
              Sổ Công tác Đội điện tử
            </div>
            <div className="mt-2 inline-flex items-center px-4 py-1 rounded-full bg-gradient-to-r from-[#0B5FD7] to-[#1D4ED8] text-white text-xs font-bold tracking-wide shadow-xs">
              NĂM HỌC {draftYearLabel.trim() || academicYear}
            </div>
            <div className="mt-1.5 text-xs sm:text-[13px] font-semibold italic text-[#0B5FD7]">
              {draftSlogan.trim() || DEFAULT_BANNER_SLOGAN}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Năm học hiển thị trên bìa
            </label>
            <input
              type="text"
              value={draftYearLabel}
              onChange={(e) => setDraftYearLabel(e.target.value)}
              placeholder="Ví dụ: 2026–2027"
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Khẩu hiệu của năm học
            </label>
            <input
              type="text"
              value={draftSlogan}
              onChange={(e) => setDraftSlogan(e.target.value)}
              placeholder={DEFAULT_BANNER_SLOGAN}
              className="w-full h-10 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setDraftYearLabel(academicYear);
                setDraftSlogan(DEFAULT_BANNER_SLOGAN);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs sm:text-sm text-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Khôi phục mặc định
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTextModalOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => {
                  const cleanYear = draftYearLabel.trim() || academicYear;
                  const cleanSlogan = draftSlogan.trim() || DEFAULT_BANNER_SLOGAN;
                  onSaveBannerText?.(cleanYear, cleanSlogan);
                  setTextModalOpen(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#2563EB] hover:bg-blue-700 text-white text-sm font-medium cursor-pointer"
              >
                <Check className="w-4 h-4" /> Lưu thay đổi
              </button>
            </div>
          </div>
        </div>
      </Modal>
    </section>
  );
};
