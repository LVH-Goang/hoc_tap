import { describe, expect, it } from "vitest";
import { tienDoMoi, type TienDo } from "../src/luu-tru/kieu-luu";
import { baiCuaGiay, dsGiay, giayVuaDat, ngayDatGiay, xetGiay } from "../src/luyen-tap/giay-khen";

const xong = (ds: string[], soLuot = 1): TienDo => ({ ...tienDoMoi("be"), bai: Object.fromEntries(ds.map((ma) => [ma, { daHocGiang: true, soLuot, diemGanNhat: 3, ngayDat: [] }])) });

describe("giấy khen", () => {
  it("mọi lớp, mọi môn: đủ bài mới được, thiếu một bài hay mới xem bài giảng thì chưa", () => {
    for (const lop of [1, 2, 3, 4, 5] as const) for (const g of dsGiay(tienDoMoi("be"), lop)) {
      const ds = baiCuaGiay(lop, g.loai);
      expect(ds.length, `${lop} ${g.loai}`).toBeGreaterThan(0);
      expect(xetGiay(xong(ds), lop, g.loai).dat).toBe(true);
      expect(xetGiay(xong(ds.slice(1)), lop, g.loai).dat).toBe(false);
      expect(xetGiay(xong(ds, 0), lop, g.loai).dat).toBe(false);
    }
  });
  it("vừa xong bài cuối thì báo một lần; xong cả lớp thì báo giấy cả lớp", () => {
    const toan = baiCuaGiay(3, "toan"), ca = baiCuaGiay(3, "ca-lop");
    expect(giayVuaDat(xong(toan), 3, "toan", toan[0])?.loai).toBe("toan");
    expect(giayVuaDat(xong(toan, 2), 3, "toan", toan[0])).toBeNull();
    expect(giayVuaDat(xong(toan.slice(1)), 3, "toan", toan[1])).toBeNull();
    expect(giayVuaDat(xong(ca), 3, "toan", toan[0])?.loai).toBe("ca-lop");
  });
  it("lên lớp vẫn còn giấy của lớp cũ", () => {
    expect(dsGiay(xong(baiCuaGiay(2, "toan")), 3).filter((g) => g.dat).map((g) => [g.lop, g.loai])).toEqual([[2, "toan"]]);
  });
  it("ngày trên giấy là ngày xong bài cuối lần đầu; thiếu lịch sử thì lấy hôm nay", () => {
    const ds = baiCuaGiay(1, "toan"), luot = ds.map((maBai, i) => ({ maBai, ketThuc: new Date(2026, 10, 1 + i, 9).toISOString() })), nay = new Date(2026, 11, 24, 9);
    expect(ngayDatGiay([...luot, { maBai: ds[0], ketThuc: new Date(2026, 11, 20, 9).toISOString() }], ds, nay)).toBe(`2026-11-${String(ds.length).padStart(2, "0")}`);
    expect(ngayDatGiay(luot.slice(1), ds, nay)).toBe("2026-12-24");
  });
});
