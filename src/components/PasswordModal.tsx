import React, { useEffect, useState } from 'react';
import {
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  AlertCircle,
  Loader2,
  Check,
} from 'lucide-react';
import { Modal } from './ConfirmModal';
import {
  changeAdminPassword,
  setupInitialPassword,
  verifyAdminPassword,
} from '../services/authApi';
import { UserRole } from '../types';
import { ROLE_LABELS } from '../utils/permissions';

export type PasswordModalIntent =
  | { type: 'switch_role'; targetRole: UserRole }
  | { type: 'setup' }
  | { type: 'change' };

interface PasswordModalProps {
  open: boolean;
  intent: PasswordModalIntent | null;
  configured: boolean;
  envManaged: boolean;
  sessionToken: string | null;
  onClose: () => void;
  onSuccessSwitch: (targetRole: UserRole, token?: string | null) => void;
  onSuccessSetup: (token?: string | null, pendingRole?: UserRole) => void;
  onSuccessChange: (token?: string | null) => void;
  onSwitchToChangeMode: () => void;
}

export const PasswordModal: React.FC<PasswordModalProps> = ({
  open,
  intent,
  configured,
  envManaged,
  sessionToken,
  onClose,
  onSuccessSwitch,
  onSuccessSetup,
  onSuccessChange,
  onSwitchToChangeMode,
}) => {
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (open) {
      setPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPwd(false);
      setShowNewPwd(false);
      setSubmitting(false);
      setErrorMsg('');
    }
  }, [open, intent]);

  if (!open || !intent) return null;

  const isSetupMode =
    intent.type === 'setup' || (intent.type === 'switch_role' && !configured);
  const isChangeMode = intent.type === 'change' && configured;
  const targetRole = intent.type === 'switch_role' ? intent.targetRole : undefined;

  let title = 'Xác thực mật khẩu';
  let subtitle = '';
  if (isSetupMode) {
    title = 'Thiết lập mật khẩu Admin lần đầu';
    subtitle =
      'Tạo mật khẩu dùng để bảo vệ thao tác chuyển đổi giữa quyền Admin (chỉnh sửa) và Chỉ xem.';
  } else if (isChangeMode) {
    title = 'Đổi mật khẩu quản trị';
    subtitle =
      'Nhập mật khẩu hiện tại và mật khẩu mới để cập nhật quyền chuyển đổi Admin / Chỉ xem.';
  } else if (targetRole) {
    const isToViewer = targetRole === 'VIEWER' || targetRole === 'GVPT';
    title = isToViewer
      ? 'Xác nhận chuyển sang chế độ Chỉ xem'
      : `Mở khóa ${ROLE_LABELS[targetRole]}`;
    subtitle = isToViewer
      ? 'Nhập mật khẩu để khóa toàn bộ chỉnh sửa và chuyển sang chế độ Chỉ xem.'
      : `Nhập mật khẩu quản trị để chuyển sang ${ROLE_LABELS[targetRole]}.`;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (isSetupMode) {
      if (newPassword.length < 6) {
        setErrorMsg('Mật khẩu cần tối thiểu 6 ký tự.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setErrorMsg('Xác nhận mật khẩu chưa khớp.');
        return;
      }
      setSubmitting(true);
      const res = await setupInitialPassword(newPassword, confirmPassword);
      setSubmitting(false);
      if (!res.ok) {
        setErrorMsg(res.error || 'Không thể thiết lập mật khẩu.');
        return;
      }
      onSuccessSetup(res.token || null, targetRole);
      return;
    }

    if (isChangeMode) {
      if (!password) {
        setErrorMsg('Vui lòng nhập mật khẩu hiện tại.');
        return;
      }
      if (newPassword.length < 6) {
        setErrorMsg('Mật khẩu mới cần tối thiểu 6 ký tự.');
        return;
      }
      if (newPassword === password) {
        setErrorMsg('Mật khẩu mới phải khác mật khẩu hiện tại.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setErrorMsg('Xác nhận mật khẩu mới chưa khớp.');
        return;
      }
      setSubmitting(true);
      const res = await changeAdminPassword(password, newPassword, confirmPassword, sessionToken);
      setSubmitting(false);
      if (!res.ok) {
        setErrorMsg(res.error || 'Không thể đổi mật khẩu.');
        return;
      }
      onSuccessChange(res.token ?? null);
      return;
    }

    if (targetRole) {
      if (!password) {
        setErrorMsg('Vui lòng nhập mật khẩu.');
        return;
      }
      setSubmitting(true);
      const isToViewer = targetRole === 'VIEWER' || targetRole === 'GVPT';
      const res = await verifyAdminPassword(
        password,
        isToViewer ? 'SWITCH_VIEWER' : 'UNLOCK_ADMIN',
        sessionToken
      );
      setSubmitting(false);
      if (!res.ok) {
        setErrorMsg(res.error || 'Mật khẩu không đúng.');
        return;
      }
      onSuccessSwitch(targetRole, isToViewer ? null : res.token || null);
    }
  };

  return (
    <Modal open={open} title={title} subtitle={subtitle} maxWidthClass="max-w-md" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {isChangeMode && envManaged && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Mật khẩu hiện đang được quản lý qua biến môi trường{' '}
              <span className="font-mono font-semibold">ADMIN_PASSWORD</span>. Hãy cập nhật trực tiếp tại mục{' '}
              <strong>Settings &gt; Secrets</strong> để thay đổi.
            </p>
          </div>
        )}

        {isSetupMode && (
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-50/80 border border-blue-100 text-xs text-slate-700">
            <ShieldCheck className="w-4 h-4 text-[#0B5FD7] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Mật khẩu được mã hóa an toàn trên máy chủ (không lưu mật khẩu gốc trong trình duyệt). Bạn có thể thay đổi lại bất cứ lúc nào trong mục <strong>Cài đặt hệ thống</strong> hoặc menu tài khoản.
            </p>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!isSetupMode && !(isChangeMode && envManaged) && (
          <div>
            <label
              htmlFor="pwd-current-input"
              className="block text-xs font-medium text-slate-600 mb-1.5"
            >
              {isChangeMode ? 'Mật khẩu hiện tại' : 'Mật khẩu quản trị'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="pwd-current-input"
                type={showPwd ? 'text' : 'password'}
                autoFocus
                autoComplete={isChangeMode ? 'current-password' : 'off'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu..."
                className="w-full h-10 pl-9 pr-10 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[#0B5FD7]"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="p-1.5 text-slate-400 hover:text-slate-600 absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                aria-label={showPwd ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {(isSetupMode || (isChangeMode && !envManaged)) && (
          <>
            <div>
              <label
                htmlFor="pwd-new-input"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                {isSetupMode ? 'Mật khẩu mới (tối thiểu 6 ký tự)' : 'Mật khẩu mới'}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="pwd-new-input"
                  type={showNewPwd ? 'text' : 'password'}
                  autoFocus={isSetupMode}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Ít nhất 6 ký tự..."
                  className="w-full h-10 pl-9 pr-10 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[#0B5FD7]"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPwd((v) => !v)}
                  className="p-1.5 text-slate-400 hover:text-slate-600 absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                  aria-label={showNewPwd ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                >
                  {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="pwd-confirm-input"
                className="block text-xs font-medium text-slate-600 mb-1.5"
              >
                Xác nhận mật khẩu mới
              </label>
              <div className="relative">
                <Check className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="pwd-confirm-input"
                  type={showNewPwd ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới..."
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-[#0B5FD7]"
                />
              </div>
            </div>
          </>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
          <div>
            {!isSetupMode && !isChangeMode && configured && !envManaged && (
              <button
                type="button"
                onClick={onSwitchToChangeMode}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#0B5FD7] hover:underline cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" />
                Đổi mật khẩu
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded-lg border border-slate-200 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {isChangeMode && envManaged ? 'Đóng' : 'Hủy'}
            </button>
            {!(isChangeMode && envManaged) && (
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B5FD7] hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-medium cursor-pointer transition-colors"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {isSetupMode
                  ? 'Tạo mật khẩu'
                  : isChangeMode
                  ? 'Cập nhật mật khẩu'
                  : 'Xác nhận'}
              </button>
            )}
          </div>
        </div>
      </form>
    </Modal>
  );
};
