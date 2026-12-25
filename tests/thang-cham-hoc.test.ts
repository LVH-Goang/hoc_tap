import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { tienDoMoi, type TienDo } from "../src/luu-tru/kieu-luu";
import type { KetQuaApi } from "../src/luu-tru/tai-khoan";
import { moThanhToanGiaLap } from "../src/luu-tru/thanh-toan-gia-lap";
import { cachThang, LA_THANG, ngayGiayThang, soNgayHoc, tenThang, thangDaDat } from "../src/luyen-tap/thang-cham-hoc";

const hoc = (thang: string, soNgay: number, soCau = 10) => Object.fromEntries(Array.from({ length: soNgay }, (_, i) => [`${thang}-${String(i + 1).padStart(2, "0")}`, { soCau, giay: 60 }]));
const td = (ngay: TienDo["ngay"]): TienDo => ({ ...tienDoMoi("be"), ngay });

describe("tháng chăm học", () => {
  it("đủ 12 ngày, mỗi ngày từ 10 câu; ngày 9 câu không tính", () => {
    expect(thangDaDat(td(hoc("2026-11", 11)))).toEqual([]);
    expect(thangDaDat(td(hoc("2026-11", 30, 9)))).toEqual([]);
    expect(thangDaDat(td({ ...hoc("2026-11", 12), ...hoc("2026-12", 15), ...hoc("2026-10", 3) }))).toEqual([{ thang: "2026-12", soNgay: 15 }, { thang: "2026-11", soNgay: 12 }]);
    expect(soNgayHoc(td(hoc("2026-11", 12)), "2026-1")).toBe(0);
  });
  it("lùi tháng qua năm, kể cả từ ngày 31", () => {
    expect(cachThang(new Date(2026, 0, 31), 1)).toBe("2025-12");
    expect(cachThang(new Date(2026, 2, 31), 1)).toBe("2026-02");
    expect(tenThang("2026-02")).toBe("Tháng 2 năm 2026");
    expect([LA_THANG("2026-13"), LA_THANG("ca-lop"), LA_THANG("2026-12")]).toEqual([false, false, true]);
  });
  it("ngày trên giấy: tháng đã hết lấy ngày cuối tháng, tháng này lấy hôm nay", () => {
    expect(ngayGiayThang("2028-02", "2028-03-05")).toBe("2028-02-29");
    expect(ngayGiayThang("2026-12", "2026-12-24")).toBe("2026-12-24");
  });
});

const lay = <T,>(r: KetQuaApi<T>): T => { if (!r.ok) throw new Error(r.loi.thongBao); return r.gt; };
describe("thưởng tháng và báo cáo, bản giả lập", () => {
  beforeAll(() => { vi.useFakeTimers({ toFake: ["Date"] }); vi.setSystemTime(new Date(2026, 11, 24, 9)); });
  afterAll(() => { vi.useRealTimers(); });
  const mo = async (email = "quan-tri@mau.local") => { const g = moThanhToanGiaLap(); if (email) lay(await g.quanTri.dangNhap(email, "mat-khau-mau-123", "123456")); return g; };
  it("mỗi khối một bé, chỉ khi hết tháng; nhà được thưởng có thêm 30 ngày", async () => {
    const { quanTri, thanhToan } = await mo();
    expect(lay(await quanTri.dsThuong("2026-11")).ungVien.some((u) => u.beId === "be-mau-1")).toBe(false); // chưa đăng ký thì không có trong danh sách
    lay(await thanhToan.datThamGiaThuong("be-mau-1", true));
    expect((await quanTri.traoThuong("2026-12", "be-mau-1")).ok).toBe(false);
    lay(await quanTri.traoThuong("2026-11", "be-mau-1"));
    expect((await quanTri.traoThuong("2026-11", "be-la-1")).ok).toBe(false);
    expect(lay(await quanTri.traoThuong("2026-11", "be-la-3")).hetHanLuc).toBeTruthy();
    expect(lay(await thanhToan.quyenDung()).hetHanLuc).toBeTruthy();
    expect(lay(await thanhToan.thuongCuaToi()).daTrao.filter((x) => x.cuaToi)).toMatchObject([{ thang: "2026-11", lop: 3 }]);
  });
  it("giáo viên và người chưa đăng nhập không xem được báo cáo hay danh sách thưởng", async () => {
    for (const g of [await mo("giao-vien@mau.local"), await mo("")]) {
      expect((await g.quanTri.baoCao()).ok).toBe(false);
      expect((await g.quanTri.dsThuong("2026-11")).ok).toBe(false);
      expect((await g.quanTri.traoThuong("2026-11", "be-la-1")).ok).toBe(false);
    }
    const bc = lay(await (await mo()).quanTri.baoCao());
    expect([bc.theoNgay.length, bc.theoNgay.at(-1)!.ngay, bc.thu.at(-1)!.thang]).toEqual([30, "2026-12-24", "2026-12"]);
  });
});
