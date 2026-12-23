// thong-bao-thanh-toan: cổng thanh toán gọi tới. Đây là API DUY NHẤT không yêu cầu đăng nhập (C15),
// nên chữ ký là bắt buộc: HMAC-SHA256 hex của `${maGiaoDich}|${maDon}|${soTien}` bằng CHU_KY_THONG_BAO_THANH_TOAN.
// Thứ tự: đọc hình dạng, kiểm chữ ký (chưa đúng thì không chạm cơ sở dữ liệu), rồi xu_ly_thong_bao_cong làm phần còn lại
// trong một giao dịch (khoá đơn, gửi lặp chỉ xử lý một lần, sai tiền hoặc đến trễ thì chờ kiểm tra, không mở gói).
// Không ghi chữ ký, mã đơn hay số tiền vào log.
import { docThongBao, kiemChuKy, type KetQuaThongBao } from "../_shared/cong-thanh-toan.ts";
import { khachDichVu, loi, phucVuCongKhai } from "../_shared/chung.ts";

phucVuCongKhai("thong-bao-thanh-toan", 4096, async (than) => {
  const khoa = Deno.env.get("CHU_KY_THONG_BAO_THANH_TOAN");
  // Chưa cấu hình khoá thì không nhận gì: lỗi máy chủ (cổng sẽ thử lại), không bao giờ mở gói
  if (!khoa) throw loi("LOI_MAY_CHU");

  const tb = docThongBao(than);
  if (!tb) throw loi("DU_LIEU_SAI");

  if (!(await kiemChuKy(khoa, tb))) {
    const kq: KetQuaThongBao = "sai-chu-ky";
    return { trangThai: 401, gt: { ok: false, ketQua: kq } };
  }

  const { data, error } = await khachDichVu().rpc("xu_ly_thong_bao_cong", {
    p_ma_giao_dich: tb.maGiaoDich, p_ma_don: tb.maDon, p_so_tien: tb.soTien,
  });
  if (error) throw loi("LOI_MAY_CHU");
  if (data !== "da-mo-goi" && data !== "trung-lap" && data !== "cho-kiem-tra") throw loi("LOI_MAY_CHU");
  // Cổng chỉ cần biết đã nhận (HTTP 200) để không gửi lại; kết quả chi tiết dành cho nhật ký của cổng giả lập và test
  return { trangThai: 200, gt: { ok: true, ketQua: data as KetQuaThongBao } };
});
