// quan-tri-cap-goi: quản trị cấp hoặc gia hạn gói cho một gia đình, bắt buộc có lý do và ghi nhật ký.
// Điều kiện: phiên đã qua lớp xác thực thứ hai (claim aal = aal2 trong JWT, đã được getUser xác nhận)
// và người gọi có vai trò quan-tri trong bảng vai_tro_quan_tri (hàm quan_tri_cap_goi kiểm tra lại). Giáo viên bị từ chối.
import { doiJwt, gioiHan, gopKetQuaRpc, khachDichVu, loi, phucVu } from "../_shared/chung.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

phucVu("quan-tri-cap-goi", async (nc) => {
  let aal: unknown;
  try { aal = doiJwt(nc.token).aal; } catch { throw loi("HET_PHIEN"); }
  if (aal !== "aal2") throw loi("KHONG_CO_QUYEN", "Cần xác thực hai lớp để dùng trang quản trị.", false);

  let than: unknown;
  try { than = await nc.req.json(); } catch { throw loi("DU_LIEU_SAI"); }
  const o = (typeof than === "object" && than !== null ? than : {}) as { giaDinhId?: unknown; goiId?: unknown; lyDo?: unknown };
  if (typeof o.giaDinhId !== "string" || !UUID.test(o.giaDinhId) || typeof o.goiId !== "string" || !UUID.test(o.goiId)
      || typeof o.lyDo !== "string" || o.lyDo.trim().length < 5 || o.lyDo.length > 500) {
    throw loi("DU_LIEU_SAI", "Cần chọn gia đình, gói và ghi lý do (5 đến 500 ký tự).", false);
  }

  await gioiHan(nc, "quan_tri");

  const { data, error } = await khachDichVu().rpc("quan_tri_cap_goi", {
    p_nguoi: nc.nguoiDung.id, p_gia_dinh: o.giaDinhId, p_goi: o.goiId, p_ly_do: o.lyDo,
  });
  if (error) throw loi("LOI_MAY_CHU");
  const kq = gopKetQuaRpc<{ ok: true; hetHanLuc: string }>(data);
  return { hetHanLuc: kq.hetHanLuc };
});
