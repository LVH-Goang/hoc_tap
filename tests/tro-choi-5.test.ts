import { describe, expect, it } from "vitest";
import type { Lop } from "../src/kieu";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { NGUON } from "../src/luyen-tap/nguon";
import { BAI } from "../src/noi-dung";
import { goiYTu, taoVanSan, TU_CHINH_TA } from "../src/tro-choi/chinh-ta-logic";
import { MAU_BAI, SO_CAU_BAT, taoVanBat, TU_BAT } from "../src/tro-choi/bat-chu-logic";
import { HINH_TU } from "../src/tro-choi/BatChu";
import { ghiTroChoi } from "../src/tro-choi/ghi-on-logic";
import { CAU_XEP, SO_CAU_XEP, soDungDau, tachTieng, taoVanXep, xepDung } from "../src/tro-choi/xep-cau-logic";

const LOP: Lop[] = [1, 2, 3, 4, 5];
const coMau = (n: { maBai: string; mucDo: 1 | 2 | 3; mau: string }) => !!NGUON[n.maBai]?.mau[n.mucDo][n.mau];
const DAI: Record<Lop, [number, number]> = { 1: [3, 5], 2: [5, 8], 3: [7, 11], 4: [9, 13], 5: [10, 15] };

describe("Xếp câu", () => {
  it("câu viết hoa đầu, có dấu chấm cuối, độ dài theo lớp, không trùng, đều chờ duyệt", () => {
    expect(new Set(CAU_XEP.map((c) => c.cau)).size).toBe(CAU_XEP.length);
    for (const c of CAU_XEP) {
      expect(c.trangThai).toBe("cho-duyet");
      const t = tachTieng(c.cau);
      expect(c.cau).toMatch(/^\p{Lu}.*\.$/u);
      expect(c.cau).not.toMatch(/\s\s/);
      expect(t.length, c.cau).toBeGreaterThanOrEqual(DAI[c.lop][0]);
      expect(t.length, c.cau).toBeLessThanOrEqual(DAI[c.lop][1]);
      // trật tự khác phải dùng đúng bộ tiếng
      for (const k of c.khac ?? []) expect([...tachTieng(k)].sort()).toEqual([...t].sort());
    }
  });

  it("ván đủ câu, thẻ xáo chưa đúng sẵn, chấm đúng mọi trật tự chấp nhận", () => {
    for (const lop of LOP) for (let hat = 1; hat < 3000; hat += 71) {
      const van = taoVanXep(lop, hat);
      expect(van).toHaveLength(SO_CAU_XEP[lop]);
      for (const c of van) {
        expect([...c.the].sort()).toEqual([...c.dapAn[0]].sort());
        expect(xepDung(c, c.the)).toBe(false);
        for (const d of c.dapAn) {
          expect(xepDung(c, d)).toBe(true);
          expect(soDungDau(c, d)).toBe(d.length);
        }
        expect(xepDung(c, c.dapAn[0].slice(1))).toBe(false);
        expect(coMau(c.nguon), c.nguon.maBai).toBe(true);
        expect(Number(c.nguon.maBai[1])).toBe(lop);
      }
    }
  });
});

describe("Bắt chữ tiếng Anh", () => {
  it("từ có trong bài giảng, có hình riêng, có chỗ ôn, chờ duyệt", () => {
    expect(new Set(TU_BAT.map((t) => t.tu)).size).toBe(TU_BAT.length);
    expect(Object.keys(HINH_TU).sort()).toEqual(TU_BAT.map((t) => t.tu).sort());
    for (const t of TU_BAT) {
      const giang = BAI[t.maBai].baiGiang.map((b) => b.chu).join(" ").toLowerCase();
      expect(giang, `${t.tu} trong ${t.maBai}`).toMatch(new RegExp(`\\b${t.tu}\\b`));
      expect(MAU_BAI[t.maBai]).toBeTruthy();
      expect(t.trangThai).toBe("cho-duyet");
    }
  });

  it("ván đủ câu, không trùng từ, ba lựa chọn cùng nhóm có đúng một đáp án", () => {
    const nhomCua = new Map(TU_BAT.map((t) => [t.tu, t.nhom]));
    for (const lop of [3, 4, 5] as Lop[]) for (let hat = 1; hat < 3000; hat += 71) {
      const van = taoVanBat(lop, hat);
      expect(van).toHaveLength(SO_CAU_BAT);
      expect(new Set(van.map((c) => c.tu)).size).toBe(SO_CAU_BAT);
      for (const c of van) {
        expect(new Set(c.luaChon).size).toBe(3);
        expect(c.luaChon).toContain(c.tu);
        expect(new Set(c.luaChon.map((x) => nhomCua.get(x))).size).toBe(1);
        expect(coMau(c.nguon), `${c.nguon.maBai} ${c.nguon.mau}`).toBe(true);
        expect(Number(c.nguon.maBai[1])).toBeLessThanOrEqual(lop);
      }
    }
  });
});

describe("Gợi ý săn chính tả", () => {
  it("nêu đúng quy tắc c/k, g/gh, ng/ngh", () => {
    expect(goiYTu("con kiến", "con ciến")).toContain("viết k trước i, e, ê");
    expect(goiYTu("cái ghế", "cái gế")).toContain("Viết gh trước");
    expect(goiYTu("ngôi nhà", "nghôi nhà")).toContain("viết ng trước a, ă, â");
    expect(goiYTu("vui vẻ", "vui vẽ")).toContain("dấu hỏi");
  });

  it("có gợi ý ở mọi câu và không lộ cách viết đúng của từ tự viết", () => {
    for (const lop of LOP) for (let hat = 1; hat < 500; hat += 37)
      for (const c of taoVanSan(lop, hat)) expect(c.goiY).toBeTruthy();
    for (const t of TU_CHINH_TA) expect(goiYTu(t.dung, t.sai[0])).not.toContain(t.dung);
  });
});

it("trả lời sai trong hai trò được xếp lịch ôn", () => {
  const luc = new Date("2026-12-18T09:00:00");
  for (const n of [taoVanXep(3, 5)[0].nguon, taoVanBat(4, 5)[0].nguon]) {
    const sau = ghiTroChoi(tienDoMoi("be"), n, false, 5, luc);
    expect(Object.values(sau.on)).toHaveLength(1);
    expect(sau.luot).toBeNull();
  }
});
