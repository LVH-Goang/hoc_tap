// xoa-gia-dinh: xoá thật dữ liệu học, bé, đồng ý, gia đình và người dùng Auth.
// Điều kiện: cauXacNhan đúng "XOA" và phiên vừa đăng nhập bằng mật khẩu trong vòng 5 phút.
// Thời điểm đăng nhập đọc từ claim amr của JWT (đã được getUser xác nhận), không tin giá trị trình duyệt gửi.
// Khoá dịch vụ chỉ dùng trong hàm này, đọc từ biến môi trường, không bao giờ trả ra ngoài.
import { doiJwt, gioiHan, khachDichVu, loi, phucVu } from "../_shared/chung.ts";

const CAU_XAC_NHAN = "XOA";
const TOI_DA_GIAY = 300;

phucVu("xoa-gia-dinh", async (nc) => {
  let than: unknown;
  try { than = await nc.req.json(); } catch { throw loi("DU_LIEU_SAI"); }
  if (typeof than !== "object" || than === null || (than as { cauXacNhan?: unknown }).cauXacNhan !== CAU_XAC_NHAN) {
    throw loi("DU_LIEU_SAI", "Gõ đúng chữ XOA để xác nhận.", false);
  }

  await gioiHan(nc, "xoa");

  // Phiên phải vừa đăng nhập bằng mật khẩu
  let amr: unknown;
  try { amr = doiJwt(nc.token).amr; } catch { throw loi("HET_PHIEN"); }
  const bay_gio = Math.floor(Date.now() / 1000);
  const moi = Array.isArray(amr) && amr.some((m) => {
    const x = m as { method?: unknown; timestamp?: unknown };
    return x.method === "password" && typeof x.timestamp === "number" && x.timestamp <= bay_gio + 60 && bay_gio - x.timestamp <= TOI_DA_GIAY;
  });
  if (!moi) throw loi("HET_PHIEN", "Cần đăng nhập lại bằng mật khẩu trước khi xoá.", false);

  // Xoá người dùng Auth: khoá ngoại on delete cascade xoá gia_dinh, dong_y, be, luot_hoc, tra_loi, tien_do, tien_do_may, khu_vuon
  const { error } = await khachDichVu().auth.admin.deleteUser(nc.nguoiDung.id);
  if (error) throw loi("LOI_MAY_CHU");
  return { ok: true };
});
