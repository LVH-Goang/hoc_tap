// xuat-du-lieu: trả JSON toàn bộ dữ liệu của gia đình người gọi (kiểu DuLieuGiaDinh).
// Chạy bằng quyền người gọi nên RLS tự giới hạn ở nhà của họ. Không dùng khoá bí mật.
import { gioiHan, loi, phucVu, type NguCanh } from "../_shared/chung.ts";

const TRANG = 1000;

async function doc(nc: NguCanh, bang: string, loc: (q: any) => any): Promise<unknown[]> {
  const tat: unknown[] = [];
  for (let tu = 0; ; tu += TRANG) {
    const { data, error } = await loc(nc.khachNguoiDung.from(bang).select("*")).range(tu, tu + TRANG - 1);
    if (error) throw loi("LOI_MAY_CHU");
    tat.push(...(data ?? []));
    if (!data || data.length < TRANG) return tat;
  }
}

phucVu("xuat-du-lieu", async (nc) => {
  await gioiHan(nc, "xuat");
  const gia_dinh = (await doc(nc, "gia_dinh", (q) => q.order("tao_luc")))[0] ?? null;
  const be = await doc(nc, "be", (q) => q.order("tao_luc").order("id"));
  const dong_y = await doc(nc, "dong_y", (q) => q.order("id"));
  const luot_hoc: unknown[] = [], tra_loi: unknown[] = [], tien_do: unknown[] = [], khu_vuon: unknown[] = [];
  for (const b of be as { id: string }[]) {
    luot_hoc.push(...await doc(nc, "luot_hoc", (q) => q.eq("be_id", b.id).order("seq")));
    tra_loi.push(...await doc(nc, "tra_loi", (q) => q.eq("be_id", b.id).order("seq")));
    tien_do.push(...await doc(nc, "tien_do", (q) => q.eq("be_id", b.id).order("ma_bai")));
    khu_vuon.push(...await doc(nc, "khu_vuon", (q) => q.eq("be_id", b.id).order("luc").order("id")));
  }
  return { gia_dinh, be, luot_hoc, tra_loi, tien_do, dong_y, khu_vuon };
});
