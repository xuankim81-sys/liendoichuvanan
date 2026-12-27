# HƯỚNG DẪN TRIỂN KHAI & SỬ DỤNG
## SỔ CÔNG TÁC ĐỘI ĐIỆN TỬ — LIÊN ĐỘI TRƯỜNG THCS CHU VĂN AN (NĂM HỌC 2026–2027)

> **Lưu ý kiến trúc quan trọng:** Môi trường Google AI Studio Preview không chạy trực tiếp Google Apps Script. Vì vậy phần mềm tách bạch rõ ràng:
> - **Chế độ Xem trước (Preview):** Chạy ngay trên giao diện React với dữ liệu mẫu (15 Chi đội: 8 Điểm chính + 4 Điểm trường 1 + 3 Điểm trường 2), lưu cục bộ trên trình duyệt để trải nghiệm và kiểm thử.
> - **Chế độ Thực tế (Production):** Kết nối trực tiếp tới Google Sheets + Google Drive thông qua bộ mã Google Apps Script trong thư mục `/gas/`.

---

## 1. HƯỚNG DẪN TẠO GOOGLE SHEETS (CƠ SỞ DỮ LIỆU)
1. Truy cập Google Drive của nhà trường (tài khoản Quản trị viên / Tổng phụ trách Đội).
2. Tạo một Google Spreadsheet mới, đặt tên: **`CSDL_SO_CONG_TAC_DOI_THCS_CVA`**.
3. Sao chép **Spreadsheet ID** từ thanh địa chỉ trình duyệt (phần nằm giữa `/d/` và `/edit`).
4. Không cần tạo thủ công 30 Sheet — hàm `initializeDatabase()` trong Apps Script sẽ tự động tạo đủ 30 Sheet (`00_CONFIG` → `29_BACKUP_LOGS`) cùng tiêu đề cột chuẩn.

## 2. HƯỚNG DẪN TẠO THƯ MỤC GOOGLE DRIVE
1. Tạo thư mục gốc trên Google Drive, đặt tên: **`HO_SO_LIEN_DOI_THCS_CHU_VAN_AN`**.
2. Sao chép **Folder ID** từ thanh địa chỉ trình duyệt.
3. Khuyến nghị phân quyền thư mục ở chế độ **Riêng tư (chỉ Ban Giám hiệu, Quản trị viên và Tổng phụ trách Đội)** — **tuyệt đối không để công khai danh sách hoặc ảnh học sinh**.
4. Các thư mục con (`01_ANH_BIA_LIEN_DOI`, `99_SAO_LUU`) sẽ được Apps Script tự tạo khi sử dụng.

## 3. CẤU HÌNH GOOGLE APPS SCRIPT
1. Mở Google Spreadsheet vừa tạo → chọn **Tiện ích mở rộng (Extensions) → Apps Script**.
2. Tạo lần lượt các tệp mã nguồn giống hệt thư mục `/gas/`:
   - `Config.gs`, `Utils.gs`, `Database.gs`, `Auth.gs`, `DriveService.gs`, `TeamService.gs`, `StudentService.gs`, `PlanService.gs`, `ActivityService.gs`, `CompetitionService.gs`, `ReportService.gs`, `BackupService.gs`, `Code.gs`.
3. Vào **Cài đặt dự án (Project Settings) → Thuộc tính tập lệnh (Script Properties)**, thêm 2 khóa:
   - `SPREADSHEET_ID`: Dán ID Spreadsheet bước 1.
   - `DRIVE_ROOT_FOLDER_ID`: Dán ID Thư mục Drive bước 2.
4. Quay lại trình soạn thảo, chọn hàm **`initializeDatabase`** → nhấn **Chạy (Run)** → cấp quyền truy cập cho ứng dụng của riêng đơn vị.
5. Mở Sheet **`01_USERS`**, thêm ít nhất 1 dòng tài khoản Quản trị viên (`role = ADMIN`, `status = Hoạt động`, điền đúng email Google thật của người quản trị).

## 4. TRIỂN KHAI WEB APP & KẾT NỐI
1. Trong Apps Script, nhấn **Triển khai (Deploy) → Tùy chọn triển khai mới (New deployment)**.
2. Chọn loại: **Ứng dụng web (Web app)**.
3. **Thực thi dưới quyền:** Tôi (Chủ sở hữu Spreadsheet).
4. **Người có quyền truy cập:** Chỉ người trong tổ chức / tài khoản được cấp quyền (tùy chính sách Google Workspace của nhà trường).
5. Sao chép **URL Web App** (`https://script.google.com/macros/s/.../exec`).
6. Mở ứng dụng Sổ Công tác Đội điện tử → vào **Hệ thống → Cài đặt**:
   - Chuyển **Chế độ vận hành** sang **Production**.
   - Dán **URL Web App**, **Spreadsheet ID**, **Drive Folder ID**.
   - Nhấn **Kiểm tra kết nối Apps Script** để xác nhận kết nối thật trước khi lưu.

## 5. SAO LƯU & PHỤC HỒI
- **Trên Google Sheets:** Gọi tác vụ `createBackup` trong Apps Script hoặc thiết lập **Trình kích hoạt (Triggers)** chạy hàm sao lưu hàng tuần sang thư mục `99_SAO_LUU` trên Google Drive.
- **Trên giao diện Web:** Vào **Hệ thống → Sao lưu & Phục hồi** → nhấn **Tải bản sao lưu JSON** định kỳ cuối tuần và cuối mỗi học kỳ; dùng **Phục hồi từ tệp JSON** khi cần khôi phục.
- **Bàn giao cuối năm học:** Vào **Hồ sơ & Báo cáo → Bàn giao dữ liệu**, tạo biên bản bàn giao, khóa năm học cũ trong Sheet `03_ACADEMIC_YEARS` và **không xóa dữ liệu cũ**.

## 6. HƯỚNG DẪN SỬ DỤNG NHANH CHO TỔNG PHỤ TRÁCH ĐỘI
1. **Ảnh bìa Liên đội:** Quản trị viên nhấn *Chỉnh sửa ảnh bìa* ở đầu trang Dashboard để tải ảnh chụp thật của Liên đội (16:9), kéo để căn chỉnh vị trí, phóng to/thu nhỏ và lưu.
2. **Tổ chức Đội:** Cập nhật danh sách Chi đội trước, sau đó nhập danh sách đội viên bằng **Excel** từ nguồn dùng chung của nhà trường (không nhập lại thủ công).
3. **Thi đua 3 điểm trường:** Chọn đúng tab (`ĐIỂM CHÍNH`, `ĐIỂM TRƯỜNG 1`, `ĐIỂM TRƯỜNG 2`), chọn tuần/tháng, nhấn *Chấm* để áp dụng nhanh tiêu chí cộng/trừ (công thức cố định `Điểm cuối = Điểm nền + Điểm cộng − Điểm trừ`). Khi hoàn tất tuần, nhấn *Khóa sổ tuần* để bảo toàn số liệu và xuất Excel/Word/In.
4. **Hoạt động & Báo cáo:** Mỗi hoạt động chỉ nhập 1 lần tại *Quản lý hoạt động* (hệ thống tự sinh mã duy nhất); khi vào *Báo cáo thống kê*, chọn 1 trong 12 mẫu báo cáo để tự động tổng hợp, chỉnh sửa và xuất Word/Excel/PDF.
5. **Trợ lý AI:** Dùng để gợi ý khung kế hoạch, nội dung sinh hoạt hoặc tóm tắt báo cáo; luôn kiểm tra và xác nhận lại thông tin trước khi lưu chính thức.
