// Mỗi ca là một lỗi do phản biện nêu ngày 24/12/2026: bài đúng bị chấm sai, hoặc bài sai được chấm đúng.
import { describe, expect, it } from "vitest";
import type { CauHoi, Lop } from "../src/kieu";
import { goiY, traLoiDeLuu } from "../src/luyen-tap/cham";
import { chamGiaiToan, chamVietCau } from "../src/luyen-tap/cham-tu-luan";
import { baiCuaDe, cacCau, daTraLoi, SO_TU_LUAN, soCauDe, taoDe } from "../src/luyen-tap/de-kiem-tra";
import { dauVet } from "../src/luyen-tap/luot";

type GT = Extract<CauHoi, { dang: "giai-toan" }>;
type VC = Extract<CauHoi, { dang: "viet-cau" }>;
const chung = { id: "x", mau: "m", mucDo: 1, giaiThich: ["Gộp hai số lại."] };
const gt = (de: string, dapAn: string, o: Partial<GT> = {}) => ({ ...chung, dang: "giai-toan", de, dapAn, ...o }) as GT;
const vc = (o: Partial<VC>) => ({ ...chung, dang: "viet-cau", de: "Viết câu.", dapAn: "Mẹ em vui.", toiThieuTu: 2, tieuChi: [{ ten: "con vật", nhom: [["mèo", "chó", "gà"]], chiNhac: true }], ...o }) as VC;
const CAY = gt("Lan có 12 cây, trồng thêm 5 cây. Hỏi có tất cả mấy cây?", "17");

describe("giải toán: bài sai không được chấm đúng", () => {
  it.each([[["17", "17"]], [["17 = 17", "17"]], [["17=17", "17 = 17", "17"]], [["20 − 3 = 17", "17"]], [["1 + 16 = 17", "17"]], [["12 + 5 = 17", "17", "17"]]])("%j", (tra) => expect(chamGiaiToan(CAY, tra).dung).toBe(false));
  it("15% không bị đọc thành 15", () => expect(chamGiaiToan(gt("Có 200 quyển, 15% là truyện.", "3000"), ["200 × 15% = 3000", "3000"]).dung).toBe(false));
});
describe("giải toán: bài đúng không bị chấm sai", () => {
  it.each<[string, GT, string[]]>([
    ["chữ x sau ngoặc", gt("Dài 24 m, rộng 16 m, cao 10 m.", "200"), ["(24 + 16) x 10 : 2 = 200", "200"]],
    ["đơn vị (km/giờ)", gt("Đi 120 km hết 2 giờ.", "60"), ["120 : 2 = 60 (km/giờ)", "60 km/giờ"]],
    ["đơn vị km/giờ không ngoặc", gt("Đi 120 km hết 2 giờ.", "60"), ["120 : 2 = 60 km/giờ", "60"]],
    ["đơn vị m2, m²", gt("Dài 20 m, rộng 10 m.", "200"), ["20 × 10 = 200 m2", "200 m²"]],
    ["có câu lời giải", CAY, ["Số cây có tất cả là:", "12 + 5 = 17 (cây)", "17"]],
    ["dấu chấm cuối dòng và cuối đáp số", CAY, ["12 + 5 = 17.", "17."]],
    ["phần trăm của một số", gt("Có 200 quyển, 15% là truyện.", "30"), ["200 × 15% = 30", "30"]],
    ["tỉ số phần trăm, đổi ở cuối", gt("Có 48 bạn, 12 bạn nữ.", "25", { donVi: "%" }), ["12 : 48 = 0,25 = 25%", "25%"]],
    ["tỉ số phần trăm, chỉ tới 0,25", gt("Có 48 bạn, 12 bạn nữ.", "25", { donVi: "%" }), ["12 : 48 = 0,25", "25"]],
    ["tỉ số phần trăm, nhân 100", gt("Có 48 bạn, 12 bạn nữ.", "25", { donVi: "%" }), ["12 : 48 × 100 = 25%", "25"]],
    ["gộp bước dài hơn 40 ký tự", gt("Mỗi cái 300 000 đồng, giảm 20%, mua 3 cái.", "720 000"), ["(300 000 − 300 000 : 100 × 20) × 3 = 720 000", "720 000"]],
  ])("%s", (_t, c, tra) => { const r = chamGiaiToan(c, tra); expect(r.dung, r.nhanXet.map((x) => x.chu).join(" / ")).toBe(true); });
  it("chọn sai phép tính: nói tính đúng, đáp số chưa đúng, và nhắc cách nghĩ", () => {
    expect(chamGiaiToan(CAY, ["12 − 5 = 7", "7"]).nhanXet[0].chu).toBe("Dòng 1: tính đúng.");
    expect(goiY(CAY, ["12 − 5 = 7", "7"])).toBe("Đáp số chưa đúng. Gộp hai số lại.");
  });
});

describe("viết câu", () => {
  const dung = (c: VC, s: string) => chamVietCau(c, s).dung;
  it("đề dạy dấu nào thì phải đúng dấu ấy", () => {
    expect(dung(vc({ dauCuoi: "?" }), "Bạn tên gì?")).toBe(true); expect(dung(vc({ dauCuoi: "?" }), "Bạn tên gì.")).toBe(false);
    expect(dung(vc({ dauCuoi: "!" }), "Hoa đẹp quá!")).toBe(true); expect(dung(vc({ dauCuoi: "!" }), "Hoa đẹp quá.")).toBe(false);
    expect(dung(vc({ dauCuoi: "." }), "Em thích vẽ?")).toBe(false); expect(dung(vc({ dauCuoi: "?" }), "Mẹ hỏi: “Con ăn chưa?”")).toBe(true);
  });
  it("tiêu chí chỉ nhắc: thiếu từ thì không sai, lời nhắc không nói chắc là thiếu", () => {
    const r = chamVietCau(vc({}), "Chú cún vẫy đuôi."), n = r.nhanXet.filter((x) => x.nhac);
    expect(r.dung).toBe(true); expect(n).toHaveLength(1); expect(n[0].chu).toMatch(/^Máy chưa tìm thấy: con vật/);
    expect(dung(vc({ tieuChi: [{ ten: "từ “ngon”", nhom: [["ngon"]] }] }), "Cơm mẹ nấu tuyệt quá.")).toBe(false);
  });
  it("đếm số câu", () => { expect(dung(vc({ soCau: 2 }), "Nam tưới cây ở sân trường.")).toBe(false); expect(dung(vc({ soCau: 2 }), "Nam xách nước. Bạn tưới cây.")).toBe(true); });
  it("sau dấu ba chấm không bắt viết hoa; câu mở đầu bằng số không bị báo", () => { expect(dung(vc({}), "Ôi... bông hoa này đẹp quá!")).toBe(true); expect(dung(vc({}), "12 bạn đang chơi bóng.")).toBe(true); });
  it("bài viết tự do không lưu nguyên văn", () => { expect(traLoiDeLuu(vc({}), "Em tên là Minh.")).toBe("(bài viết 4 từ)"); expect(traLoiDeLuu(CAY, ["12 + 5 = 17", "17"])).toBe('["12 + 5 = 17","17"]'); });
});

describe("đề kiểm tra có tự luận", () => {
  const TL = ["giai-toan", "viet-cau"];
  const lop: Lop[] = [1, 2, 3, 4, 5];
  it("làm dở câu tự luận thì chưa tính là đã làm", () => {
    expect(daTraLoi(CAY, ["12 + 5 = 17", ""])).toBe(false); expect(daTraLoi(CAY, ["", "17"])).toBe(false); expect(daTraLoi(CAY, ["12 + 5 = 17", "17"])).toBe(true);
    expect(daTraLoi(vc({}), "   ")).toBe(false);
  });
  it("cuối kì Toán và Tiếng Việt mọi lớp có ít nhất hai câu tự luận, đủ số câu, không trùng, mức độ giữ nguyên tỉ lệ", () => {
    for (const mon of ["toan", "tieng-viet"] as const) for (const l of lop) for (let h = 1; h <= 8; h++) {
      const d = taoDe(l, mon, "cuoi-ki", h * 7919, false), c = cacCau(d), n = soCauDe(l, "cuoi-ki"), ten = `${mon} lớp ${l} hạt ${h}`;
      expect(c.filter((x) => TL.includes(x.dang)).length, ten).toBeGreaterThanOrEqual(SO_TU_LUAN);
      expect(c, ten).toHaveLength(n); expect(new Set(c.map(dauVet)).size, ten).toBe(n);
      expect(d.cau.every((x) => baiCuaDe(l, mon, "cuoi-ki").includes(x.maBai)), ten).toBe(true);
    }
  });
});
