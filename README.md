# edura-landingpage-purple

Landing page đăng ký tư vấn Kaiwa. Form gửi dữ liệu đến `POST /api/leads` trên Vercel để lưu vào bảng `public.kaiwa_leads` trong Supabase.

## Cấu hình triển khai

1. Mở **SQL Editor** trong dự án Supabase dùng để nhận đăng ký, rồi chạy [supabase/kaiwa_leads.sql](supabase/kaiwa_leads.sql).
2. Import repo vào Vercel, chọn **Framework Preset → Other**, dùng thư mục gốc làm **Root Directory** và để trống **Build Command**.
3. Trong **Settings → Environment Variables**, thêm `SUPABASE_URL` và `SUPABASE_SERVICE_ROLE_KEY` theo [.env.example](.env.example). Dùng Supabase secret key hoặc service-role key ở biến thứ hai và chỉ đặt biến này ở môi trường server.
4. Deploy. Gửi thử một đăng ký và kiểm tra **Supabase → Table Editor → kaiwa_leads**. Form chuyển đến trang cảm ơn khi API xác nhận đã lưu.

Chạy `npx vercel dev` để thử cả trang và API cục bộ với biến môi trường của dự án Vercel. Máy chủ tĩnh chỉ phục vụ giao diện.
