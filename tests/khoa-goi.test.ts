import { describe, expect, it } from "vitest";
import type { Lop } from "../src/kieu";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { lapKeHoach, baiGoiY } from "../src/luyen-tap/ke-hoach";
import { canGoi, SO_BAI_MIEN_PHI } from "../src/luyen-tap/khoa-goi";
import { BAI, baiCuaLop, monCuaLop } from "../src/noi-dung";

/** Khoá bài theo gói học: chỉ phần gợi ý và danh sách bài mở. Màn khoá trên trình duyệt ở e2e-1b/mua-goi.spec.ts. */
const LOP: Lop[] = [1, 2, 3, 4, 5];
const vung = (ds: string[]) => { const td = tienDoMoi("be"); for (const m of ds) td.bai[m] = { ngayDat: ["2026-12-01", "2026-12-09"], soLuot: 2, daHocGiang: true } as never; return td; };

describe("bài miễn phí và bài cần gói", () => {
  it("mỗi môn của mỗi lớp mở đúng số bài đầu, các bài sau cần gói", () => {
    for (const lop of LOP) for (const mon of monCuaLop(lop))
      baiCuaLop(lop, mon).forEach((b, i) => expect(canGoi(b.ma), b.ma).toBe(i >= SO_BAI_MIEN_PHI));
  });
  it("không gợi ý bài đang khoá, kể cả khi đã xong hết bài miễn phí hoặc đầu vào thấy hổng ở bài khoá", () => {
    for (const lop of LOP) for (const mon of monCuaLop(lop)) {
      const ds = baiCuaLop(lop, mon).map((b) => b.ma);
      for (const td of [tienDoMoi("be"), vung(ds.slice(0, 1)), vung(ds.slice(0, SO_BAI_MIEN_PHI)), vung(ds)])
        for (const dv of [null, { ngay: "2026-12-24", lop, hong: { [mon]: ds.slice(-2) } } as never]) expect(canGoi(baiGoiY(lop, td, mon, dv, canGoi).ma), `${lop} ${mon}`).toBe(false);
    }
  });
  it("kế hoạch lập khi còn gói, hết gói thì đổi sang bài mở; bài đã làm xong hôm nay thì giữ", () => {
    const khoaBai = Object.keys(BAI).find((m) => m.startsWith("T3") && canGoi(m))!;
    const cu = { ngay: "2026-12-24", lop: 3 as Lop, xong: [] as ("on" | "bai" | "choi")[], maBai: khoaBai, tro: "a", soOn: 0 };
    expect(lapKeHoach(cu, "be", 3, tienDoMoi("be"), cu.ngay, ["a"], null)).toBe(cu);
    expect(canGoi(lapKeHoach(cu, "be", 3, tienDoMoi("be"), cu.ngay, ["a"], null, false, canGoi).maBai)).toBe(false);
    const xong = { ...cu, xong: ["bai" as const] };
    expect(lapKeHoach(xong, "be", 3, tienDoMoi("be"), cu.ngay, ["a"], null, false, canGoi)).toBe(xong);
  });
});
