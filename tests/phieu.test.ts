import { describe, expect, it } from "vitest";
import type { CauHoi } from "../src/kieu";
import { dauVet } from "../src/luyen-tap/luot";
import { CAU_KHAC } from "../src/noi-dung";
import { NGUON } from "../src/luyen-tap/nguon";
import { taoPhieu, type YeuCauPhieu } from "../src/luyen-tap/phieu";

const yc = (them: Partial<YeuCauPhieu> = {}): YeuCauPhieu => ({ lop: 3, maBai: ["T3-01", "T3-02", "T3-03"], soCau: 20, hat: 7, ...them });
const dem = (ds: (string | number)[]) => ds.reduce<Record<string, number>>((d, x) => ({ ...d, [x]: (d[x] ?? 0) + 1 }), {});
const khongTrung = (cau: ReturnType<typeof taoPhieu>["cau"]) => expect(new Set(cau.map(dauVet)).size).toBe(cau.length);

/** Bài tiếng Việt: kho câu có hạn */
const maSoanSan = Object.keys(NGUON).find((m) => NGUON[m].hatCo)!;
const lopSoanSan = Number(maSoanSan[1]) as YeuCauPhieu["lop"];
const khoSoanSan = new Set(NGUON[maSoanSan].hatCo!().map((h) => dauVet(NGUON[maSoanSan].sinhDe(h, 1)))).size;

describe("phiếu bài tập", () => {
  it("đủ số câu, không trùng, chia đều giữa các bài, trộn mức", () => {
    const p = taoPhieu(yc());
    expect(p.thieu).toBe(0);
    expect(p.cau).toHaveLength(20);
    khongTrung(p.cau);
    expect(Object.values(dem(p.cau.map((c) => c.maBai))).sort()).toEqual([6, 7, 7]);
    expect(Object.keys(dem(p.cau.map((c) => c.mucDo))).sort()).toEqual(["1", "2", "3"]);
  });
  it("mỗi bài chỉ một câu vẫn trộn mức", () => {
    expect(taoPhieu(yc({ soCau: 3 })).cau.map((c) => c.mucDo)).toEqual([1, 2, 3]);
  });
  it("cùng hạt ra cùng phiếu, khác hạt ra phiếu khác", () => {
    expect(taoPhieu(yc())).toEqual(taoPhieu(yc()));
    expect(taoPhieu(yc({ hat: 8 })).cau.map(dauVet)).not.toEqual(taoPhieu(yc()).cau.map(dauVet));
  });
  it("bài soạn sẵn không đủ câu thì lấy hết câu đang có và báo thiếu", () => {
    const p = taoPhieu({ lop: lopSoanSan, maBai: [maSoanSan], soCau: khoSoanSan + 5, hat: 1 });
    expect(p.cau).toHaveLength(khoSoanSan);
    expect(p.thieu).toBe(5);
    khongTrung(p.cau);
  });
  it("bỏ qua mã lạ, khác lớp, lặp lại", () => {
    const p = taoPhieu(yc({ maBai: ["T3-01", "T3-01", "T4-01", "T3-99", "toString"], soCau: 6 }));
    expect(p.thieu).toBe(0);
    expect(dem(p.cau.map((c) => c.maBai))).toEqual({ "T3-01": 6 });
  });
  it("không có bài hay số câu không hợp lệ", () => {
    expect(taoPhieu(yc({ maBai: [] }))).toEqual({ cau: [], thieu: 20 });
    expect(taoPhieu(yc({ soCau: -1 }))).toEqual({ cau: [], thieu: 0 });
  });
  it("bài hết câu thì bài còn câu làm thay, không báo thiếu", () => {
    const toan = `T${lopSoanSan}-01`;
    const soCau = 2 * khoSoanSan + 6;
    const p = taoPhieu({ lop: lopSoanSan, maBai: [maSoanSan, toan], soCau, hat: 3 });
    expect(p.thieu).toBe(0);
    expect(p.cau).toHaveLength(soCau);
    khongTrung(p.cau);
    expect(dem(p.cau.map((c) => c.maBai))).toEqual({ [maSoanSan]: khoSoanSan, [toan]: soCau - khoSoanSan });
  });
});

/** Lấy cạn mọi câu in được của các bài */
const vet = (lop: YeuCauPhieu["lop"], ...maBai: string[]) => taoPhieu({ lop, maBai, soCau: 120, hat: 5 }).cau;

describe("phiếu cho các môn và in trên giấy", () => {
  it.each(["A1-01", "A3-01", "X2-02", "K4-01", "C3-01"])("%s ra được phiếu", (ma) => {
    const p = taoPhieu({ lop: Number(ma[1]) as YeuCauPhieu["lop"], maBai: [ma], soCau: 8, hat: 2 });
    expect(p.thieu).toBe(0);
    expect(p.cau.every((c) => c.maBai === ma)).toBe(true);
    khongTrung(p.cau);
  });
  it("không có câu phải nhìn màu mới làm được", () => {
    for (const [lop, ma] of [[2, "T2-10"], [3, "T3-12"]] as const) {
      const cau = vet(lop, ma);
      expect(cau.length).toBeGreaterThan(0);
      expect(cau.filter((c) => c.hinh?.loai === "hop-bong" || c.hinh?.loai === "bieu-do-quat")).toEqual([]);
    }
    // Mọi mẫu của T5-13 đều dùng biểu đồ quạt, nên bài này không in được
    expect(taoPhieu({ lop: 5, maBai: ["T5-13"], soCau: 5, hat: 5 })).toEqual({ cau: [], thieu: 5 });
    expect(taoPhieu({ lop: 5, maBai: ["T5-13", "T5-01"], soCau: 6, hat: 5 }).thieu).toBe(0);
    // Bài màu sắc: không câu nhìn màu nào được lọt vào phiếu. Trước đây còn đòi có câu A1-02-09 (hỏi màu không cần hình);
    // nội dung lớp 1 viết lại đúng C9c (chỉ ba dạng dùng tranh) nên A1-02 toàn câu nhìn tranh màu, phiếu rỗng là đúng.
    const tranhMau = (c: CauHoi) => [c.hinh?.loai === "tranh" ? c.hinh.ma : "", ...Object.values(c.hinhLuaChon ?? {})]
      .some((x) => ["red", "blue", "green", "yellow", "black", "white"].includes(x));
    expect(CAU_KHAC.filter((c) => c.maBai === "A1-02" && !c.doc && tranhMau(c)).length).toBeGreaterThan(0); // bài có câu cần loại
    expect(vet(1, "A1-02").filter((c) => c.doc || tranhMau(c))).toEqual([]);
    expect(vet(3, "T3-09").filter((c) => /tô đỏ/.test(c.de + c.giaiThich.join()))).toEqual([]);
  });
  it("lệnh thao tác màn hình đổi thành lệnh trên giấy", () => {
    const cau = [...vet(1, "T1-01", "T1-03", "T1-07", "T1-08"), ...vet(2, "T2-09"), ...vet(3, "T3-11")];
    expect(cau.filter((c) => /chạm|chỉnh đồng hồ/i.test(c.de))).toEqual([]);
    expect(cau.some((c) => c.dang === "sap-xep" && c.de.startsWith("Viết "))).toBe(true);
    expect(cau.some((c) => c.dang === "dong-ho" && c.de.includes("Vẽ kim đồng hồ"))).toBe(true);
  });
});
