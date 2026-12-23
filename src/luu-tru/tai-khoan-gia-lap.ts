import { PHIEN_BAN_CHINH_SACH, dichVuChuaCauHinh, type DichVuTaiKhoan, type PhienPhuHuynh } from "./tai-khoan";

/**
 * Dịch vụ tài khoản GIẢ, chỉ để xem giao diện và chạy test màn hình phụ huynh khi build đặt VITE_THANH_TOAN_GIA_LAP=1
 * và không có Supabase. Đã đăng nhập, đã xác minh, đã đồng ý. Không gọi mạng, không ghi gì xuống máy. Không dùng cho bản phát hành.
 */
export function dichVuTaiKhoanGiaLap(): DichVuTaiKhoan {
  const phien: PhienPhuHuynh = { id: "gia-dinh-mau-cua-toi", email: "phu-huynh@mau.local", daXacMinhEmail: true, khoiPhucMatKhau: false, dangNhapLuc: Math.floor(Date.now() / 1000) };
  const ok = { ok: true as const, gt: undefined };
  return {
    ...dichVuChuaCauHinh(),
    coBackend: true,
    async phien() { return phien; },
    async dongYHienTai() { return { ok: true, gt: { phienBan: PHIEN_BAN_CHINH_SACH, dongY: true, luc: new Date().toISOString() } }; },
    async ghiDongY() { return ok; },
    async dangXuat() { /* bản giả lập: giữ nguyên phiên */ },
    async dsBe() { return { ok: true, gt: [] }; },
    async luuBe() { return ok; }, async xoaBe() { return ok; },
    async dongBoNgay() { return ok; },
    trangThaiDongBo() { return { loai: "da-dong-bo", lanCuoi: new Date().toISOString() }; },
  };
}
