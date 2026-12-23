import { describe, expect, it } from "vitest";
import { tienDoMoi, maMoi } from "../src/luu-tru/kieu-luu";
import { dungCau } from "../src/luyen-tap/luot";
import { May } from "../src/toan/cong-cu";
import { maVanDua, SO_CAU_DUA, taoVanDua, thanhTichCu, TIEN_TO_DUA } from "../src/tro-choi/dua-logic";
import { congGioTroChoi, ghiTroChoi } from "../src/tro-choi/ghi-on-logic";
import { CAP, SO_DON, taoDon, taoGia, type LopSieuThi } from "../src/tro-choi/sieu-thi-logic";

describe("siêu thị mini", () => {
  const tran: Record<LopSieuThi, number> = { 1: 10, 2: 1000, 3: 100000 };
  it("tiền luôn đúng phạm vi lớp và ghép được bằng các tờ đang có", () => {
    for (const lop of [1, 2, 3] as const) for (let hat = 0; hat < 500; hat++) {
      const r = new May(`st-${hat}`, tran[lop]), gia = taoGia(lop, r);
      for (let i = 0; i < SO_DON; i++) {
        const d = taoDon(lop, gia, i, r);
        expect(d.tong).toBe(d.mon.reduce((a, m) => a + gia[m], 0));
        expect(new Set(d.mon).size).toBe(d.mon.length);
        expect(d.dua).toBeLessThanOrEqual(tran[lop]);
        expect(d.dapAn).toBeGreaterThan(0);
        expect(d.dapAn).toBe(d.kieu === "thoi" ? d.dua - d.tong : d.tong);
        expect(d.dapAn % Math.min(...CAP[lop].to)).toBe(0);
      }
    }
  });
  it("kiểu câu đưa vào ôn tập dựng lại được từ bộ Toán", () => {
    for (const lop of [1, 2, 3] as const) {
      const r = new May("on", tran[lop]), gia = taoGia(lop, r);
      for (let i = 0; i < SO_DON; i++) expect(dungCau(taoDon(lop, gia, i, r).on).maBai).toBe(`T${lop}-0${lop === 1 ? 4 : lop === 2 ? 4 : 3}`);
    }
  });
});

describe("đua bảng nhân", () => {
  it("đủ số câu, khác nhau, đáp án đúng; lớp 2 chỉ bảng 2 và 5", () => {
    for (const lop of [2, 3, 4, 5] as const) for (let hat = 1; hat < 100_000; hat += 997) {
      const ds = taoVanDua(lop, hat);
      expect(ds).toHaveLength(SO_CAU_DUA);
      expect(new Set(ds.map((c) => c.phep)).size).toBe(SO_CAU_DUA);
      for (const c of ds) {
        const [, a, b] = /^(\d+) × (\d+) = \?$/.exec(c.phep)!;
        expect(Number(c.dapAn)).toBe(Number(a) * Number(b));
        if (lop === 2) expect([2, 5]).toContain(Number(a));
      }
    }
  });
  const van = (id: string, soCau: number, soDung: number, moiCau: number) =>
    Array.from({ length: soCau }, (_, i) => ({ luotId: id, maBai: "T3-04", dung: i < soDung, giay: moiCau, luc: new Date(Date.UTC(2026, 0, 1, 0, 0, (i + 1) * moiCau)).toISOString() }));
  it("lấy ván đủ câu hay nhất, bỏ ván dở và câu làm bài thường", () => {
    const a = maVanDua(maMoi()), b = maVanDua(maMoi());
    expect(a.startsWith(TIEN_TO_DUA)).toBe(true);
    expect(a).toHaveLength(36);
    const tt = thanhTichCu([...van(a, 20, 18, 5), ...van(b, 20, 19, 8), ...van(maVanDua(maMoi()), 7, 7, 1), ...van(maMoi(), 20, 20, 1)], 4)!;
    expect(tt.dung).toBe(19);
    expect(tt.giay).toBe(160);
    expect(tt.moc[0]).toBe(8);
    expect(thanhTichCu(van(a, 20, 18, 5), 2)).toBeNull();
  });
});

describe("ghi vào ôn tập", () => {
  const c = { maBai: "T3-04", mucDo: 1 as const, mau: "nhan", hat: 5 };
  it("sai thì vào lịch ôn, đúng thì có sao, lượt đang dở giữ nguyên", () => {
    const td = tienDoMoi("be"), luc = new Date(2026, 0, 1, 10);
    const sai = ghiTroChoi(td, c, false, 4, luc);
    expect(sai.on["T3-04|1|nhan"]).toMatchObject({ ngayOn: "2026-01-02", bac: 0 });
    expect(sai.ngay["2026-01-01"]).toEqual({ soCau: 1, giay: 4 });
    expect(sai.luot).toBeNull();
    expect(sai.bai).toEqual({});
    expect(ghiTroChoi(td, c, true, 4, luc).sao).toBe(1);
  });
});

describe("giờ học trong trò chơi", () => {
  const luc = new Date(2026, 0, 1, 10);
  it("lần trả lời lại và lượt lật chỉ cộng giờ, không thêm câu, sao hay lịch ôn", () => {
    const td = tienDoMoi("be"), moi = congGioTroChoi(td, 7, luc);
    expect(moi.ngay["2026-01-01"]).toEqual({ soCau: 0, giay: 7 });
    expect(moi).toMatchObject({ sao: 0, on: {}, luot: null });
  });
  it("trò đã tự cộng giờ thì ghi ôn không cộng lần nữa", () => {
    const td = congGioTroChoi(tienDoMoi("be"), 9, luc);
    const moi = ghiTroChoi(td, { maBai: "T3-04", mucDo: 1, mau: "nhan", hat: 5 }, true, 4, luc, true);
    expect(moi.ngay["2026-01-01"]).toEqual({ soCau: 1, giay: 9 });
    expect(moi.sao).toBe(1);
  });
});
