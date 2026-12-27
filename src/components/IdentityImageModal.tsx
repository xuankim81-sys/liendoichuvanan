import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Image as ImageIcon,
  Move,
  RotateCcw,
  Trash2,
  Upload,
  ZoomIn,
  ZoomOut,
  AlertCircle,
} from 'lucide-react';
import { Modal, ConfirmModal } from './ConfirmModal';

export type IdentityImageMode = 'avatar' | 'emblem';

interface IdentityImageModalProps {
  open: boolean;
  mode: IdentityImageMode;
  currentUrl?: string;
  tptName?: string;
  isProduction: boolean;
  onClose: () => void;
  onSave: (dataUrl: string | undefined, actionLabel: string) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

/**
 * Renders the default Huy hiệu Măng non emblem SVG so previews stay consistent.
 */
export const DefaultMangNonEmblem: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
    <path
      d="M20 6L22.9 14.2H31.5L24.5 19.1L27.1 27.3L20 22.3L12.9 27.3L15.5 19.1L8.5 14.2H17.1L20 6Z"
      fill="#FDE047"
    />
    <path
      d="M11 31C14.5 26 19 25 20 25C21 25 25.5 26 29 31C25 32.5 15 32.5 11 31Z"
      fill="#FFFFFF"
      fillOpacity="0.95"
    />
  </svg>
);

/**
 * Crops the positioned/zoomed image into a crisp square PNG/JPEG DataURL so localStorage stays compact.
 */
function renderCroppedSquareDataUrl(
  img: HTMLImageElement,
  posX: number,
  posY: number,
  zoom: number,
  outputSize: number,
  preserveTransparency: boolean,
  fitMode: 'cover' | 'contain' = 'cover'
): string {
  const canvas = document.createElement('canvas');
  canvas.width = outputSize;
  canvas.height = outputSize;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không thể khởi tạo bộ xử lý ảnh trên trình duyệt.');
  }

  if (!preserveTransparency) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, outputSize, outputSize);
  }

  const nw = img.naturalWidth || outputSize;
  const nh = img.naturalHeight || outputSize;
  const baseScale =
    fitMode === 'contain'
      ? Math.min(outputSize / nw, outputSize / nh)
      : Math.max(outputSize / nw, outputSize / nh);
  const drawW = nw * baseScale * zoom;
  const drawH = nh * baseScale * zoom;

  const dx = ((outputSize - drawW) * posX) / 100;
  const dy = ((outputSize - drawH) * posY) / 100;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, dx, dy, drawW, drawH);

  return preserveTransparency ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.92);
}

export const IdentityImageModal: React.FC<IdentityImageModalProps> = ({
  open,
  mode,
  currentUrl,
  tptName,
  isProduction,
  onClose,
  onSave,
  onNotify,
}) => {
  const isAvatar = mode === 'avatar';
  const [draftUrl, setDraftUrl] = useState<string>(currentUrl || '');
  const [draftMime, setDraftMime] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [posX, setPosX] = useState<number>(50);
  const [posY, setPosY] = useState<number>(50);
  const [zoom, setZoom] = useState<number>(1);
  const [saving, setSaving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const dragOrigin = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setDraftUrl(currentUrl || '');
      setDraftMime('');
      setFileName('');
      setPosX(50);
      setPosY(50);
      setZoom(1);
      setErrorMsg('');
      setSaving(false);
      setConfirmRemove(false);
    }
  }, [open, currentUrl, mode]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Vui lòng chọn đúng tệp ảnh (JPG, PNG, WebP hoặc SVG).');
      e.target.value = '';
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setErrorMsg('Tệp ảnh vượt quá 4MB. Vui lòng chọn ảnh nhẹ hơn.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftUrl(reader.result);
        setDraftMime(file.type);
        setFileName(file.name);
        setPosX(50);
        setPosY(50);
        setZoom(1);
      }
    };
    reader.onerror = () => {
      setErrorMsg('Không thể đọc tệp ảnh đã chọn.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draftUrl) return;
    setIsDragging(true);
    dragOrigin.current = { x: e.clientX, y: e.clientY, px: posX, py: posY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragOrigin.current) return;
    const dx = e.clientX - dragOrigin.current.x;
    const dy = e.clientY - dragOrigin.current.y;
    const sensitivity = 0.45 / Math.max(zoom, 1);
    setPosX(Math.min(100, Math.max(0, Math.round(dragOrigin.current.px - dx * sensitivity))));
    setPosY(Math.min(100, Math.max(0, Math.round(dragOrigin.current.py - dy * sensitivity))));
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragOrigin.current = null;
  };

  const handleSave = () => {
    if (!draftUrl) {
      onSave(undefined, isAvatar ? 'Gỡ ảnh đại diện TPT' : 'Khôi phục huy hiệu mặc định');
      onClose();
      return;
    }

    // If unchanged and user didn't pan/zoom, keep existing URL directly
    if (draftUrl === currentUrl && posX === 50 && posY === 50 && zoom === 1) {
      onClose();
      return;
    }

    // Keep clean SVG DataURL untouched if no crop/zoom adjustment was made
    const isSvg = draftMime === 'image/svg+xml' || draftUrl.startsWith('data:image/svg+xml');
    if (isSvg && posX === 50 && posY === 50 && zoom === 1) {
      onSave(draftUrl, isAvatar ? 'Thay ảnh đại diện Tổng phụ trách' : 'Thay ảnh Huy hiệu Măng non');
      onClose();
      return;
    }

    setSaving(true);
    setErrorMsg('');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const preserveTransparency =
          !isAvatar ||
          draftMime === 'image/png' ||
          draftMime === 'image/webp' ||
          draftUrl.startsWith('data:image/png');
        const cropped = renderCroppedSquareDataUrl(
          img,
          posX,
          posY,
          zoom,
          isAvatar ? 256 : 360,
          preserveTransparency,
          isAvatar ? 'cover' : 'contain'
        );
        onSave(
          cropped,
          `${isAvatar ? 'Cập nhật ảnh đại diện Tổng phụ trách' : 'Cập nhật ảnh Huy hiệu Măng non'}${fileName ? ` (${fileName})` : ''}`
        );
        onClose();
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Không thể xử lý ảnh.';
        setErrorMsg(msg);
        onNotify('error', msg);
      } finally {
        setSaving(false);
      }
    };
    img.onerror = () => {
      setSaving(false);
      const msg = 'Không thể tải ảnh để cắt khung. Vui lòng thử lại với tệp JPG/PNG khác.';
      setErrorMsg(msg);
      onNotify('error', msg);
    };
    img.src = draftUrl;
  };

  const title = isAvatar
    ? 'Thay đổi ảnh đại diện Tổng phụ trách'
    : 'Thay đổi ảnh Huy hiệu Măng non';
  const subtitle = isAvatar
    ? `Hiển thị ở góc trên bên phải thanh tiêu đề (${tptName || 'Giáo viên Tổng phụ trách Đội'}).`
    : 'Hiển thị ở đầu thanh menu bên trái của Sổ Công tác Đội điện tử.';

  return (
    <>
      <Modal
        open={open}
        title={title}
        subtitle={subtitle}
        maxWidthClass="max-w-lg"
        onClose={onClose}
      >
        <div className="space-y-4">
          {/* Mode notice */}
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-50/75 border border-blue-100 text-xs text-slate-700">
            <AlertCircle className="w-4 h-4 text-[#0B5FD7] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {isProduction
                ? 'Ảnh được nén vuông gọn nhẹ và lưu cùng cấu hình đơn vị. Khi kết nối Google Apps Script, nên sao lưu hoặc đồng bộ thêm lên Google Drive.'
                : 'Ảnh được tự động cắt gọn khung tròn và lưu cục bộ trên trình duyệt (kể cả khi tải lại trang) và được đính kèm khi xuất bản sao lưu JSON.'}
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          {/* Frameless Interactive Preview */}
          <div className="flex flex-col items-center gap-3 py-2">
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`relative w-36 h-36 overflow-hidden select-none flex items-center justify-center ${
                isAvatar ? 'rounded-full' : 'rounded-xl'
              } ${
                draftUrl ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
              }`}
            >
              {draftUrl ? (
                <img
                  src={draftUrl}
                  alt={isAvatar ? 'Xem trước ảnh đại diện Tổng phụ trách' : 'Xem trước ảnh Huy hiệu Măng non'}
                  draggable={false}
                  style={{
                    objectPosition: `${posX}% ${posY}%`,
                    transform: `scale(${zoom})`,
                    transformOrigin: `${posX}% ${posY}%`,
                  }}
                  className={`w-full h-full pointer-events-none ${
                    isAvatar ? 'object-cover object-top rounded-full' : 'object-contain'
                  }`}
                />
              ) : isAvatar ? (
                <div className="w-full h-full rounded-full bg-gradient-to-br from-[#0B5FD7] to-[#2563EB] flex flex-col items-center justify-center text-white">
                  <Camera className="w-9 h-9 opacity-90" />
                  <span className="text-[11px] font-medium mt-1">Chưa có ảnh</span>
                </div>
              ) : (
                <div className="w-32 h-32 rounded-full bg-gradient-to-b from-[#EF4444] to-[#B91C1C] flex items-center justify-center">
                  <DefaultMangNonEmblem className="w-20 h-20" />
                </div>
              )}
            </div>

            {draftUrl ? (
              <div className="inline-flex items-center gap-1.5 text-[11.5px] text-slate-500">
                <Move className="w-3.5 h-3.5 text-[#0B5FD7]" />
                <span>
                  {isAvatar
                    ? 'Kéo ảnh để căn chỉnh khung mặt'
                    : 'Ảnh logo tự động giữ trọn vẹn khung hình, không bị cắt mép'}
                </span>
              </div>
            ) : (
              <span className="text-[11.5px] text-slate-500">
                {isAvatar ? 'Đang dùng biểu tượng mặc định' : 'Đang dùng huy hiệu mặc định'}
              </span>
            )}
          </div>

          {/* Crop controls when an image is selected */}
          {draftUrl && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <div>
                <label className="block text-[11.5px] font-medium text-slate-600 mb-1">
                  Ngang ({posX}%)
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={posX}
                  onChange={(e) => setPosX(Number(e.target.value))}
                  className="w-full accent-[#0B5FD7]"
                />
              </div>
              <div>
                <label className="block text-[11.5px] font-medium text-slate-600 mb-1">
                  Dọc ({posY}%)
                </label>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={posY}
                  onChange={(e) => setPosY(Number(e.target.value))}
                  className="w-full accent-[#0B5FD7]"
                />
              </div>
              <div>
                <label className="flex items-center justify-between text-[11.5px] font-medium text-slate-600 mb-1">
                  <span>Phóng to</span>
                  <span className="tabular-nums">{zoom.toFixed(2)}×</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.1).toFixed(2))))}
                    className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 cursor-pointer"
                    aria-label="Thu nhỏ"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min={0.8}
                    max={2.4}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                    className="flex-1 accent-[#0B5FD7]"
                  />
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(2.4, Number((z + 0.1).toFixed(2))))}
                    className="p-1 rounded-md border border-slate-200 bg-white hover:bg-slate-100 cursor-pointer"
                    aria-label="Phóng to"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* File picker */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={handleFileChange}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-200 bg-blue-50/70 hover:bg-blue-100/80 text-[#0B5FD7] text-sm font-medium cursor-pointer transition-colors"
              >
                <Upload className="w-4 h-4" />
                {draftUrl ? 'Chọn ảnh khác' : 'Tải ảnh từ máy'}
              </button>

              {currentUrl && (
                <button
                  type="button"
                  onClick={() => setConfirmRemove(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-sm cursor-pointer transition-colors"
                >
                  {isAvatar ? <Trash2 className="w-4 h-4" /> : <RotateCcw className="w-4 h-4" />}
                  {isAvatar ? 'Gỡ ảnh' : 'Về mặc định'}
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B5FD7] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer transition-colors"
              >
                {draftUrl ? <Check className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
                {saving ? 'Đang lưu...' : 'Lưu ảnh'}
              </button>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        open={confirmRemove}
        danger
        title={isAvatar ? 'Gỡ ảnh đại diện Tổng phụ trách?' : 'Khôi phục Huy hiệu Măng non mặc định?'}
        description={
          isAvatar
            ? 'Giao diện sẽ chuyển về biểu tượng mặc định trên thanh tiêu đề.'
            : 'Thanh menu bên trái sẽ quay lại sử dụng Huy hiệu Măng non mặc định.'
        }
        confirmLabel={isAvatar ? 'Gỡ ảnh' : 'Khôi phục'}
        onCancel={() => setConfirmRemove(false)}
        onConfirm={() => {
          onSave(undefined, isAvatar ? 'Gỡ ảnh đại diện Tổng phụ trách' : 'Khôi phục Huy hiệu Măng non mặc định');
          setConfirmRemove(false);
          onClose();
        }}
      />
    </>
  );
};
