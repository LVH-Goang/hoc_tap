/**
 * Chấm tự luận bằng luật: giải toán (từng dòng phép tính + đáp số) và viết câu.
 * Mọi câu và đáp án ở đây viết tay, không lấy từ bộ sinh hay nội dung soạn sẵn.
 */
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { afterAll, describe, expect, it } from "vitest";
import type { CauHoi } from "../src/kieu";
import { cham, goiY, vietDapAn } from "../src/luyen-tap/cham";
import * as GOC from "../src/luyen-tap/cham-tu-luan";
import { chamGiaiToan, chamVietCau, tinhBieuThuc } from "../src/luyen-tap/cham-tu-luan";

type GT = Extract<CauHoi, { dang: "giai-toan" }>;
type VC = Extract<CauHoi, { dang: "viet-cau" }>;
const chung = { id: "x", maBai: "T2-11", mau: "m", mucDo: 1 as const, de: "?", giaiThich: ["Bước một", "Bước hai"], trangThai: "cho-duyet" as const };
const gt = (dapAn: string, them: Partial<GT> = {}): GT => ({ ...chung, dang: "giai-toan", dapAn, ...them });
const vc = (them: Partial<VC> = {}): VC => ({
  ...chung, maBai: "V2-06", dang: "viet-cau", dapAn: "Mẹ em hôm nay rất vui.", toiThieuTu: 5, toiDaTu: 12,
  tieuChi: [{ ten: "người thân", nhom: [["mẹ", "bà", "ba"]] }, { ten: "cảm xúc vui", nhom: [["vui", "hạnh phúc"]] }], ...them,
});
/** Giá trị chính xác dạng "tử/mẫu", hoặc null */
const v = (s: string) => { const k = tinhBieuThuc(s); return k ? `${k.t}/${k.m}` : null; };
const nguyen = (n: number) => `${n}/1`;
const loiNoi = (r: { nhanXet: { ok: boolean; chu: string }[] }) => r.nhanXet.filter((x) => !x.ok).map((x) => x.chu).join(" | ");

describe("tinhBieuThuc", () => {
  it.each<[string, string | null]>([
    ["12 + 5", nguyen(17)], ["3 × 4", nguyen(12)], ["3 x 4", nguyen(12)], ["3 X 4", nguyen(12)], ["3x4", nguyen(12)], ["3*4", nguyen(12)], ["2 · 6", nguyen(12)],
    ["12 : 4", nguyen(3)], ["12 ÷ 4", nguyen(3)], ["12 / 4", nguyen(3)], ["8 − 3", nguyen(5)], ["8 – 3", nguyen(5)], ["8 - 3", nguyen(5)],
    ["2 + 3 × 4", nguyen(14)], ["(2 + 3) × 4", nguyen(20)], ["10 − 2 − 3", nguyen(5)], ["100 : 10 : 5", nguyen(2)], ["2 x 3 x 4", nguyen(24)],
    ["2 × (3 + 4) − 1", nguyen(13)], ["((1 + 2) × (3 + 4))", nguyen(21)],
  ])("%s", (s, kq) => expect(v(s)).toBe(kq));

  it("số thập phân viết dấu phẩy hoặc dấu chấm, tính chính xác không sai số", () => {
    expect(v("3,5 + 1,5")).toBe(nguyen(5)); expect(v("3.5 + 1")).toBe("9/2");
    expect(v("0,1 + 0,2")).toBe("3/10"); expect(v("0,5 × 0,5")).toBe("1/4"); expect(v("2,5 × 4")).toBe(nguyen(10));
    expect(v("1 : 3")).toBe("1/3"); expect(v("1 : 3 × 3")).toBe(nguyen(1));
  });
  it("12 000: dấu cách ngăn hàng nghìn, kể cả dấu cách không ngắt", () => {
    expect(v("12 000 + 500")).toBe(nguyen(12500)); expect(v("1 000 000 : 4")).toBe(nguyen(250000)); expect(v("12\u00a0000")).toBe(nguyen(12000));
  });
  it("đơn vị và ghi chú trong ngoặc không làm đổi giá trị", () => {
    expect(v("12 cm + 5 cm")).toBe(nguyen(17)); expect(v("3 × 4 (cái)")).toBe(nguyen(12)); expect(v("5 kg × 2")).toBe(nguyen(10));
    expect(v("(con) 3 + 4")).toBe(nguyen(7));
  });
  it("chia cho 0 hoặc cho biểu thức bằng 0 thì không tính được", () => {
    expect(v("5 : 0")).toBeNull(); expect(v("5 : (3 − 3)")).toBeNull(); expect(v("0 : 0")).toBeNull(); expect(v("0 : 5")).toBe(nguyen(0));
  });
  it.each(["", "   ", "abc", "3 +", "+ 3", "(3 + 4", "3 + 4)", "3 + × 4", "()", "3 + (", "4 4 +"])("không đọc được thì null: %j", (s) => expect(tinhBieuThuc(s)).toBeNull());
});

describe("chamGiaiToan", () => {
  const lan = gt("14", { de: "Lan có 12 cây, mua thêm 5 cây, cho bạn 3 cây. Lan còn mấy cây?" });
  it("đúng", () => { const r = chamGiaiToan(lan, ["12 + 5 = 17", "17 − 3 = 14", "14"]); expect(r.dung, loiNoi(r)).toBe(true); });
  it("đúng bằng cách giải khác khi đề không đòi bước cụ thể", () => {
    for (const b of [["12 − 3 = 9", "9 + 5 = 14", "14"], ["12 + 5 − 3 = 14", "14"], ["14 = 12 + 5 − 3", "14"], ["5 − 3 = 2", "12 + 2 = 14", "14"]]) {
      const r = chamGiaiToan(lan, b); expect(r.dung, `${b.join(" ; ")}: ${loiNoi(r)}`).toBe(true);
    }
  });
  it("viết đơn vị trong dòng và đáp số vẫn đúng", () => { const r = chamGiaiToan(lan, ["12 cây + 5 cây = 17 cây", "17 cây − 3 cây = 14 cây", "14 cây"]); expect(r.dung, loiNoi(r)).toBe(true); });
  it("dòng trống ở giữa bị bỏ qua; viết ×, x, : đều được", () => {
    expect(chamGiaiToan(lan, ["12 + 5 = 17", "", "17 − 3 = 14", "14"]).dung).toBe(true);
    expect(chamGiaiToan(gt("12"), ["3 x 4 = 12", "12"]).dung).toBe(true);
    expect(chamGiaiToan(gt("3"), ["12 : 4 = 3", "3"]).dung).toBe(true);
  });
  it("sai số học ở một dòng thì sai, dù đáp số đúng, và nói đúng số dòng", () => {
    const r = chamGiaiToan(lan, ["12 + 5 = 18", "18 − 4 = 14", "14"]);
    expect(r.dung).toBe(false); expect(loiNoi(r)).toContain("Dòng 1");
    const r2 = chamGiaiToan(lan, ["12 + 5 = 17", "17 − 3 = 15", "14"]);
    expect(r2.dung).toBe(false); expect(loiNoi(r2)).toContain("Dòng 2"); expect(loiNoi(r2)).not.toContain("Dòng 1");
  });
  it("dòng nối nhiều dấu bằng: sai ở vế giữa vẫn bị bắt", () => {
    expect(chamGiaiToan(lan, ["12 + 5 = 17 = 17", "17 − 3 = 14", "14"]).dung).toBe(true);
    expect(chamGiaiToan(lan, ["12 + 5 = 18 = 17", "17 − 3 = 14", "14"]).dung).toBe(false);
  });
  it("đáp số sai hoặc trống thì sai, dù các dòng đúng", () => {
    const sai = chamGiaiToan(lan, ["12 + 5 = 17", "17 − 3 = 14", "15"]);
    expect(sai.dung).toBe(false); expect(loiNoi(sai)).toContain("Đáp số chưa đúng");
    const trong = chamGiaiToan(lan, ["12 + 5 = 17", "17 − 3 = 14", ""]);
    expect(trong.dung).toBe(false); expect(loiNoi(trong)).toContain("chưa viết đáp số");
    expect(chamGiaiToan(lan, ["12 + 5 = 17", "17 − 3 = 14", "   "]).dung).toBe(false);
  });
  it("thiếu dòng phép tính thì sai dù đáp số đúng", () => {
    for (const t of [["", "14"], ["14"], ["", "", "14"], [], [""]]) {
      const r = chamGiaiToan(lan, t); expect(r.dung, JSON.stringify(t)).toBe(false);
    }
    expect(loiNoi(chamGiaiToan(lan, ["", "14"]))).toContain("viết phép tính");
  });
  it("dòng không đọc được hoặc chia cho 0 thì sai và nói rõ máy chưa đọc được", () => {
    // Dòng toàn chữ nay là câu lời giải ("Số cây có tất cả là:"): máy bỏ qua, nhưng chỉ có nó thì vẫn thiếu phép tính
    expect(loiNoi(chamGiaiToan(lan, ["mười hai cộng năm", "14"]))).toContain("viết phép tính");
    for (const d of ["12 + = 17", "5 : 0 = 5", "= 14", "((12 + 5"]) {
      const r = chamGiaiToan(lan, [d, "14"]); expect(r.dung, d).toBe(false); expect(loiNoi(r), d).toContain("chưa đọc được");
    }
  });
  it("đáp số gõ lẫn chữ, dấu cách, số 0 thừa", () => {
    for (const d of ["14", " 14 ", "14 cây", "14,0", "014"]) expect(chamGiaiToan(lan, ["12 + 5 − 3 = 14", d]).dung, d).toBe(true);
    for (const d of ["14,5", "140", "mười bốn", "abc"]) expect(chamGiaiToan(lan, ["12 + 5 − 3 = 14", d]).dung, d).toBe(false);
  });
  it("ketQuaCan chỉ là lời nhắc: thiếu bước vẫn ĐÚNG, có nhận xét nhắc (ok: true); đủ bước thì không nhắc", () => {
    const c = gt("14", { ketQuaCan: ["17"] });
    const du = chamGiaiToan(c, ["12 + 5 = 17", "17 − 3 = 14", "14"]);
    expect(du.dung).toBe(true); expect(du.nhanXet.some((x) => x.chu.includes("viết rõ từng bước"))).toBe(false);
    for (const b of [["12 − 3 = 9", "9 + 5 = 14", "14"], ["12 + 5 − 3 = 14", "14"]]) {
      const r = chamGiaiToan(c, b);
      expect(r.dung, b.join(" ; ")).toBe(true);
      const nhac = r.nhanXet.find((x) => x.chu.includes("viết rõ từng bước"));
      expect(nhac, "phải có nhận xét nhắc").toBeDefined(); expect(nhac!.ok).toBe(true);
    }
    expect(chamGiaiToan(gt("14", { ketQuaCan: ["17 cây"] }), ["12 + 5 = 17", "17 − 3 = 14", "14"]).dung).toBe(true);
    expect(chamGiaiToan(gt("14", { ketQuaCan: ["17", "9"] }), ["12 + 5 = 17", "17 − 3 = 14", "14"]).dung).toBe(true);
  });
  it("gộp bước vẫn đúng khi đáp số nằm ở vế cuối của dòng", () => {
    const c = gt("10 000", { ketQuaCan: ["40 000"] });
    expect(chamGiaiToan(c, ["50 000 − 8 000 × 5 = 10 000", "10 000"]).dung).toBe(true);
    expect(chamGiaiToan(c, ["8 000 × 5 = 40 000", "50 000 − 40 000 = 10 000", "10 000"]).dung).toBe(true);
  });
  it("phép tính phải dẫn tới đáp số: dòng đúng nhưng không liên quan thì SAI", () => {
    const c = gt("17");
    const r = chamGiaiToan(c, ["1 + 1 = 2", "17"]);
    expect(r.dung).toBe(false); expect(loiNoi(r)).toContain("chưa dẫn tới đáp số");
    expect(chamGiaiToan(c, ["12 + 5 = 17", "17"]).dung).toBe(true);
    expect(chamGiaiToan(c, ["17 = 12 + 5", "17"]).dung).toBe(true); // đáp số ở vế đầu
    expect(chamGiaiToan(gt("14", { ketQuaCan: ["17"] }), ["12 + 5 = 17", "14"]).dung, "có bước 17 nhưng không tới 14").toBe(false);
  });
  it("ketQuaCan khớp vế phải của dòng mà dòng đó đúng số học", () => {
    const c = gt("14", { ketQuaCan: ["17"] });
    expect(chamGiaiToan(c, ["12 + 5 + 0 = 17", "17 − 3 = 14", "14"]).dung).toBe(true);
    // viết kết quả bước nhưng bước sai số học thì vẫn sai
    expect(chamGiaiToan(c, ["12 + 6 = 17", "17 − 3 = 14", "14"]).dung).toBe(false);
  });
  it("thập phân: dấu phẩy hoặc dấu chấm, đáp số 3,50 bằng 3,5", () => {
    const c = gt("3,5", { donVi: "m" });
    for (const d of ["3,5", "3.5", "3,50", "3,5 m"]) expect(chamGiaiToan(c, ["1,5 + 2 = 3,5", d]).dung, d).toBe(true);
    for (const d of ["35", "3", "0,35"]) expect(chamGiaiToan(c, ["1,5 + 2 = 3,5", d]).dung, d).toBe(false);
  });
  it("số lớn: 12 000 viết liền hoặc cách", () => {
    const c = gt("12 000", { donVi: "đồng" });
    for (const d of ["12000", "12 000", "12 000 đồng"]) expect(chamGiaiToan(c, ["4 000 × 3 = 12 000", d]).dung, d).toBe(true);
    expect(chamGiaiToan(c, ["4 000 × 3 = 12 000", "1200"]).dung).toBe(false);
  });
  // Quy ước của máy: số tự nhiên ngăn hàng nghìn bằng dấu chấm vẫn đúng (xem cham.test.ts, "12.000" cho đáp án 12 000).
  it("ĐÁP SỐ 12.000 cho đáp án 12 000 phải đúng như câu điền số", () => {
    const c = gt("12 000");
    expect(cham(c, ["4 000 × 3 = 12 000", "12.000"]), "đáp số 12.000").toBe(true);
    expect(cham(c, ["4.000 × 3 = 12.000", "12.000"]), "cả dòng viết 4.000 × 3 = 12.000").toBe(true);
    expect(cham(c, ["4 000 × 3 = 12 000", "12.00"])).toBe(false);
  });
  it("đáp án là phân số {t/m}: bé gõ 3/4 phải được nhận", () => {
    const c = gt("{3/4}");
    for (const d of ["3/4", "6/8"]) { const r = chamGiaiToan(c, ["1/2 + 1/4 = 3/4", d]); expect(r.dung, `${d}: ${loiNoi(r)}`).toBe(true); }
    expect(chamGiaiToan(c, ["1/2 + 1/4 = 3/4", "1/4"]).dung).toBe(false);
  });
  it("hỗn số {t/m} đi sau phần nguyên: 2{1/2} là hai rưỡi, không phải 2", () => {
    const c = gt("2{1/2}");
    expect(chamGiaiToan(c, ["5 : 2 = 2,5", "2"]).dung, "đáp số 2 không được ăn khớp với 2{1/2}").toBe(false);
    expect(chamGiaiToan(c, ["5 : 2 = 2,5", "2,5"]).dung).toBe(true);
  });
  it("dòng chỉ là một con số, không tính gì, không được tính là bước ketQuaCan", () => {
    const c = gt("14", { ketQuaCan: ["17"] });
    expect(chamGiaiToan(c, ["17", "14"]).dung, "bé chép sẵn số 17 mà không tính").toBe(false);
  });
  it("không ném lỗi với đầu vào lạ", () => {
    for (const t of [[], [""], ["", ""], ["((((", "x"], ["1 : 0 : 0", "1"], ["9".repeat(60) + " × " + "9".repeat(60), "1"]]) expect(() => chamGiaiToan(lan, t)).not.toThrow();
  });
  it("số rất lớn vẫn tính chính xác (không dùng số thực)", () => {
    const c = gt("1000000000000000000000");
    expect(chamGiaiToan(c, ["1 000 000 000 000 × 1 000 000 000 = 1000000000000000000000", "1000000000000000000000"]).dung).toBe(true);
    expect(chamGiaiToan(c, ["1 000 000 000 000 × 1 000 000 000 = 1000000000000000000001", "1000000000000000000000"]).dung).toBe(false);
    expect(chamGiaiToan(gt("1000000000000000000000"), ["1", "1000000000000000000001"]).dung).toBe(false);
  });
});

describe("chamVietCau", () => {
  const dat = (c: VC, s: string) => { const r = chamVietCau(c, s); expect(r.dung, `${s} → ${loiNoi(r)}`).toBe(true); };
  const hong = (c: VC, s: string, chua: string) => { const r = chamVietCau(c, s); expect(r.dung, s).toBe(false); expect(loiNoi(r), s).toContain(chua); };
  it("đủ mọi tiêu chí thì đúng, câu mẫu tự đạt", () => { dat(vc(), "Mẹ em hôm nay rất vui."); dat(vc(), vc().dapAn); });
  it("thiếu viết hoa đầu câu", () => { hong(vc(), "mẹ em hôm nay rất vui.", "viết hoa"); });
  it("câu thứ hai không viết hoa cũng bị bắt", () => { hong(vc(), "Mẹ em rất vui. hôm nay trời đẹp.", "viết hoa"); dat(vc(), "Mẹ em rất vui. Hôm nay trời đẹp."); dat(vc(), "Mẹ em rất vui! Hôm nay trời đẹp?"); });
  it("viết hoa chữ có dấu tiếng Việt: Đ, Ơ, Ư, Â, Ê, Ô", () => {
    for (const d of ["Đẹp quá, mẹ em rất vui.", "Ơi mẹ em rất vui quá.", "Ưu tiên mẹ em rất vui nhé.", "Ân hận quá, mẹ em vui.", "Êm đềm thay, mẹ em vui.", "Ôi mẹ em vui quá."]) dat(vc(), d);
    for (const d of ["đẹp quá, mẹ em rất vui.", "ơi mẹ em rất vui quá.", "ư mẹ em rất vui quá.", "âm thanh mẹ em rất vui.", "ôi mẹ em rất vui quá."]) hong(vc(), d, "viết hoa");
  });
  it("câu bắt đầu bằng ngoặc kép hoặc ngoặc đơn vẫn xét chữ sau ngoặc", () => { dat(vc(), "“Mẹ em hôm nay rất vui.”"); hong(vc(), "“mẹ em hôm nay rất vui.”", "viết hoa"); });
  it("thiếu dấu câu cuối câu", () => { hong(vc(), "Mẹ em hôm nay rất vui", "dấu câu"); hong(vc(), "Mẹ em hôm nay rất vui,", "dấu câu"); hong(vc(), "Mẹ em hôm nay rất vui:", "dấu câu"); for (const d of ["!", "?", "…"]) dat(vc(), `Mẹ em hôm nay rất vui${d}`); });
  it("dấu câu trước ngoặc kép đóng vẫn tính", () => { dat(vc(), "Mẹ nói: “Con vui lắm.”"); });
  it("tắt vietHoaDauCau, dauCuoiCau thì không xét", () => {
    dat(vc({ vietHoaDauCau: false }), "mẹ em hôm nay rất vui."); dat(vc({ dauCuoiCau: false }), "Mẹ em hôm nay rất vui");
    hong(vc({ vietHoaDauCau: true }), "mẹ em hôm nay rất vui.", "viết hoa"); hong(vc({ dauCuoiCau: true }), "Mẹ em hôm nay rất vui", "dấu câu");
  });
  it("quá ngắn, quá dài, đúng biên", () => {
    hong(vc(), "Mẹ vui.", "ít nhất 5 từ"); hong(vc(), "Mẹ em rất vui.", "ít nhất 5 từ");
    dat(vc(), "Mẹ em rất vui nhé."); // đúng 5 từ
    const muoiHai = "Mẹ em rất vui vì hôm nay em được điểm mười."; // 11 từ
    dat(vc(), muoiHai); dat(vc(), "Mẹ em rất vui vì hôm nay em được điểm mười nữa."); // 12 từ
    hong(vc(), "Mẹ em rất vui vì hôm nay em được điểm mười nữa nhé.", "nhiều nhất 12 từ"); // 13 từ
  });
  it("đếm từ theo khoảng trắng: nhiều dấu cách, xuống dòng, khoảng trắng đầu cuối", () => {
    dat(vc(), "  Mẹ   em\nhôm nay   rất vui.  "); hong(vc(), "Mẹ   em   rất   vui.", "ít nhất 5 từ");
  });
  it("không có toiDaTu (hoặc 0) thì không giới hạn trên", () => { dat(vc({ toiDaTu: undefined }), `Mẹ em rất vui ${"nữa ".repeat(60)}thôi.`); dat(vc({ toiDaTu: 0 }), `Mẹ em rất vui ${"nữa ".repeat(60)}thôi.`); });
  it("chuỗi trống hoặc toàn dấu cách: sai, không ném lỗi", () => { for (const s of ["", "   ", "\n"]) expect(() => chamVietCau(vc(), s)).not.toThrow(); expect(chamVietCau(vc(), "").dung).toBe(false); expect(chamVietCau(vc(), "  ").dung).toBe(false); });
  it("thiếu từ khoá: nói đúng tiêu chí còn thiếu", () => {
    hong(vc(), "Hôm nay trời rất vui nhé các bạn.", "người thân"); hong(vc(), "Mẹ em hôm nay rất đẹp quá.", "cảm xúc vui");
    const r = chamVietCau(vc(), "Hôm nay trời rất đẹp nhé các bạn."); expect(loiNoi(r)).toContain("người thân"); expect(loiNoi(r)).toContain("cảm xúc vui");
  });
  it("nhóm từ khoá: mỗi nhóm cần ít nhất một từ, mọi nhóm đều cần", () => {
    const c = vc({ tieuChi: [{ ten: "ai và làm gì", nhom: [["mẹ", "bà"], ["nấu", "nướng"]] }] });
    dat(c, "Bà em nấu cơm rất ngon."); dat(c, "Mẹ em nướng bánh rất thơm."); dat(c, "Mẹ và bà em nấu nướng rất ngon.");
    hong(c, "Mẹ em quét nhà rất sạch sẽ.", "ai và làm gì"); hong(c, "Hôm nay nấu cơm rất ngon nhé em.", "ai và làm gì");
  });
  it("từ khoá nhiều tiếng khớp cả cụm, không khớp rời rạc", () => {
    const c = vc({ tieuChi: [{ ten: "hôm nay", nhom: [["hôm nay"]] }] });
    dat(c, "Mẹ em hôm nay rất vui."); dat(c, "Mẹ em rất vui, hôm nay!"); dat(c, "Mẹ em rất vui HÔM NAY.");
    hong(c, "Hôm qua mẹ em rất nay vui.", "hôm nay"); hong(c, "Mẹ em hôm rất vui nay.", "hôm nay");
  });
  it("khớp theo từ, không khớp một phần của từ khác", () => {
    const c = vc({ tieuChi: [{ ten: "người thân", nhom: [["mẹ"]] }] });
    hong(c, "Bé có mẹo hay lắm nhé nha.", "người thân"); hong(c, "Cô giáo dạy em hát hay lắm.", "người thân");
    hong(vc({ tieuChi: [{ ten: "con vật", nhom: [["mèo"]] }] }), "Em thấy con mèomèo rất xinh.", "con vật");
  });
  it("dấu thanh phải đúng: me, mẹ, mè, mẻ, mể khác nhau", () => {
    const c = vc({ tieuChi: [{ ten: "người thân", nhom: [["mẹ"]] }] });
    for (const sai of ["Me", "Mè", "Mẻ", "Mể", "Mê", "Má"]) hong(c, `${sai} em hôm nay rất vui.`, "người thân");
    dat(c, "Mẹ em hôm nay rất vui.");
  });
  it("khác dạng Unicode (NFD, NFC) vẫn khớp, cả hai phía", () => {
    dat(vc(), "Mẹ em hôm nay rất vui.".normalize("NFD"));
    dat(vc({ tieuChi: [{ ten: "người thân", nhom: [["mẹ".normalize("NFD")]] }] }), "Mẹ em hôm nay rất vui.");
    dat(vc(), "mẹ em hôm nay rất vui.".normalize("NFD").replace(/^m/, "M"));
  });
  it("hoa thường không ảnh hưởng từ khoá: MẸ, Mẹ, mẹ", () => { for (const m of ["MẸ", "Mẹ", "mẹ"]) dat(vc(), `${m === "mẹ" ? "Dạ" : ""} ${m} em hôm nay rất vui.`.trim()); });
  it("dấu câu dính từ khoá không cản: vui, vui! (vui) “vui”", () => { for (const s of ["Mẹ em, hôm nay, rất vui!", "Mẹ em hôm nay rất (vui).", "Mẹ em hôm nay rất “vui”."]) dat(vc(), s); });
  it("hai từ khoá khác tiêu chí cùng nằm một từ vẫn tính từng tiêu chí", () => { dat(vc({ tieuChi: [{ ten: "a", nhom: [["vui"]] }, { ten: "b", nhom: [["vui"]] }] }), "Mẹ em hôm nay rất vui."); });
  it("không ném lỗi với chuỗi lạ", () => { for (const s of ["....", "!!!", "😀 😀 😀 😀 😀", "a".repeat(5000), "\u0000\u0301"]) expect(() => chamVietCau(vc(), s)).not.toThrow(); });
  it("nhận xét có đủ các mục và nói bằng chữ", () => { const r = chamVietCau(vc(), "Mẹ em hôm nay rất vui."); expect(r.nhanXet).toHaveLength(2 + 2 + 1); expect(r.nhanXet.every((x) => x.chu.length > 5)).toBe(true); });
});

describe("cham, goiY, vietDapAn cho hai dạng", () => {
  const lan = gt("14", { donVi: "cây", ketQuaCan: ["17"], giaiThich: ["Lan có 12 cây, thêm 5 cây: 12 + 5 = 17.", "Cho 3 cây: 17 − 3 = 14."] });
  it("cham giai-toan: chỉ nhận mảng chuỗi", () => {
    expect(cham(lan, ["12 + 5 = 17", "17 − 3 = 14", "14"])).toBe(true);
    expect(cham(lan, ["12 + 5 = 17", "17 − 3 = 14", "15"])).toBe(false);
    for (const x of ["14", true, false, { gio: 2, phut: 0 }] as const) expect(cham(lan, x), String(x)).toBe(false);
    expect(cham(lan, [])).toBe(false); expect(cham(lan, [""])).toBe(false);
  });
  it("cham viet-cau: chỉ nhận chuỗi", () => {
    expect(cham(vc(), "Mẹ em hôm nay rất vui.")).toBe(true); expect(cham(vc(), "mẹ em hôm nay rất vui.")).toBe(false);
    for (const x of [["Mẹ em hôm nay rất vui."], true, { gio: 2, phut: 0 }] as const) expect(cham(vc(), x as never), JSON.stringify(x)).toBe(false);
    expect(cham(vc(), "")).toBe(false);
  });
  it("goiY giai-toan: nêu dòng sai đầu tiên, rồi đáp số", () => {
    expect(goiY(lan, ["12 + 5 = 18", "18 − 3 = 15", "15"])).toContain("Dòng 1");
    expect(goiY(lan, ["12 + 5 = 17", "17 − 3 = 15", "15"])).toContain("Dòng 2");
    expect(goiY(lan, ["12 + 5 = 17", "17 − 3 = 14", "15"])).toContain("Đáp số chưa đúng");
    expect(goiY(lan, ["", "14"])).toContain("viết phép tính");
    expect(goiY(lan, ["1 + 1 = 2", "14"])).toContain("chưa dẫn tới đáp số");
  });
  it("goiY viet-cau: nêu chỗ chưa đạt đầu tiên", () => {
    expect(goiY(vc(), "Mẹ vui.")).toContain("ít nhất 5 từ");
    expect(goiY(vc(), "mẹ em hôm nay rất vui.")).toContain("viết hoa");
    expect(goiY(vc(), "Hôm nay trời rất vui nhé các bạn.")).toContain("người thân");
  });
  it("goiY khi trả lời sai kiểu hoặc đã đúng thì quay về bước nghĩ đầu của lời giải", () => {
    expect(goiY(lan, ["12 + 5 = 17", "17 − 3 = 14", "14"])).toBe("Lan có 12 cây, thêm 5 cây: 12 + 5 = 17.");
    expect(goiY(lan, "14")).toBe(lan.giaiThich[0]);
    expect(goiY(vc(), "Mẹ em hôm nay rất vui.")).toBe(vc().giaiThich[0]);
  });
  it("vietDapAn: giải toán có đơn vị, viết câu có chữ Ví dụ", () => {
    expect(vietDapAn(lan)).toBe("14 cây"); expect(vietDapAn(gt("14"))).toBe("14");
    expect(vietDapAn(vc())).toBe("Ví dụ: Mẹ em hôm nay rất vui.");
  });
  it("vietDapAn: đơn vị % viết liền số như câu điền số", () => { expect(vietDapAn(gt("50", { donVi: "%" }))).toBe("50%"); });
});

// ---------- Thử đột biến: sửa một luật trong BẢN SAO của cham-tu-luan.ts, bộ kiểm dưới đây phải hỏng ----------
type Mod = typeof GOC;
/** Bộ kiểm nhỏ, mỗi dòng bắt một luật. Trả về tên các kiểm hỏng. */
function kiemHong(m: Mod): string[] {
  const lan = gt("14", { ketQuaCan: ["17"] });
  const kiem: [string, () => boolean][] = [
    ["sai số học một dòng", () => !m.chamGiaiToan(gt("14"), ["12 + 5 = 18", "18 − 4 = 14", "14"]).dung], // không ketQuaCan, để chỉ luật số học bắt
    ["phép tính phải dẫn tới đáp số", () => !m.chamGiaiToan(lan, ["1 + 1 = 2", "14"]).dung],
    ["gộp bước vẫn đúng", () => m.chamGiaiToan(lan, ["12 + 5 − 3 = 14", "14"]).dung],
    ["đáp số sai", () => !m.chamGiaiToan(lan, ["12 + 5 = 17", "17 − 3 = 14", "15"]).dung],
    ["chia cho 0", () => m.tinhBieuThuc("5 : 0") === null],
    ["đúng thì đúng", () => m.chamGiaiToan(lan, ["12 + 5 = 17", "17 − 3 = 14", "14"]).dung],
    ["thiếu dòng", () => !m.chamGiaiToan(lan, ["", "14"]).dung],
    ["viết hoa mọi câu", () => !m.chamVietCau(vc(), "Mẹ em rất vui. hôm nay trời đẹp.").dung],
    ["dấu cuối câu", () => !m.chamVietCau(vc(), "Mẹ em hôm nay rất vui").dung],
    ["quá ngắn", () => !m.chamVietCau(vc(), "Mẹ vui.").dung],
    ["quá dài", () => !m.chamVietCau(vc({ toiDaTu: 6 }), "Mẹ em rất vui vì hôm nay nhé.").dung],
    ["mọi nhóm đều cần", () => !m.chamVietCau(vc({ tieuChi: [{ ten: "t", nhom: [["mẹ"], ["buồn"]] }] }), "Mẹ em hôm nay rất vui.").dung],
    ["dấu thanh", () => !m.chamVietCau(vc(), "Me em hôm nay rất vui.").dung],
    ["Unicode NFD", () => m.chamVietCau(vc(), "Mẹ em hôm nay rất vui.".normalize("NFD")).dung],
    ["khớp theo từ", () => !m.chamVietCau(vc({ tieuChi: [{ ten: "t", nhom: [["mẹ"]] }] }), "Bé có mẹo hay lắm nhé nha.").dung],
  ];
  return kiem.filter(([, f]) => { try { return !f(); } catch { return true; } }).map(([t]) => t);
}

describe("thử đột biến: đổi một luật trong bản sao thì bộ kiểm phải hỏng", { timeout: 20_000 }, () => { // mỗi ca dịch lại mã nguồn, máy bận có thể quá 5 giây
  const nguon = readFileSync(join(__dirname, "../src/luyen-tap/cham-tu-luan.ts"), "utf8");
  let thuMuc = "";
  afterAll(() => { if (thuMuc) rmSync(thuMuc, { recursive: true, force: true }); });
  const nap = async (ten: string, ma: string): Promise<Mod> => {
    thuMuc ||= mkdtempSync(join(__dirname, "dot-bien-"));
    const tep = join(thuMuc, `${ten}.ts`); writeFileSync(tep, ma);
    return (await import(/* @vite-ignore */ pathToFileURL(tep).href)) as Mod;
  };
  it("bản gốc qua mọi kiểm (để biết kiểm đủ chặt)", async () => { expect(kiemHong(await nap("goc", nguon))).toEqual([]); });
  let dem = 0;
  it.each<[string, string, string, string]>([
    ["bỏ kiểm số học từng dòng", "if (lech > 0)", "if (lech > 99)", "sai số học một dòng"],
    ["bỏ kiểm phép tính dẫn tới đáp số", "!moiGiaTri.some((k) => bangSht(k, mau!))", "false", "phép tính phải dẫn tới đáp số"],
    ["ketQuaCan lại bắt buộc", "nx.push({ ok: true, nhac: true, chu: \"Con thử viết rõ", "tot = false; nx.push({ ok: true, nhac: true, chu: \"Con thử viết rõ", "gộp bước vẫn đúng"],
    ["bỏ kiểm đáp số", "const dapDung = !!bang && !!mau && bangSht(bang, mau);", "const dapDung = true;", "đáp số sai"],
    ["cho phép chia cho 0", "if (y.t === 0n)", "if (y.t === 99n)", "chia cho 0"],
    ["viết hoa chỉ cần một câu", "dau.every((c)", "dau.some((c)", "viết hoa mọi câu"],
    ["bỏ kiểm dấu cuối câu", "const ok = /[.!?…][\"”']?$/.test(v);", "const ok = true;", "dấu cuối câu"],
    ["bỏ giới hạn dưới", "so >= cau.toiThieuTu &&", "", "quá ngắn"],
    ["bỏ giới hạn trên", "(!cau.toiDaTu || so <= cau.toiDaTu)", "true", "quá dài"],
    ["nhóm từ khoá: và thành hoặc", "tc.nhom.every((nhom)", "tc.nhom.some((nhom)", "mọi nhóm đều cần"],
    ["từ khoá: bỏ qua dấu thanh", "const ok = tc.nhom.every", "const khoDau = (s: string) => s.normalize(\"NFD\").replace(/[\\u0300-\\u036f]/g, \"\"); const ok = tc.nhom.every", "dấu thanh"],
    ["không chuẩn hoá Unicode", ".normalize(\"NFC\")", "", "Unicode NFD"],
    ["khớp một phần của từ", "chuan.includes(chuanVan(t))", "chuan.includes(chuanVan(t).trim())", "khớp theo từ"],
  ])("%s", async (ten, tim, thay, kiemPhaiHong) => {
    expect(nguon, `không còn thấy đoạn cần đổi: ${tim}`).toContain(tim);
    // đột biến "bỏ qua dấu thanh" phải làm hỏng thật: thay luôn phép so
    const ma = ten.includes("dấu thanh") ? nguon.replace(tim, thay).replace("chuan.includes(chuanVan(t))", "khoDau(chuan).includes(khoDau(chuanVan(t)))") : nguon.split(tim).join(thay);
    expect(ma).not.toBe(nguon);
    const hong = kiemHong(await nap(`dot-${++dem}`, ma));
    expect(hong, `đột biến “${ten}” không làm hỏng kiểm nào`).toContain(kiemPhaiHong);
  });
});

describe("dòng đổi đơn vị thời gian trong bài giải", () => {
  const cau = { id: "t", maBai: "T5-17", mau: "tuLuan", mucDo: 3, dang: "giai-toan", de: "Làm một vòng hoa hết 2 phút 15 giây. Làm 3 vòng hết bao nhiêu giây?", dapAn: "405", donVi: "giây", giaiThich: ["a", "b"], trangThai: "cho-duyet" } as never;
  const cham1 = (d: string) => chamGiaiToan(cau, [d, "135 × 3 = 405", "405"]).dung;
  it.each(["2 phút 15 giây = 135 giây", "135 giây = 2 phút 15 giây", "2 × 60 + 15 = 135", "2 phút = 120 giây"])("nhận %s", (d) => expect(cham1(d)).toBe(true));
  it.each(["2 phút 15 giây = 215 giây", "2 phút 15 giây = 125 giây", "2 phút = 2 giây", "2 giờ 15 phút = 135 giây"])("không nhận %s", (d) => expect(cham1(d)).toBe(false));
});
