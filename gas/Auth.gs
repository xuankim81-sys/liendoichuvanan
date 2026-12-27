/**
 * Auth.gs — Kiểm tra phân quyền ở backend (không chỉ ẩn nút trên giao diện)
 */

function getCurrentUser(emailFromClient) {
  const sessionEmail = Session.getActiveUser().getEmail();
  const email = (sessionEmail || emailFromClient || '').trim().toLowerCase();
  if (!email) {
    return null;
  }
  const users = readAllRows('01_USERS');
  const found = users.find(function (u) {
    return String(u.email || '').trim().toLowerCase() === email && String(u.status) === 'Hoạt động';
  });
  return found || null;
}

function requireRole(user, allowedRoles) {
  if (!user) {
    throw new Error('Không xác định được tài khoản hợp lệ trong 01_USERS.');
  }
  if (allowedRoles.indexOf(String(user.role)) === -1) {
    throw new Error('Tài khoản (' + user.role + ') không có quyền thực hiện thao tác này.');
  }
}

function requireTeamAccess(user, teamId) {
  if (!user) throw new Error('Chưa đăng nhập.');
  if (user.role === APP_CONFIG.ROLES.ADMIN || user.role === APP_CONFIG.ROLES.TPT) {
    return true;
  }
  if (user.role === APP_CONFIG.ROLES.GVPT && String(user.assigned_team_id) === String(teamId)) {
    return true;
  }
  throw new Error('Bạn không có quyền truy cập Chi đội này.');
}
