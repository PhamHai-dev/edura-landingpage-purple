# edura-landingpage-purple

Landing page đăng ký tư vấn Kaiwa. Form thu **Họ và tên**, **Trình độ tiếng Nhật**, **Số điện thoại Zalo** và **Link Facebook** (tùy chọn). API lưu vào bảng `public.kaiwa_leads` trong Supabase. Google Apps Script đồng bộ các đăng ký sang Google Sheet mỗi phút.

Mỗi KOC dùng một đường dẫn riêng, ví dụ `https://TEN-MIEN/?koc=KOC01&utm_source=koc&utm_medium=video`. Mã `KOC01` được lưu trong Supabase và cột **Mã tracking** của Sheet. Đăng ký qua link chung có cột **Mã tracking** trống.

## Cấu hình triển khai

1. Với Supabase mới, chạy [kaiwa_leads.sql](supabase/kaiwa_leads.sql) trong **SQL Editor**. Với bảng hiện tại có `email`, `phone`, `residence` và `zalo_line`, chạy [kaiwa_leads_form_fields.sql](supabase/kaiwa_leads_form_fields.sql) trước khi deploy form mới.
2. Import repo vào Vercel, chọn **Framework Preset → Other**, dùng thư mục gốc làm **Root Directory** và để trống **Build Command**.
3. Trong **Settings → Environment Variables**, thêm `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` và `GOOGLE_SHEETS_SYNC_SECRET` theo [.env.example](.env.example). Chỉ đặt service-role key ở biến server.
4. Nếu Sheet đang chạy đồng bộ, cập nhật Apps Script theo hướng dẫn bên dưới trước khi deploy để cột **Trình độ tiếng Nhật** được điền ngay khi có bản ghi mới. Sau khi deploy, gửi thử một đăng ký và kiểm tra **Supabase → Table Editor → kaiwa_leads**.

Dữ liệu mới dùng `name`, `japanese_level`, `zalo_phone` và `facebook_url`. Bản cập nhật trước deploy sao chép số Zalo cũ sang `zalo_phone` và cho phép các cột cũ để trống. Sau khi form 4 trường trên Vercel đã ghi thành công một đăng ký mới vào Supabase, chạy [kaiwa_leads_drop_legacy_fields.sql](supabase/kaiwa_leads_drop_legacy_fields.sql) để xóa `email`, `phone`, `residence` và `zalo_line` cùng các giá trị còn lưu trong các cột này.

## Đồng bộ Google Sheet

1. Mở [Google Sheet đích](https://docs.google.com/spreadsheets/d/1GiO6ngD4Wi-nnt7VxsQ2PFltUs55RqecCrnMBmoK8TU/edit?gid=0#gid=0). Tài khoản chạy Apps Script cần quyền chỉnh sửa Sheet.
2. Mở **Extensions → Apps Script**, dán [google-apps-script/Code.gs](google-apps-script/Code.gs) và lưu.
3. Trong **Project Settings → Script properties**, thêm `KAIWA_SYNC_URL` bằng URL production dạng `https://TEN-MIEN/api/sheet-leads` và `KAIWA_SYNC_SECRET` bằng đúng giá trị `GOOGLE_SHEETS_SYNC_SECRET`. Dùng một chuỗi ngẫu nhiên dài cho secret chung.
4. Chạy hàm `installKaiwaSync` và cấp quyền bằng tài khoản có quyền chỉnh sửa Sheet. Hàm đồng bộ lô đầu tiên và tạo trigger mỗi phút cho các đăng ký còn lại.

Script ghi vào tab `gid=0` theo tên cột. Các cột nghiệp vụ gồm **Mã tracking**, **Họ và tên**, **Trình độ tiếng Nhật**, **Số zalo** và **Link facebook**. Script cũng ghi thời gian, UTM và ID chống trùng. Với đăng ký trước đây, cột **Trình độ tiếng Nhật** để trống. Có thể ẩn các cột Email, Số điện thoại và Nơi ở nếu chúng đã được bản đồng bộ cũ tạo.

Chạy `npx vercel dev` để thử cả trang và API cục bộ với biến môi trường của dự án Vercel. Máy chủ tĩnh chỉ phục vụ giao diện.
