// tao-don-hang: tạo đơn thanh toán. Số tiền do máy chủ lấy từ bảng goi, không nhận từ trình duyệt (C14).
// Cùng khoaChongLap thì trả lại đúng đơn cũ. Ghi đơn bằng hàm tao_don (chỉ service_role gọi được).
// Khoá dịch vụ chỉ dùng trong hàm này, không bao giờ trả ra ngoài hay ghi log.
import { cheSoTaiKhoan, taoNoiDungQR } from "../_shared/cong-thanh-toan.ts";
import { gioiHan, gopKetQuaRpc, khachDichVu, loi, phucVu } from "../_shared/chung.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const KHOA = /^[A-Za-z0-9_-]{8,64}$/;

phucVu("tao-don-hang", async (nc) => {
  let than: unknown;
  try { than = await nc.req.json(); } catch { throw loi("DU_LIEU_SAI"); }
  const o = (typeof than === "object" && than !== null ? than : {}) as { goiId?: unknown; khoaChongLap?: unknown };
  if (typeof o.goiId !== "string" || !UUID.test(o.goiId) || typeof o.khoaChongLap !== "string" || !KHOA.test(o.khoaChongLap)) {
    throw loi("DU_LIEU_SAI");
  }

  await gioiHan(nc, "tao_don");

  const { data, error } = await khachDichVu().rpc("tao_don", { p_nguoi: nc.nguoiDung.id, p_goi: o.goiId, p_khoa: o.khoaChongLap });
  if (error) throw loi("LOI_MAY_CHU");
  const kq = gopKetQuaRpc<{ ok: true; maDon: string; don: { soTien: number } }>(data);

  const soTaiKhoanHienThi = cheSoTaiKhoan(Deno.env.get("SO_TAI_KHOAN_HIEN_THI"));
  return {
    don: kq.don,
    maDon: kq.maDon,
    noiDungQR: taoNoiDungQR(kq.maDon, kq.don.soTien, soTaiKhoanHienThi),
    soTaiKhoanHienThi,
  };
});
