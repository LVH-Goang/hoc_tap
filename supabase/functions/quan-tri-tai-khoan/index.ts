// quan-tri-tai-khoan: quản trị cấp tài khoản cho phụ huynh (tên đăng nhập, không cần email), đặt lại mật khẩu của tài khoản đã cấp,
// khoá, mở khoá và xoá hẳn tài khoản. Không khoá hay xoá được người giữ vai trò quản trị, giáo viên, hay chính mình (hàm trong cơ sở dữ liệu kiểm).
// Điều kiện như quan-tri-cap-goi: phiên aal2 và vai trò quan-tri. Mật khẩu máy tạo, trả về đúng một lần, không ghi log, không lưu.
import { doiJwt, gioiHan, gopKetQuaRpc, khachDichVu, loi, phucVu } from "../_shared/chung.ts";
import { bamMa, DANG_TEN, emailCuaTen, taoMaKhoiPhuc, taoMatKhau } from "../_shared/tai-khoan-cap.ts";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

phucVu("quan-tri-tai-khoan", async (nc) => {
  let aal: unknown;
  try { aal = doiJwt(nc.token).aal; } catch { throw loi("HET_PHIEN"); }
  if (aal !== "aal2") throw loi("KHONG_CO_QUYEN", "Cần xác thực hai lớp để dùng trang quản trị.", false);
  const vt = await nc.khachNguoiDung.rpc("vai_tro_hien_tai");
  if (vt.error) throw loi("LOI_MAY_CHU");
  if (vt.data !== "quan-tri") throw loi("KHONG_CO_QUYEN");

  let than: unknown;
  try { than = await nc.req.json(); } catch { throw loi("DU_LIEU_SAI"); }
  const o = (typeof than === "object" && than !== null ? than : {}) as { viec?: unknown; ten?: unknown; ghiChu?: unknown; vip?: unknown; id?: unknown; lyDo?: unknown; tenXacNhan?: unknown };
  await gioiHan(nc, "quan_tri");
  const dv = khachDichVu();
  /** Mã khôi phục giao kèm mật khẩu, để lần sau phụ huynh tự làm. Không gắn được thì để trống, tài khoản vẫn dùng bình thường. */
  const ganMa = async (ten: string): Promise<string> => {
    const ma = taoMaKhoiPhuc(), r = await dv.rpc("dat_ma_khoi_phuc", { p_ten: ten, p_bam: await bamMa(ten, ma) });
    return r.error || r.data !== true ? "" : ma;
  };

  if (o.viec === "tao") {
    if (typeof o.ten !== "string" || !DANG_TEN.test(o.ten)) throw loi("DU_LIEU_SAI", "Tên đăng nhập gồm 3 đến 30 chữ thường không dấu hoặc số.", false);
    if (typeof o.ghiChu !== "string" || o.ghiChu.length > 120) throw loi("DU_LIEU_SAI", "Ghi chú dài tối đa 120 chữ.", false);
    const matKhau = taoMatKhau();
    const { data, error } = await dv.auth.admin.createUser({ email: emailCuaTen(o.ten), password: matKhau, email_confirm: true });
    if (error || !data.user) {
      if (error?.code === "email_exists" || error?.code === "user_already_exists") throw loi("DU_LIEU_SAI", "Tên này đã có người dùng. Chọn tên khác nhé.", false);
      throw loi("LOI_MAY_CHU");
    }
    const id = data.user.id;
    const ghi = await dv.rpc("quan_tri_ghi_tai_khoan", { p_nguoi: nc.nguoiDung.id, p_user: id, p_ten: o.ten, p_ghi_chu: o.ghiChu, p_vip: o.vip === true });
    if (ghi.error || (ghi.data as { ok?: boolean } | null)?.ok !== true) {
      // Không để lại tài khoản không có trong danh sách: chỉ xoá đúng tài khoản vừa tạo ở trên
      await dv.auth.admin.deleteUser(id);
      if (ghi.error) throw loi("LOI_MAY_CHU");
      gopKetQuaRpc(ghi.data);
    }
    return { id, ten: o.ten, matKhau, maKhoiPhuc: await ganMa(o.ten) };
  }

  if (o.viec === "dat-lai") {
    if (typeof o.id !== "string" || !UUID.test(o.id)) throw loi("DU_LIEU_SAI");
    // Kiểm tài khoản và ghi nhật ký trước: không phải tài khoản cấp sẵn thì không chạm tới mật khẩu
    const ghi = await dv.rpc("quan_tri_ghi_dat_lai", { p_nguoi: nc.nguoiDung.id, p_user: o.id });
    if (ghi.error) throw loi("LOI_MAY_CHU");
    const { ten } = gopKetQuaRpc<{ ok: true; ten: string }>(ghi.data);
    // Thay mã khôi phục trước: không thay được thì dừng, để không có lúc mật khẩu đã mới mà mã cũ vẫn mở được tài khoản
    const maKhoiPhuc = await ganMa(ten), matKhau = taoMatKhau();
    if (!maKhoiPhuc) throw loi("LOI_MAY_CHU");
    const { error } = await dv.auth.admin.updateUserById(o.id, { password: matKhau });
    if (error) throw loi("LOI_MAY_CHU");
    return { id: o.id, ten, matKhau, maKhoiPhuc };
  }

  if (o.viec === "khoa" || o.viec === "mo-khoa" || o.viec === "xoa") {
    if (typeof o.id !== "string" || !UUID.test(o.id) || (o.lyDo !== undefined && typeof o.lyDo !== "string")) throw loi("DU_LIEU_SAI");
    const lyDo = (o.lyDo ?? "").trim(), dai = [...lyDo].length;
    if (dai > 500 || (o.viec !== "mo-khoa" && dai < 5)) throw loi("DU_LIEU_SAI", "Cần ghi lý do (5 đến 500 ký tự).", false);

    if (o.viec === "xoa") {
      if (typeof o.tenXacNhan !== "string") throw loi("DU_LIEU_SAI");
      // So tên và ghi nhật ký trước: đơn hàng mất theo tài khoản nên số tiền phải được ghi lại từ lúc này
      const ghi = await dv.rpc("quan_tri_ghi_xoa", { p_nguoi: nc.nguoiDung.id, p_user: o.id, p_ten: o.tenXacNhan, p_ly_do: lyDo });
      if (ghi.error) throw loi("LOI_MAY_CHU");
      gopKetQuaRpc(ghi.data);
      const { error } = await dv.auth.admin.deleteUser(o.id);
      if (error) throw loi("LOI_MAY_CHU", "Chưa xoá được tài khoản, thử lại sau.");
      return { ok: true };
    }

    const xet = await dv.rpc("quan_tri_xet_tai_khoan", { p_nguoi: nc.nguoiDung.id, p_user: o.id });
    if (xet.error) throw loi("LOI_MAY_CHU");
    gopKetQuaRpc(xet.data);
    // Khoá ở Auth trước rồi mới xoá phiên, để không ai kịp đăng nhập lại ở giữa. Khoảng 100 năm: tới khi quản trị mở.
    const { error } = await dv.auth.admin.updateUserById(o.id, { ban_duration: o.viec === "khoa" ? "876000h" : "none" });
    if (error) throw loi("LOI_MAY_CHU");
    const ghi = await dv.rpc("quan_tri_ghi_khoa", { p_nguoi: nc.nguoiDung.id, p_user: o.id, p_khoa: o.viec === "khoa", p_ly_do: lyDo });
    if (ghi.error) throw loi("LOI_MAY_CHU");
    gopKetQuaRpc(ghi.data);
    return { ok: true };
  }
  throw loi("DU_LIEU_SAI");
});
