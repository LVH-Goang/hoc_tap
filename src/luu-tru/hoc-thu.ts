import type { KhoDuLieu } from "./kho";
import type { Be } from "./kieu-luu";

/** Hỏi dịch vụ tài khoản bé nào đã có chủ. Luôn đọc lại từ kho ngay trước khi xoá, không tin danh sách lúc mở màn hình. */
interface HoiChu {
  beCuaTaiKhoanNay(kho: KhoDuLieu): Promise<Be[]>;
  beCuaTaiKhoanKhac(kho: KhoDuLieu): Promise<Be[]>;
}

/** Trong `ds`, chỉ các bé còn là học thử: chưa vào tài khoản nào (chuyển dở dang thì một phần đã vào) */
export async function locBeHocThu(dv: HoiChu, kho: KhoDuLieu, ds: Be[]): Promise<Be[]> {
  const coChu = [...(await dv.beCuaTaiKhoanNay(kho)), ...(await dv.beCuaTaiKhoanKhac(kho))];
  return ds.filter((b) => !coChu.some((x) => x.id === b.id));
}

/** Xoá tài khoản thì máy này chỉ bỏ bé của chính tài khoản đó: bé học thử và bé nhà khác ở lại */
export async function beGiuKhiXoaTaiKhoan(dv: HoiChu, kho: KhoDuLieu): Promise<string[]> {
  const nay = await dv.beCuaTaiKhoanNay(kho);
  return (await kho.dsBe()).filter((b) => !nay.some((x) => x.id === b.id)).map((b) => b.id);
}
