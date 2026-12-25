// dang-ky: phụ huynh tự tạo tài khoản bằng tên đăng nhập và mật khẩu. Không cần email, không gửi mã.
// Ai cũng gọi được (chưa có phiên) nên: chỉ nhận từ tên miền của web, thân tối đa 1 KB, giới hạn lượt theo nơi gọi và cả web.
// Không ghi tên, mật khẩu, số liên hệ hay địa chỉ mạng vào log.
import { khachDichVu, loi, phucVuKhach } from "../_shared/chung.ts";
import { bamMa, bamNoi, DANG_TEN, emailCuaTen, matKhauDuoc, taoMaKhoiPhuc } from "../_shared/tai-khoan-cap.ts";

phucVuKhach("dang-ky", 1024, async (than, req) => {
  const o = (typeof than === "object" && than !== null ? than : {}) as { ten?: unknown; matKhau?: unknown; lienHe?: unknown };
  if (typeof o.ten !== "string" || !DANG_TEN.test(o.ten)) throw loi("DU_LIEU_SAI", "Tên đăng nhập gồm 3 đến 30 chữ thường không dấu hoặc số.", false);
  if (typeof o.matKhau !== "string" || !matKhauDuoc(o.matKhau, o.ten)) throw loi("DU_LIEU_SAI", "MAT_KHAU_YEU", false);
  if (typeof o.lienHe !== "string" || o.lienHe.length > 60) throw loi("DU_LIEU_SAI");
  const dv = khachDichVu();
  const xin = await dv.rpc("xin_dang_ky", { p_noi: await bamNoi(req), p_viec: "dang-ky" });
  if (xin.error) throw loi("LOI_MAY_CHU");
  if (xin.data !== true) throw loi("QUA_NHIEU");

  const { data, error } = await dv.auth.admin.createUser({ email: emailCuaTen(o.ten), password: o.matKhau, email_confirm: true });
  if (error || !data.user) {
    if (error?.code === "email_exists" || error?.code === "user_already_exists") throw loi("DU_LIEU_SAI", "TEN_DA_CO", false);
    if (error?.code === "weak_password") throw loi("DU_LIEU_SAI", "MAT_KHAU_YEU", false);
    throw loi("LOI_MAY_CHU");
  }
  const maKhoiPhuc = taoMaKhoiPhuc();
  const ghi = await dv.rpc("ghi_dang_ky", { p_user: data.user.id, p_ten: o.ten, p_lien_he: o.lienHe });
  const datMa = ghi.error ? ghi : await dv.rpc("dat_ma_khoi_phuc", { p_ten: o.ten, p_bam: await bamMa(o.ten, maKhoiPhuc) });
  if (ghi.error || datMa.error) {
    await dv.auth.admin.deleteUser(data.user.id); // chỉ tài khoản vừa tạo: không để tài khoản mà quản trị không thấy
    throw loi("LOI_MAY_CHU");
  }
  return { maKhoiPhuc };
});
