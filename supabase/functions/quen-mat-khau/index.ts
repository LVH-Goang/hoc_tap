// quen-mat-khau: phụ huynh tự đặt mật khẩu mới bằng mã khôi phục ("dat-lai"), hoặc gõ mật khẩu đang dùng để lấy mã khôi phục mới ("ma-moi").
// Chưa có phiên nên giới hạn lượt theo nơi gọi. Sai tên hay sai mã đều trả cùng một lỗi. Không ghi tên, mật khẩu, mã vào log.
import { createClient } from "npm:@supabase/supabase-js@2";
import { khachDichVu, loi, phucVuKhach } from "../_shared/chung.ts";
import { bamMa, bamNoi, DANG_TEN, emailCuaTen, matKhauDuoc, taoMaKhoiPhuc } from "../_shared/tai-khoan-cap.ts";

phucVuKhach("quen-mat-khau", 1024, async (than, req) => {
  const o = (typeof than === "object" && than !== null ? than : {}) as { viec?: unknown; ten?: unknown; ma?: unknown; matKhau?: unknown };
  if (typeof o.ten !== "string" || !DANG_TEN.test(o.ten) || typeof o.matKhau !== "string" || o.matKhau.length > 200) throw loi("DU_LIEU_SAI", "SAI_THONG_TIN", false);
  const dv = khachDichVu();
  const xin = async () => {
    const r = await dv.rpc("xin_dang_ky", { p_noi: await bamNoi(req, "quen:"), p_viec: "quen" });
    if (r.error) throw loi("LOI_MAY_CHU");
    if (r.data !== true) throw loi("QUA_NHIEU");
  };
  const maKhoiPhuc = taoMaKhoiPhuc(), bamMoi = await bamMa(o.ten, maKhoiPhuc);

  if (o.viec === "ma-moi") {
    await xin();
    const khach = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_ANON_KEY") ?? "", { auth: { persistSession: false, autoRefreshToken: false } });
    const vao = await khach.auth.signInWithPassword({ email: emailCuaTen(o.ten), password: o.matKhau });
    if (vao.error) throw loi(vao.error.status === 429 ? "QUA_NHIEU" : "DU_LIEU_SAI", vao.error.status === 429 ? undefined : "SAI_THONG_TIN");
    await khach.auth.signOut({ scope: "local" }); // chỉ bỏ phiên vừa mở để kiểm mật khẩu
    const r = await dv.rpc("dat_ma_khoi_phuc", { p_ten: o.ten, p_bam: bamMoi });
    if (r.error || r.data !== true) throw loi("LOI_MAY_CHU");
    return { maKhoiPhuc };
  }

  if (o.viec !== "dat-lai" || typeof o.ma !== "string" || o.ma.length > 40) throw loi("DU_LIEU_SAI", "SAI_THONG_TIN", false);
  // Kiểm mật khẩu mới trước, để mật khẩu yếu không làm mất mã
  if (!matKhauDuoc(o.matKhau, o.ten)) throw loi("DU_LIEU_SAI", "MAT_KHAU_YEU", false);
  await xin();
  const bamCu = await bamMa(o.ten, o.ma);
  const r = await dv.rpc("dung_ma_khoi_phuc", { p_ten: o.ten, p_bam_cu: bamCu, p_bam_moi: bamMoi });
  if (r.error) throw loi("LOI_MAY_CHU");
  if (typeof r.data !== "string") throw loi("DU_LIEU_SAI", "SAI_THONG_TIN", false);
  const doi = await dv.auth.admin.updateUserById(r.data, { password: o.matKhau });
  if (doi.error) {
    await dv.rpc("dat_ma_khoi_phuc", { p_ten: o.ten, p_bam: bamCu }); // chưa đổi được mật khẩu: trả lại mã cũ để thử tiếp
    throw doi.error.code === "weak_password" || doi.error.code === "same_password" ? loi("DU_LIEU_SAI", "MAT_KHAU_YEU", false) : loi("LOI_MAY_CHU");
  }
  return { maKhoiPhuc };
});
