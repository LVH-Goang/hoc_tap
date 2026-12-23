import { describe, expect, it } from "vitest";
import type { Lop } from "../src/kieu";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { NGUON } from "../src/luyen-tap/nguon";
import { SO_CAU_SAN, taoVanSan, TU_CHINH_TA } from "../src/tro-choi/chinh-ta-logic";
import { SO_CAP, SO_VONG, taoVan } from "../src/tro-choi/ghep-phan-so-logic";
import { ghiTroChoi } from "../src/tro-choi/ghi-on-logic";

const coMau = (n: { maBai: string; mucDo: 1 | 2 | 3; mau: string }) => !!NGUON[n.maBai]?.mau[n.mucDo][n.mau];

describe("Ghép phân số", () => {
  it("đủ cặp, thẻ đúng bằng hình, không trùng giá trị, đúng khối lớp", () => {
    for (const lop of [3, 4, 5] as Lop[]) for (let hat = 1; hat < 3000; hat += 97) {
      const van = taoVan(lop, hat);
      expect(van).toHaveLength(SO_VONG);
      for (const v of van) {
        expect(v.cap).toHaveLength(SO_CAP);
        expect(new Set(v.cap.map((c) => c.giaTri.toFixed(9))).size).toBe(SO_CAP);
        for (const c of v.cap) {
          const k = /^(\d*)\{(\d+)\/(\d+)\}$/.exec(c.the)!;
          expect(Number(k[1] || 0) + Number(k[2]) / Number(k[3])).toBeCloseTo(c.nguyen + c.tu / c.mau, 9);
          expect(coMau(c.nguon)).toBe(true);
          expect(Number(c.nguon.maBai[1])).toBeLessThanOrEqual(lop);
          if (lop === 3) expect(c.tu).toBe(1);
        }
      }
    }
  });
});

describe("Săn chính tả", () => {
  it("từ tự viết: chờ duyệt, không trùng, cách viết sai khác cách đúng", () => {
    expect(new Set(TU_CHINH_TA.map((t) => t.dung)).size).toBe(TU_CHINH_TA.length);
    for (const t of TU_CHINH_TA) {
      expect(t.trangThai).toBe("cho-duyet");
      expect(t.sai).not.toContain(t.dung);
      expect(t.dung).toBe(t.dung.normalize("NFC"));
      // Gợi ý nghĩa không được để lộ đáp án
      expect(t.nghia.toLowerCase()).not.toContain(t.dung);
    }
  });
  it("mỗi lớp đủ 10 câu, đáp án nằm trong lựa chọn, ôn được", () => {
    for (const lop of [1, 2, 3, 4, 5] as Lop[]) for (let hat = 1; hat < 500; hat += 37) {
      const van = taoVanSan(lop, hat);
      expect(van).toHaveLength(SO_CAU_SAN);
      expect(new Set(van.map((c) => c.de + c.dapAn)).size).toBe(SO_CAU_SAN);
      for (const c of van) {
        expect(c.luaChon).toContain(c.dapAn);
        expect(coMau(c.nguon)).toBe(true);
      }
    }
  });
});

describe("ghi vào ôn tập", () => {
  const nguon = { maBai: "T3-08", mucDo: 1 as const, mau: "to", hat: 5 };
  it("sai thì hẹn ôn mai, đúng thì được sao, lượt đang làm dở giữ nguyên", () => {
    const luc = new Date(2026, 11, 18, 9);
    const td = tienDoMoi("be");
    const sai = ghiTroChoi(td, nguon, false, 3, luc);
    expect(sai.on["T3-08|1|to"]).toMatchObject({ bac: 0, ngayOn: "2026-12-19" });
    expect(sai.luot).toBe(td.luot);
    expect(sai.sao).toBe(0);
    const dung = ghiTroChoi(td, nguon, true, 3, luc);
    expect(dung.sao).toBe(1);
    expect(dung.ngay["2026-12-18"].soCau).toBe(1);
    expect(dung.on).toEqual({});
  });
});

describe("Ghép phân số: vòng rút gọn", () => {
  it("ôn đúng mẫu rút gọn, hình là phân số chưa rút gọn ở đề", () => {
    for (const lop of [4, 5] as Lop[]) for (let hat = 1; hat < 3000; hat += 97) {
      for (const c of taoVan(lop, hat)[2].cap) {
        expect(c.nguon.mau).toBe("rutGon");
        expect(NGUON[c.nguon.maBai].sinhDe(c.nguon.hat, c.nguon.mucDo, c.nguon.mau).de).toContain(`{${c.tu}/${c.mau}}`);
        expect(c.mau).toBeLessThanOrEqual(12);
      }
    }
  });
});
