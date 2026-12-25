// thong-bao-thanh-toan: nơi báo có tiền gọi tới. Đây là API DUY NHẤT không yêu cầu đăng nhập (C15), nên chữ ký là bắt buộc.
// Nhận hai dạng, cùng một khoá bí mật CHU_KY_THONG_BAO_THANH_TOAN:
//  1. SePay (có tiêu đề X-SePay-Signature): ký trên `${giờ}.${thân gốc}`. SePay chỉ coi là xong khi nhận HTTP 200 và {"success":true}.
//  2. Cổng thử của dự án: HMAC-SHA256 hex của `${maGiaoDich}|${maDon}|${soTien}` nằm trong thân, trường chuKy.
// Thứ tự: kiểm chữ ký (chưa đúng thì không chạm cơ sở dữ liệu), rồi xu_ly_thong_bao_cong làm phần còn lại
// trong một giao dịch (khoá đơn, gửi lặp chỉ xử lý một lần, sai tiền hoặc đến trễ thì chờ kiểm tra, không mở gói).
// Không ghi chữ ký, mã đơn, số tiền hay nội dung chuyển khoản vào log.
import { docThongBao, docThongBaoSePay, kiemChuKy, kiemChuKySePay, type KetQuaThongBao } from "../_shared/cong-thanh-toan.ts";
import { khachDichVu, loi, phucVuCongKhai } from "../_shared/chung.ts";

phucVuCongKhai("thong-bao-thanh-toan", 4096, async (than, tieuDe, thanGoc) => {
  const khoa = Deno.env.get("CHU_KY_THONG_BAO_THANH_TOAN");
  // Chưa cấu hình khoá thì không nhận gì: lỗi máy chủ (bên gửi sẽ thử lại), không bao giờ mở gói
  if (!khoa) throw loi("LOI_MAY_CHU");

  const chuKySePay = tieuDe.get("x-sepay-signature");
  if (chuKySePay !== null) {
    if (!(await kiemChuKySePay(khoa, chuKySePay, tieuDe.get("x-sepay-timestamp"), thanGoc, Date.now()))) return { trangThai: 401, gt: { success: false } };
    const tb = docThongBaoSePay(than);
    if (!tb) return { trangThai: 400, gt: { success: false } };
    if (tb !== "bo-qua") await xuLy(tb);
    return { trangThai: 200, gt: { success: true } };
  }

  const tb = docThongBao(than);
  if (!tb) throw loi("DU_LIEU_SAI");
  if (!(await kiemChuKy(khoa, tb))) return { trangThai: 401, gt: { ok: false, ketQua: "sai-chu-ky" satisfies KetQuaThongBao } };
  // Bên gửi chỉ cần biết đã nhận (HTTP 200) để không gửi lại; kết quả chi tiết dành cho cổng thử và test
  return { trangThai: 200, gt: { ok: true, ketQua: await xuLy(tb) } };
});

async function xuLy(tb: { maGiaoDich: string; maDon: string; soTien: number }): Promise<KetQuaThongBao> {
  const { data, error } = await khachDichVu().rpc("xu_ly_thong_bao_cong", { p_ma_giao_dich: tb.maGiaoDich, p_ma_don: tb.maDon, p_so_tien: tb.soTien });
  if (error || (data !== "da-mo-goi" && data !== "trung-lap" && data !== "cho-kiem-tra")) throw loi("LOI_MAY_CHU");
  return data;
}
