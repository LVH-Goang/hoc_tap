import { describe, expect, it } from "vitest";
import type { Lop } from "../src/kieu";
import { dungChuyen, MAU_TAU, SO_CHUYEN, taoVanTau } from "../src/tro-choi/doan-tau-logic";
import { dungLuot, MAU_ONG, SO_LUOT, taoVanOng } from "../src/tro-choi/ong-logic";

const LOP: Lop[] = [1, 2, 3, 4, 5];
const LM: Record<string, number> = { I: 1, V: 5, X: 10 };
const laMa = (s: string) => [...s].reduce((t, c, i) => t + (LM[c] < (LM[s[i + 1]] ?? 0) ? -LM[c] : LM[c]), 0);
/** Tính lại giá trị độc lập với bộ sinh đề */
function giaTri(s: string): number {
  const k = s.replace(/[\s\u00a0]/g, "");
  if (/^[IVX]+$/.test(k)) return laMa(k);
  const p = /^(\d*)\{(\d+)\/(\d+)\}$/.exec(k);
  if (p) return Number(p[1] || 0) + Number(p[2]) / Number(p[3]);
  const donVi = /^([\d,]+)([^\d,+−×:()]+)$/.exec(k);
  if (donVi) {
    const HE: Record<string, number> = { g: 1, kg: 1e3, yến: 1e4, tạ: 1e5, tấn: 1e6, "mm²": 1, "cm²": 100, "dm²": 1e4, "m²": 1e6, "cm³": 1, "dm³": 1e3, "m³": 1e6, lít: 1e3, ml: 1, giây: 1, phút: 60, giờ: 3600, thếkỉ: 100, năm: 1, "km²": 1e12, ha: 1e10 };
    if (!(donVi[2] in HE)) throw new Error(`Đơn vị lạ: ${s}`);
    return Number(donVi[1].replace(",", ".")) * HE[donVi[2]];
  }
  const bieuThuc = k.replaceAll(",", ".").replaceAll("×", "*").replaceAll(":", "/").replaceAll("−", "-");
  if (!/^[\d.+\-*/()]+$/.test(bieuThuc)) throw new Error(`Không đọc được: ${s}`);
  return Function(`return (${bieuThuc})`)() as number;
}

describe("Đoàn tàu số", () => {
  it("mỗi lớp đủ chuyến, đúng bài của lớp, thứ tự đúng, không quá bốn toa, dựng lại được", () => {
    for (const lop of LOP) {
      for (const [ma] of MAU_TAU[lop]) expect(ma.startsWith(`T${lop}-`)).toBe(true);
      for (let hat = 1; hat < 3000; hat += 37) {
        const van = taoVanTau(lop, hat);
        expect(van).toHaveLength(SO_CHUYEN);
        for (const c of van) {
          expect(c.toa.length).toBeGreaterThanOrEqual(3);
          expect(c.toa.length).toBeLessThanOrEqual(4);
          expect([...c.toa].sort()).toEqual([...c.dapAn].sort());
          expect(c.toa).not.toEqual(c.dapAn);
          const g = c.dapAn.map(giaTri);
          for (let i = 1; i < g.length; i++) expect(c.tang ? g[i] > g[i - 1] : g[i] < g[i - 1]).toBe(true);
          expect(dungChuyen(c.nguon)).toEqual(c);
        }
      }
    }
  });
});

describe("Ong tìm hoa", () => {
  it("mỗi lớp đủ lượt, đúng bài của lớp, dấu đúng, dựng lại được", () => {
    for (const lop of LOP) {
      for (const [ma] of MAU_ONG[lop]) expect(ma.startsWith(`T${lop}-`)).toBe(true);
      for (let hat = 1; hat < 3000; hat += 37) {
        const van = taoVanOng(lop, hat);
        expect(van).toHaveLength(SO_LUOT);
        expect(new Set(van.map((c) => `${c.trai}?${c.phai}`)).size).toBe(SO_LUOT);
        for (const c of van) {
          const a = giaTri(c.trai), b = giaTri(c.phai), lech = Math.abs(a - b) < 1e-9 ? 0 : a - b;
          expect(lech > 0 ? ">" : lech < 0 ? "<" : "=", `${c.trai} ? ${c.phai}`).toBe(c.dapAn);
          expect(dungLuot(c.nguon)).toEqual(c);
        }
      }
    }
  });
});
