import { describe, expect, it, vi } from "vitest";
import type { CauHoi, Lop, TraLoi } from "../src/kieu";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { baiCuaDe, cacCau, chamDe, congGioDe, docDeDo, dongTraLoi, ghiKetQuaDe, giayHoc, giuQuyenNop, loaiDeCuaMon, soCauDe, taoDe, MON_CO_DE, MON_DE_DAY_DU, type De, type LoaiDe } from "../src/luyen-tap/de-kiem-tra";
import { dauVet } from "../src/luyen-tap/luot";
import { NGUON } from "../src/luyen-tap/nguon";
import { chuDeCuaLop, monCuaLop } from "../src/noi-dung";

const LOP: Lop[] = [1, 2, 3, 4, 5];
/** Số câu khác nhau đang có của các bài soạn sẵn; Toán sinh đề nên không giới hạn */
const soCauCo = (bai: string[]) => (bai.every((ma) => NGUON[ma]!.hatCo) ? new Set(bai.flatMap((ma) => NGUON[ma]!.hatCo!().map((h) => dauVet(NGUON[ma]!.sinhDe(h, 1))))).size : Infinity);
/** Dòng phép tính mẫu viết trong lời giải thích ("Số cây: 12 + 5 = 17." cho "12 + 5 = 17") */
const dongMau = (c: CauHoi) => c.giaiThich.flatMap((x) => x.split(/(?<=\S):\s/)).flatMap((s) => [...s.matchAll(/[\d(][\d\s,+−×:()=]*=[\d\s,+−×:()=]*/g)].map((k) => k[0].replace(/[\s,:(]+$/, "").trim())).filter((d) => /\d$/.test(d));
const dung = (c: CauHoi): TraLoi => (c.dang === "dien-so" ? c.dapAn.replace(/[{}]/g, "") : c.dang === "giai-toan" ? [...dongMau(c), c.dapAn] : c.dang === "viet-cau" ? c.dapAn : c.dapAn);
const sai = (c: CauHoi): TraLoi => {
  switch (c.dang) {
    case "dien-tu": return "zzz";
    case "chon": return c.luaChon.find((x) => x !== c.dapAn)!;
    case "dung-sai": return !c.dapAn;
    case "dien-so": return c.kieuSo === "phan-so" ? "999/1000" : "987654321";
    case "noi": return [...c.dapAn.slice(1), c.dapAn[0]];
    case "sap-xep": return [...c.dapAn].reverse();
    case "dong-ho": return { gio: (c.dapAn.gio % 12) + 1, phut: c.dapAn.phut };
    case "giai-toan": return [...dongMau(c), `${c.dapAn.replace(/[^\d]/g, "") || "0"}1`]; // đáp số sai
    case "viet-cau": return "a";
  }
};
const tra = (d: De, f: (c: CauHoi, i: number) => TraLoi | null): De => ({ ...d, traLoi: cacCau(d).map(f), giay: d.cau.map(() => 5) });
const luc = new Date(2026, 11, 18, 10);

describe.each(LOP)("đề kiểm tra lớp %i", (lop) => {
  // Đề giữa kì, cuối kì, theo chủ đề: chỉ ba môn đủ bài (xem MON_DE_DAY_DU). Đề nhanh và đề theo bài của cả 6 môn nằm ở khối bên dưới.
  // Từ 26/12/2026 MON_DE_DAY_DU gồm cả sáu môn, nhưng không phải lớp nào cũng học đủ sáu (B3): chỉ xét môn lớp đó có
  for (const mon of MON_CO_DE.filter((m) => MON_DE_DAY_DU.includes(m) && monCuaLop(lop).includes(m))) {
    const ds: [LoaiDe, string?][] = [["giua-ki"], ["cuoi-ki"], ...chuDeCuaLop(lop, mon).map((c): [LoaiDe, string] => ["chu-de", c.ten])];
    it(`${mon}: mọi loại đề tạo đủ câu, đúng bài, không trùng, chấm đúng`, () => {
      expect(ds.length).toBeGreaterThan(2);
      for (const [loai, chuDe] of ds) for (const hat of [1, 12345, 999_999_000]) {
        const d = taoDe(lop, mon, loai, hat, true, chuDe), cau = cacCau(d), bai = baiCuaDe(lop, mon, loai, chuDe);
        // 26/12/2026: chủ đề soạn sẵn còn ít câu thì đề ngắn lại đúng bằng số câu có, không lặp; không ngắn hơn đề nhanh
        expect(cau, `${loai} ${chuDe}`).toHaveLength(Math.min(soCauDe(lop, loai), soCauCo(bai)));
        expect(cau.length).toBeGreaterThanOrEqual(10);
        if (mon === "toan") expect(cau).toHaveLength(soCauDe(lop, loai));
        expect(d.cau.every((c) => bai.includes(c.maBai) && Number(c.maBai[1]) === lop)).toBe(true);
        expect(new Set(cau.map(dauVet)).size, `${loai} ${chuDe} ${hat}`).toBe(cau.length);
        expect(chamDe(tra(d, dung)).every((k) => k.dung)).toBe(true);
        expect(chamDe(tra(d, sai)).some((k) => k.dung)).toBe(false);
        expect(chamDe(tra(d, () => null)).some((k) => k.co)).toBe(false);
        expect(docDeDo(JSON.stringify(tra(d, dung)), lop)).not.toBeNull();
      }
    });
  }
});

describe.each(LOP)("đề nhanh và đề theo bài, lớp %i", (lop) => {
  for (const mon of MON_CO_DE) {
    it(`${mon}: đề nhanh và mỗi bài đều có đề 10 câu đúng bài, không trùng, chấm đúng`, () => {
      const bai = baiCuaDe(lop, mon, "nhanh");
      if (!bai.length) return; // lớp này chưa có bài của môn này
      expect(loaiDeCuaMon(mon)).toContain("nhanh");
      const ds: [LoaiDe, string?][] = [["nhanh"], ...bai.map((b): [LoaiDe, string] => ["bai", b])];
      for (const [loai, chuDe] of ds) for (const hat of [1, 777, 999_999_000]) {
        const d = taoDe(lop, mon, loai, hat, false, chuDe), cau = cacCau(d);
        expect(cau, `${loai} ${chuDe}`).toHaveLength(10);
        expect(d.cau.every((c) => baiCuaDe(lop, mon, loai, chuDe).includes(c.maBai))).toBe(true);
        expect(new Set(cau.map(dauVet)).size, `${loai} ${chuDe} ${hat}`).toBe(10);
        expect(chamDe(tra(d, dung)).every((k) => k.dung)).toBe(true);
        expect(chamDe(tra(d, sai)).some((k) => k.dung)).toBe(false);
      }
    });
  }
  it("mã bài của lớp khác hoặc môn khác không ra đề", () => { expect(baiCuaDe(lop, "toan", "bai", "A1-01")).toEqual([]); });
});

describe("thứ tự câu trong đề", () => {
  const khongTangDan = (d: De) => d.cau.some((c, i) => i > 0 && c.mucDo < d.cau[i - 1].mucDo);
  it("đề giữa kì và cuối kì trộn lẫn mức độ và bài như đề thật, vẫn đủ 40% dễ, 40% vừa, 20% khó", () => {
    for (const loai of ["giua-ki", "cuoi-ki"] as const) {
      const ds = [1, 2, 3, 4, 5].map((h) => taoDe(4, "toan", loai, h * 1111, false));
      expect(ds.some(khongTangDan), loai).toBe(true);
      for (const d of ds) {
        const n = d.cau.length;
        expect(d.cau.filter((c) => c.mucDo === 1)).toHaveLength(Math.round(n * 0.4));
        expect(d.cau.filter((c) => c.mucDo === 3)).toHaveLength(Math.round(n * 0.2));
        expect(new Set(d.cau.map((c) => c.maBai)).size).toBeGreaterThan(3);
      }
    }
  });
  it("đề nhanh, theo bài, chủ đề vẫn xếp từ dễ đến khó", () => {
    for (const [loai, cd] of [["nhanh", undefined], ["bai", "T4-03"]] as const) expect(khongTangDan(taoDe(4, "toan", loai, 99, false, cd)), loai).toBe(false);
  });
});

describe("tính vào ôn tập", () => {
  const d = tra(taoDe(3, "toan", "cuoi-ki", 7, false), (c, i) => (i === 0 ? null : i < 5 ? sai(c) : dung(c)));
  it("câu sai vào lịch ôn ngày mai, câu đúng được sao, câu bỏ trống không ghi, lượt đang dở giữ nguyên", () => {
    const truoc = tienDoMoi("be"), sau = ghiKetQuaDe(truoc, d, luc);
    expect(sau.luot).toBeNull();
    expect(sau.bai).toEqual({});
    expect(sau.sao).toBe(d.cau.length - 5);
    expect(sau.ngay["2026-12-18"]).toEqual({ soCau: d.cau.length - 1, giay: 5 * d.cau.length }); // giờ tính cả câu nhìn mà bỏ trống
    const on = Object.values(sau.on);
    expect(on.length).toBeGreaterThan(0);
    expect(on.every((m) => m.ngayOn === "2026-12-19" && m.bac === 0)).toBe(true);
    expect(d.cau.slice(1, 5).every((c) => sau.on[`${c.maBai}|${c.mucDo}|${c.mau}`])).toBe(true);
  });
  it("giờ đã cộng lúc đang làm thì nộp không cộng lại; chưa trả lời câu nào vẫn tính giờ", () => {
    const giua = congGioDe(tienDoMoi("be"), d, luc), da = { ...d, daCong: giayHoc(d) };
    expect(giua.ngay["2026-12-18"]).toEqual({ soCau: 0, giay: 5 * d.cau.length });
    expect(congGioDe(giua, da, luc)).toBe(giua);
    expect(ghiKetQuaDe(giua, da, luc).ngay["2026-12-18"].giay).toBe(5 * d.cau.length);
    const trong = { ...d, traLoi: d.cau.map(() => null), giay: d.cau.map(() => 500) };
    expect(ghiKetQuaDe(tienDoMoi("be"), trong, luc).ngay["2026-12-18"].giay).toBe(120 * d.cau.length);
    expect(docDeDo(JSON.stringify(da), 3)?.daCong).toBe(da.daCong);
  });
  it("một đề chỉ được nộp tính điểm một lần", () => {
    const kho = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => kho.get(k) ?? null, setItem: (k: string, v: string) => void kho.set(k, v) });
    expect([giuQuyenNop("a"), giuQuyenNop("a"), giuQuyenNop("b")]).toEqual([true, false, true]);
    vi.unstubAllGlobals();
  });
  it("mỗi câu đã làm là một dòng trả lời", () => expect(dongTraLoi(d, luc)).toHaveLength(d.cau.length - 1));
  it("bản nháp hỏng hoặc của lớp khác thì bỏ", () => {
    expect(docDeDo(null, 3)).toBeNull();
    expect(docDeDo("{", 3)).toBeNull();
    expect(docDeDo(JSON.stringify(d), 4)).toBeNull();
    expect(docDeDo(JSON.stringify({ ...d, cau: [{ ...d.cau[0], maBai: "constructor" }], traLoi: [null], giay: [0] }), 3)).toBeNull();
  });
});
