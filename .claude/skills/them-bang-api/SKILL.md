---
name: them-bang-api
description: Thêm hoặc sửa bảng dữ liệu, chính sách RLS, hàm RPC hay Edge Function trên Supabase chạy ở máy này, kèm test phân quyền. Dùng từ chặng 1B khi được yêu cầu thêm bảng, API, quyền truy cập hoặc đồng bộ.
---

# Thêm bảng hoặc API

## Các bước

1. Đọc C13, C15 trong `TAI_LIEU_WEB_HOC_TAP.md`. Thanh toán, quản trị đọc thêm C14.
2. Viết bảng quyền trước khi viết SQL: khách, đúng chủ, nhà khác, quản trị được đọc, thêm, sửa, xoá gì.
3. Chọn loại API theo C15: bảng có RLS, RPC khi ghi nhiều bảng, Edge Function khi cần khoá bí mật.
4. Tạo migration mới bằng `npx supabase migration new <ten>`. Trong cùng file: bảng, khoá ngoại, ràng buộc, chỉ mục, bật RLS và chính sách quyền.
5. RPC: chạy bằng quyền người gọi, thu quyền mặc định rồi chỉ cấp cho vai trò cần:

   ```sql
   revoke execute on function public.ten_ham(uuid) from public, anon;
   grant execute on function public.ten_ham(uuid) to authenticated;
   ```

6. Edge Function: kiểm tra tên miền, phiên đăng nhập, dữ liệu gửi lên. Trả lỗi đúng dạng `{ ma, thongBao, thuLai }` và mã lỗi ở C15.
7. Tạo lại kiểu TypeScript từ cơ sở dữ liệu, không gõ tay.
8. Đưa bảng quyền cho `kiem-thu` viết test trong `supabase/tests/`. Mỗi bảng: đúng chủ, nhà khác, khách. Mỗi API: đúng, thiếu quyền, dữ liệu sai, gửi lặp.

## Lỗi cần tránh

- Bảng mới quên bật RLS, hoặc chính sách chỉ có `using` mà thiếu `with check` khi thêm, sửa.
- `security definer` không đặt `search_path` cố định hoặc không tự kiểm tra chủ sở hữu.
- Cho trình duyệt ghi thẳng vào `tien_do`, `luot_hoc`, `tra_loi`, `goi`, `don_hang`, `giao_dich`, `quyen_dung`.
- Tin `gia_dinh_id`, số tiền hay vai trò do trình duyệt gửi lên.
- Báo lỗi làm lộ dữ liệu nhà khác hoặc email có tồn tại.
- Gửi lại cùng UUID tạo bản ghi trùng, hoặc máy này ghi đè máy kia.
- Sửa migration đã giao thay vì thêm file mới.
- Khoá bí mật trong `src/`, `dist/` hay log. File `.env` chưa có trong `.gitignore`.
- Chạy `supabase login`, `link`, `db push`, `functions deploy`.

## Lệnh kiểm tra

Docker Desktop phải đang chạy.

```bash
npx supabase start
npx supabase db reset
npx supabase test db
npm run build && npm test
grep -rnE "service_role|sb_secret_" src dist
```

`db reset` xoá sạch dữ liệu thử trên máy rồi tạo lại từ đầu. Đạt khi: tạo lại không lỗi, test phân quyền qua hết, dòng `grep` không in ra gì.
