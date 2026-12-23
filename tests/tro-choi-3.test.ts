import { describe, expect, it } from "vitest";
import type { Lop } from "../src/kieu";
import { BO_SINH } from "../src/toan";
import { lopHaiQua, soCua, SO_CAU_HAI, SO_QUA, taoVanQua, type LopHaiQua } from "../src/tro-choi/hai-qua-logic";
import { DAU, lat, SO_CAP, taoBan, type The, type TrangThai } from "../src/tro-choi/lat-the-logic";

/** Tự tính lại phép "a ? b" trên số nguyên, không tin đáp án của bộ sinh đề */
function tinh(phep: string): number {
  const m = /^([\d\s]+?) ([+−×:]) ([\d\s]+)$/.exec(phep);
  if (!m) throw new Error(`Không đọc được phép: ${phep}`);
  const a = soCua(m[1]), b = soCua(m[3]);
  return m[2] === "+" ? a + b : m[2] === "−" ? a - b : m[2] === "×" ? a * b : a / b;
}

describe("Hái quả", () => {
  it("lớp 3 trở lên dùng chung mức lớp 3", () => expect([1, 2, 3].map((l) => lopHaiQua(l as Lop))).toEqual([1, 2, 3]));

  for (const lop of [1, 2, 3] as LopHaiQua[]) {
    it(`lớp ${lop}: đáp án đúng, đúng phạm vi, 6 quả khác nhau, dựng lại được`, () => {
      for (let hat = 1; hat <= 200; hat++) {
        const van = taoVanQua(lop, hat * 97);
        expect(van).toHaveLength(SO_CAU_HAI);
        expect(new Set(van.map((c) => c.phep)).size).toBe(SO_CAU_HAI);
        for (const c of van) {
          expect(tinh(c.phep), c.phep).toBe(c.dapAn);
          expect(c.qua).toHaveLength(SO_QUA);
          expect(new Set(c.qua).size).toBe(SO_QUA);
          expect(c.qua.filter((x) => x === c.dapAn)).toHaveLength(1);
          const toiDa = lop === 1 ? 10 : lop === 2 ? 100 : 100000;
          expect(c.qua.every((x) => Number.isInteger(x) && x >= 0 && x <= toiDa)).toBe(true);
          if (lop < 3) expect(c.phep).toMatch(/[+−]/);
          const lai = BO_SINH[c.maBai].sinhDe(c.hat, c.mucDo, c.mau);
          expect(lai.de).toContain(c.phep);
          expect(soCua(String(lai.dapAn))).toBe(c.dapAn);
        }
      }
    });
  }
});

describe("Lật thẻ: bàn thẻ", () => {
  for (const lop of [1, 2, 3, 4, 5] as Lop[]) {
    it(`lớp ${lop}: đủ cặp, kết quả không trùng, dựng lại được`, () => {
      for (let hat = 1; hat <= 200; hat++) {
        const { cap, the } = taoBan(lop, hat * 131);
        expect(cap).toHaveLength(SO_CAP[lop]);
        expect(the).toHaveLength(SO_CAP[lop] * 2);
        expect(new Set(cap.map((c) => c.ketQua)).size).toBe(cap.length);
        for (const c of cap) {
          const lai = BO_SINH[c.maBai].sinhDe(c.hat, c.mucDo, c.mau);
          expect(lai.de).toContain(c.phep);
          expect(String(lai.dapAn)).toBe(c.ketQua);
          if (lop <= 3) expect(String(tinh(c.phep))).toBe(c.ketQua);
          if (lop === 1) expect(tinh(c.phep)).toBeLessThanOrEqual(10);
        }
      }
    });
  }
});

describe("Lật thẻ: luật lật", () => {
  // thẻ 0,1 là cặp 0; thẻ 2,3 là cặp 1; thẻ 4,5 là cặp 2
  const the: The[] = [0, 1, 2].flatMap((c): The[] => [{ cap: c, loai: "phep", chu: `p${c}` }, { cap: c, loai: "so", chu: `${c}` }]);
  const choi = (ds: number[]) => ds.reduce<{ tt: TrangThai; ghi: (boolean | null)[] }>((s, i) => {
    const r = lat(s.tt, the, i);
    return { tt: r.tt, ghi: r.ghi ? [...s.ghi, r.ghi.dung] : s.ghi };
  }, { tt: DAU, ghi: [] });

  it("đúng ngay thì ghi đúng, cặp cuối không ghi", () => {
    const k = choi([0, 1, 2, 3, 4, 5]);
    expect(k.ghi).toEqual([true, true, null]);
    expect(k.tt.soLuot).toBe(3);
  });
  it("nhầm khi chưa thấy thẻ đúng thì không tính là nhầm", () => expect(choi([0, 3, 0, 1]).ghi).toEqual([true]));
  it("nhầm một lần dù đã thấy thẻ đúng thì không ghi", () => expect(choi([1, 2, 0, 3, 0, 1]).ghi).toEqual([null]));
  it("nhầm hai lần dù đã thấy thẻ đúng thì ghi sai", () => expect(choi([1, 2, 0, 3, 0, 5, 0, 1]).ghi).toEqual([false]));
  it("lật hai thẻ cùng loại không tính là nhầm; thẻ thứ ba úp hai thẻ cũ", () => {
    const k = choi([1, 3, 0, 2]);
    expect(k.tt.nham).toEqual({});
    expect(choi([0, 3, 4]).tt.mo).toEqual([4]);
  });
  it("bấm lại thẻ đang ngửa hoặc đã xong thì không đổi", () => {
    expect(choi([0, 0]).tt.mo).toEqual([0]);
    expect(choi([0, 1, 0]).tt.mo).toEqual([]);
  });
});

describe("Hái quả: gợi ý lần hai", () => {
  it("lớp 2 cộng trừ có nhớ hiện cả bước tính, không chỉ đáp án", () => {
    for (let hat = 1; hat < 2000; hat += 97) for (const c of taoVanQua(2, hat)) {
      if (c.mau === "cong" || c.mau === "tru") expect(c.giai).toContain("viết");
    }
  });
});
