# edura-landingpage-purple

Landing page đăng ký tư vấn Kaiwa. Form gửi dữ liệu đến `POST /api/leads` trên Vercel để lưu vào bảng `public.kaiwa_leads` trong Supabase. Google Apps Script đọc các lead chưa đồng bộ mỗi phút và ghi vào Google Sheet.

Mỗi KOC dùng một đường dẫn riêng, ví dụ `https://TEN-MIEN/?koc=KOC01&utm_source=koc&utm_medium=video`. Mã `KOC01` được lưu trong Supabase và cột **Mã tracking** của Sheet. Đăng ký qua link chung có cột **Mã tracking** trống.

## Cấu hình triển khai

1. Mở **SQL Editor** trong dự án Supabase dùng để nhận đăng ký, chạy [supabase/kaiwa_leads.sql](supabase/kaiwa_leads.sql) nếu tạo mới, sau đó chạy [supabase/kaiwa_leads_tracking.sql](supabase/kaiwa_leads_tracking.sql) để thêm mã KOC, Facebook và trạng thái đồng bộ.
2. Import repo vào Vercel, chọn **Framework Preset → Other**, dùng thư mục gốc làm **Root Directory** và để trống **Build Command**.
3. Trong **Settings → Environment Variables**, thêm `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` và `GOOGLE_SHEETS_SYNC_SECRET` theo [.env.example](.env.example). Chỉ đặt service-role key ở biến server.
4. Deploy. Gửi thử một đăng ký và kiểm tra **Supabase → Table Editor → kaiwa_leads**.

## Đồng bộ Google Sheet

1. Mở [Google Sheet đích](https://docs.google.com/spreadsheets/d/1GiO6ngD4Wi-nnt7VxsQ2PFltUs55RqecCrnMBmoK8TU/edit?gid=0#gid=0). Tài khoản chạy Apps Script cần quyền chỉnh sửa Sheet.
2. Mở **Extensions → Apps Script**, dán [google-apps-script/Code.gs](google-apps-script/Code.gs) và lưu.
3. Trong **Project Settings → Script properties**, thêm `KAIWA_SYNC_URL` bằng URL production dạng `https://TEN-MIEN/api/sheet-leads` và `KAIWA_SYNC_SECRET` bằng đúng giá trị `GOOGLE_SHEETS_SYNC_SECRET`. Dùng một chuỗi ngẫu nhiên dài cho secret chung.
4. Chạy hàm `installKaiwaSync` và cấp quyền bằng tài khoản có quyền chỉnh sửa Sheet. Hàm đồng bộ lô đầu tiên và tạo trigger mỗi phút cho các đăng ký còn lại.

Script ghi vào tab có `gid=0`, giữ các cột hiện có và bổ sung Email, số điện thoại, nơi ở, thời gian, UTM và mã ID chống trùng. Các đăng ký cũ trong Supabase cũng được lấy. Cột **Trình độ tiếng Nhật** để trống vì form hiện chưa hỏi trường đó.

Chạy `npx vercel dev` để thử cả trang và API cục bộ với biến môi trường của dự án Vercel. Máy chủ tĩnh chỉ phục vụ giao diện.
