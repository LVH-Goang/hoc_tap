/**
 * Đề một hình thức (trắc nghiệm hoặc tự luận): taoDe(..., hinhThuc) và coHinhThuc.
 * Cách xếp dạng câu vào hình thức viết lại ở đây, không lấy từ src.
 */
import { describe, expect, it } from "vitest";
import type { CauHoi, Lop, TraLoi } from "../src/kieu";
import { baiCuaDe, cacCau, chamDe, coHinhThuc, docDeDo, soCauDe, taoDe, MON_CO_DE, SO_CAU_IT_NHAT, type De, type HinhThuc, type LoaiDe, type MonDe } from "../src/luyen-tap/de-kiem-tra";
import { dauVet } from "../src/luyen-tap/luot";
import { NGUON } from "../src/luyen-tap/nguon";
import { chuDeCuaLop, monCuaLop } from "../src/noi-dung";

const LOP: Lop[] = [1, 2, 3, 4, 5];
const HINH_THUC: HinhThuc[] = ["trac-nghiem", "tu-luan"];
/** Tự luận: bé tự viết ra đáp số, chữ, câu hay lời giải. Còn lại (chọn, đúng sai, nối, xếp, chỉnh đồng hồ) là trắc nghiệm. */
const TU_VIET: CauHoi["dang"][] = ["dien-so", "dien-tu", "giai-toan", "viet-cau"];
const laDung = (c: CauHoi, ht: HinhThuc) => TU_VIET.includes(c.dang) === (ht === "tu-luan");

const nho = new Map<string, Set<string>>();
/** Các câu khác nhau đúng hình thức của một bài. Câu soạn sẵn: đủ. Toán: ít nhất từng này (thử 25 hạt mỗi mẫu). */
function kho(ma: string, ht: HinhThuc): Set<string> {
  const k = `${ma}|${ht}`;
  let s = nho.get(k);
  if (!s) {
    s = new Set();
    const bo = NGUON[ma]!;
    for (const muc of [1, 2, 3] as const) {
      const ds = bo.hatCo ? bo.hatCo(muc).map((h) => bo.sinhDe(h, muc)) : Object.keys(bo.mau[muc]).flatMap((mau) => Array.from({ length: 25 }, (_, h) => bo.sinhDe(h + 1, muc, mau)));
      for (const c of ds) if (laDung(c, ht)) s.add(dauVet(c));
    }
    nho.set(k, s);
  }
  return s;
}
const soKho = (bai: string[], ht: HinhThuc) => new Set(bai.flatMap((ma) => [...kho(ma, ht)])).size;

const dongMau = (c: CauHoi) => c.giaiThich.flatMap((x) => x.split(/(?<=\S):\s/)).flatMap((s) => [...s.matchAll(/[\d(][\d\s,+−×:()=]*=[\d\s,+−×:()=]*/g)].map((k) => k[0].replace(/[\s,:(]+$/, "").trim())).filter((d) => /\d$/.test(d));
const dung = (c: CauHoi): TraLoi => (c.dang === "dien-so" ? c.dapAn.replace(/[{}]/g, "") : c.dang === "giai-toan" ? [...dongMau(c), c.dapAn] : c.dapAn);
const tra = (d: De): De => ({ ...d, traLoi: cacCau(d).map(dung), giay: d.cau.map(() => 5) });

describe.each(LOP)("đề một hình thức, lớp %i", (lop) => {
  for (const mon of MON_CO_DE.filter((m) => monCuaLop(lop).includes(m)) as MonDe[]) for (const ht of HINH_THUC) {
    it(`${mon}, ${ht}: chỉ có câu đúng hình thức, đủ số câu, không trùng, chấm đúng`, () => {
      const ds: [LoaiDe, string?][] = [["nhanh"], ["giua-ki"], ["cuoi-ki"], ...chuDeCuaLop(lop, mon).map((c): [LoaiDe, string] => ["chu-de", c.ten]), ...baiCuaDe(lop, mon, "nhanh").map((b): [LoaiDe, string] => ["bai", b])];
      for (const [loai, cd] of ds) {
        const bai = baiCuaDe(lop, mon, loai, cd), ten = `${loai} ${cd ?? ""}`, co = coHinhThuc(bai, ht);
        if (!co) { expect(soKho(bai, ht), `${ten}: có đủ câu mà không mở đề`).toBeLessThan(SO_CAU_IT_NHAT); continue; }
        for (const hat of [1, 999_999_000]) {
          const d = taoDe(lop, mon, loai, hat, true, cd, ht), cau = cacCau(d);
          expect(d.hinhThuc).toBe(ht);
          expect(cau.filter((c) => !laDung(c, ht)).map((c) => `${c.maBai} ${c.dang}`), ten).toEqual([]);
          expect(cau.every((c) => bai.includes(c.maBai)), ten).toBe(true);
          expect(cau.length, `${ten}: quá số câu`).toBeLessThanOrEqual(soCauDe(lop, loai));
          expect(cau.length, `${ten} hạt ${hat}: thiếu câu`).toBeGreaterThanOrEqual(Math.min(soCauDe(lop, loai), soKho(bai, ht)));
          expect(new Set(cau.map(dauVet)).size, `${ten} hạt ${hat}: trùng câu`).toBe(cau.length);
          expect(d.cau.map((c) => c.mucDo), ten).toEqual(d.cau.map((c) => c.mucDo).sort());
          expect([d.traLoi.length, d.giay.length]).toEqual([cau.length, cau.length]);
          expect(chamDe(tra(d)).filter((k) => !k.dung).map((k) => k.cau.id), ten).toEqual([]);
          expect(docDeDo(JSON.stringify(tra(d)), lop)?.hinhThuc, "tải lại trang vẫn nhớ hình thức").toBe(ht);
        }
      }
    }, 30_000);
  }
});

it("không nói hình thức thì đề vẫn trộn như cũ, không ghi trường hinhThuc", () => {
  const d = taoDe(3, "toan", "nhanh", 5, false);
  expect(d.hinhThuc).toBeUndefined();
  expect(cacCau(d)).toHaveLength(10);
});
it("danh sách bài rỗng thì không mở đề theo hình thức nào", () => { for (const ht of HINH_THUC) expect(coHinhThuc([], ht)).toBe(false); });

// Hạt giống đầu 1 và 999 999 000 ở trên không chạm tới các trường hợp này: tìm được khi quét hạt 1..40.
it.each([
  [1, "tieng-anh", "trac-nghiem", "cuoi-ki", undefined],
  [1, "tu-nhien-xa-hoi", "trac-nghiem", "chu-de", "Thực vật và động vật"],
  [2, "tieng-anh", "trac-nghiem", "cuoi-ki", undefined],
  [1, "toan", "trac-nghiem", "bai", "T1-08"],
  [2, "toan", "tu-luan", "nhanh", undefined],
  [3, "toan", "tu-luan", "bai", "T3-04"],
] as const)("lớp %i %s %s %s %s: 40 hạt giống đều không lặp câu", (lop, mon, ht, loai, cd) => {
  const trung = Array.from({ length: 40 }, (_, i) => i + 1).flatMap((hat) => {
    const c = cacCau(taoDe(lop, mon, loai, hat, false, cd, ht));
    const lap = c.find((x, k) => c.findIndex((y) => dauVet(y) === dauVet(x)) !== k);
    return lap ? [`hạt ${hat}: ${lap.maBai} "${lap.de}"`] : [];
  });
  expect(trung.slice(0, 2), `${trung.length}/40 đề có câu lặp`).toEqual([]);
});

// Mẫu câu lúc ra chọn, lúc ra điền số: xét riêng hạt giống 1 thì bỏ sót. Đếm độc lập trên 25 hạt mỗi mẫu.
it.each([[2, "T2-10"], [2, "T2-13"], [5, "T5-15"]] as const)("lớp %i %s có nhiều câu tự luận thì phải mở được đề tự luận", (lop, ma) => {
  expect(soKho([ma], "tu-luan")).toBeGreaterThanOrEqual(SO_CAU_IT_NHAT);
  expect(coHinhThuc(baiCuaDe(lop, "toan", "bai", ma), "tu-luan")).toBe(true);
});
