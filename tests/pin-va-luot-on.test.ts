import { describe, expect, it } from "vitest";
import type { KhoDuLieu } from "../src/luu-tru/kho";
import { datLaiPinBangMa, datPin, daDatPin, kiemTraPin, laPinHopLe, SO_LAN_SAI_TOI_DA, THOI_GIAN_KHOA } from "../src/luu-tru/pin";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { demOnTheoMon, moLuotOn, mucOnDenHan, sangCau, taoLuotOn } from "../src/luyen-tap/luot";
import { BO_SINH } from "../src/toan";
import { khoaOn } from "../src/luyen-tap/lich-on";

const khoGia = (): KhoDuLieu => { const m = new Map<string, string>(); return { docCaiDat: async (k: string) => m.get(k), luuCaiDat: async (k: string, v: string) => { m.set(k, v); } } as unknown as KhoDuLieu; };

describe("mã PIN phụ huynh", () => {
  it("chỉ nhận đúng 4 chữ số", () => { expect(laPinHopLe("1234")).toBe(true); for (const x of ["123", "12345", "12a4", "", " 123"]) expect(laPinHopLe(x)).toBe(false); });
  it("đặt rồi kiểm tra đúng/sai; không lưu PIN dạng chữ", async () => {
    const k = khoGia();
    expect(await daDatPin(k)).toBe(false);
    const r = await datPin(k, "2468"); expect(r.ok).toBe(true);
    expect(await daDatPin(k)).toBe(true);
    expect((await kiemTraPin(k, "2468")).trangThai).toBe("dung");
    expect(await kiemTraPin(k, "1111")).toEqual({ trangThai: "sai", conLai: SO_LAN_SAI_TOI_DA - 1 });
    expect(JSON.stringify(await k.docCaiDat("pinPhuHuynh"))).not.toContain("2468");
  });
  it("sai đủ lần thì bị khoá, hết hạn thì thử lại được", async () => {
    const k = khoGia(); await datPin(k, "2468"); const t0 = 1_000_000;
    for (let i = 0; i < SO_LAN_SAI_TOI_DA - 1; i++) await kiemTraPin(k, "0000", t0);
    expect((await kiemTraPin(k, "0000", t0)).trangThai).toBe("bi-khoa");
    expect((await kiemTraPin(k, "2468", t0 + 1000)).trangThai).toBe("bi-khoa"); // đúng PIN cũng không vào khi đang khoá
    expect((await kiemTraPin(k, "2468", t0 + THOI_GIAN_KHOA + 1)).trangThai).toBe("dung");
  });
  it("đổi PIN phải đúng PIN cũ", async () => {
    const k = khoGia(); await datPin(k, "2468");
    expect(await datPin(k, "1357", "0000")).toEqual({ ok: false, loi: "sai-pin-cu" });
    expect((await datPin(k, "1357", "2468")).ok).toBe(true);
    expect((await kiemTraPin(k, "1357")).trangThai).toBe("dung");
  });
  it("quên PIN: mã khôi phục dùng một lần", async () => {
    const k = khoGia(); const r = await datPin(k, "2468"); if (!r.ok) throw 0;
    expect(await datLaiPinBangMa(k, "SAISAIS2", "1111")).toEqual({ ok: false, loi: "sai-ma" });
    const d = await datLaiPinBangMa(k, r.maKhoiPhuc.toLowerCase(), "1111"); expect(d.ok).toBe(true);
    expect((await kiemTraPin(k, "1111")).trangThai).toBe("dung");
    expect((await datLaiPinBangMa(k, r.maKhoiPhuc, "2222")).ok).toBe(false); // mã cũ đã bị thay
  });
});

describe("lượt ôn", () => {
  const mucOn = (maBai: string, ngayOn: string, k = 0) => ({ maBai, mucDo: 1 as const, mau: Object.keys(BO_SINH[maBai].mau[1])[k], bac: 0, ngayOn });
  it("không có gì đến hạn thì không mở lượt", () => {
    const td = tienDoMoi("u");
    expect(taoLuotOn(td, 3, 1, "2026-12-20")).toBeNull();
    expect(moLuotOn(td, 3, 1)).toBe(td);
    expect(demOnTheoMon(td, 3, "2026-12-20").tong).toBe(0);
  });
  it("chưa đến hạn thì không tính; lớp cao hơn bé thì bỏ", () => {
    const a = mucOn("T2-05", "2026-12-25"), b = mucOn("T5-01", "2026-12-01");
    const td = { ...tienDoMoi("u"), on: { [khoaOn(a)]: a, [khoaOn(b)]: b } };
    expect(mucOnDenHan(td, 3, "2026-12-20")).toEqual([]);
    expect(mucOnDenHan(td, 3, "2026-12-26").map((m) => m.maBai)).toEqual(["T2-05"]);
  });
  it("lượt ôn có tối đa 10 câu, đếm theo môn, và không tính vào độ vững của bài", () => {
    const on: Record<string, ReturnType<typeof mucOn>> = {};
    for (let i = 1; i <= 9; i++) { const m = mucOn(`T3-0${i}`, "2026-12-01"); on[khoaOn(m)] = m; }
    const td = { ...tienDoMoi("u"), on };
    expect(demOnTheoMon(td, 3, "2026-12-20")).toMatchObject({ tong: 9, theoMon: { T: 9 } });
    const l = taoLuotOn(td, 3, 1, "2026-12-20");
    if (!l) throw new Error("phải có lượt");
    expect(l.loai).toBe("on"); expect(l.cau.length).toBeLessThanOrEqual(10);
    const td2 = sangCau({ ...td, luot: { ...l, ketQua: l.cau.map(() => ({ dung: true, giay: 5, lanSai: 0 })) as never, viTri: l.cau.length - 1 } }, new Date(2026, 11, 20));
    expect(Object.keys(td2.bai)).toEqual([]);
  });
});
