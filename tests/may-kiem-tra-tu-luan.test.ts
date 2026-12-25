// Máy kiểm tra Toán với dạng giai-toan: cố ý làm hỏng câu rồi xem máy có báo đúng loại lỗi không.
// Câu viết tay; mẫu "gt" được gắn tạm vào bảng lời giải của T2-11 (lời giải chỉ đọc đề, không đọc đáp án).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { dongMauGiaiToan, kiemGiaiToan, kiemTraCau, LOI_GIAI } from "../scripts/kiem-tra/kiem-cau";
import { so } from "../scripts/kiem-tra/loi-giai";
import type { CauHoi } from "../src/kieu";

type Tho = Record<string, unknown>;
const chung = { mucDo: 1, trangThai: "cho-duyet" };
const tot: Tho = {
  ...chung, id: "gt1", maBai: "T2-11", mau: "gt", dang: "giai-toan", de: "Lan có 12 cây, mua thêm 5 cây. Lan có tất cả bao nhiêu cây?",
  dapAn: "17", donVi: "cây", giaiThich: ["Lan có 12 cây, mua thêm 5 cây.", "Ta tính: 12 + 5 = 17.", "Lan có tất cả 17 cây."],
};
const loi = (doi: Tho = {}) => kiemTraCau({ ...tot, ...doi }).join("\n");

let cu: unknown;
beforeAll(() => { cu = LOI_GIAI["T2-11"].gt; LOI_GIAI["T2-11"].gt = (d, t) => { const [a, b] = so(d, 2); return t`${a} + ${b}`; }; });
afterAll(() => { if (cu === undefined) delete LOI_GIAI["T2-11"].gt; else LOI_GIAI["T2-11"].gt = cu as never; });

describe("dongMauGiaiToan: rút dòng phép tính từ lời giải thích", () => {
  it.each<[string[], string[]]>([
    [["Ta tính: 12 + 5 = 17."], ["12 + 5 = 17"]],
    [["Bước 1: 12 + 5 = 17.", "Bước 2: 17 − 3 = 14."], ["12 + 5 = 17", "17 − 3 = 14"]],
    [["12 000 : 4 = 3 000 (đồng)."], ["12 000 : 4 = 3 000"]],
    [["Tính (3 + 4) × 2 = 14 rồi nhân."], ["(3 + 4) × 2 = 14"]],
    [["Lan có 12 cây.", "Mua thêm 5 cây."], []],
    [["Chia cho 7: 14 : 7 = 2"], ["14 : 7 = 2"]],
    [["1,5 + 2 = 3,5."], ["1,5 + 2 = 3,5"]],
  ])("%j", (gt, ra) => expect(dongMauGiaiToan(gt)).toEqual(ra));
});

describe("câu giai-toan tốt thì máy không kêu", () => {
  it("câu một bước", () => expect(kiemTraCau(tot)).toEqual([]));
  it("có ketQuaCan nằm trong lời giải mẫu", () => expect(loi({ ketQuaCan: ["17"] })).toBe(""));
});

describe("máy bắt lỗi câu giai-toan", () => {
  it("đáp số ghi sai so với phép giải của mẫu", () => { expect(loi({ dapAn: "18", giaiThich: ["Cộng hai số.", "Ta tính: 12 + 5 = 18."] })).toContain("SAI ĐÁP ÁN"); });
  it("đề đổi số mà đáp số không đổi", () => { expect(loi({ de: "Lan có 13 cây, mua thêm 5 cây. Lan có tất cả bao nhiêu cây?" })).toContain("SAI ĐÁP ÁN"); });
  it("mẫu chưa có lời giải riêng thì báo không đọc được, không bỏ qua", () => { expect(loi({ mau: "chuaCoLoiGiai" })).toContain("KHÔNG ĐỌC ĐƯỢC"); });
  it("giải thích không có dòng phép tính nào", () => { expect(loi({ giaiThich: ["Lan có 12 cây.", "Mua thêm 5 cây, cộng lại."] })).toContain("không có dòng phép tính"); });
  it("giải thích có đẳng thức sai số học", () => { expect(loi({ giaiThich: ["Ta tính: 12 + 5 = 18.", "Vậy là 17."] })).toMatch(/sai số học|đẳng thức sai/); });
  it("dòng mẫu chia cho 0 thì không đọc được", () => { expect(loi({ giaiThich: ["Ta tính: 5 : 0 = 5.", "12 + 5 = 17"] })).toContain("không đọc được"); });
  it("ketQuaCan không có ở dòng mẫu nào", () => { expect(loi({ ketQuaCan: ["20"] })).toContain("ketQuaCan"); });
  it("ketQuaCan không phải số", () => { expect(loi({ ketQuaCan: ["mười bảy"] })).toContain("ketQuaCan"); });
  it("đơn vị không có trong đề", () => { expect(loi({ donVi: "quyển" })).toContain("đơn vị"); });
  it("sai cấu trúc: thiếu đáp án", () => { expect(loi({ dapAn: undefined })).toContain("sai cấu trúc"); });
  it("vượt phạm vi lớp 2: số trên 1 000", () => { expect(loi({ de: "Lan có 1 200 cây, mua thêm 500 cây. Lan có tất cả bao nhiêu cây?", dapAn: "1 700", giaiThich: ["Cộng hai số.", "Ta tính: 1 200 + 500 = 1 700."] })).toContain("VƯỢT PHẠM VI"); });
  it("viết số sai kiểu Việt Nam trong lời giải thích", () => { expect(loi({ giaiThich: ["Ta tính: 12 x 5 = 60", "12 + 5 = 17"] })).toContain("chữ x thay dấu ×"); });
});

describe("kiemGiaiToan riêng lẻ", () => {
  const c = (them: Tho = {}) => ({ ...tot, ...them }) as CauHoi;
  it("câu không phải giai-toan thì bỏ qua", () => expect(kiemGiaiToan({ ...tot, dang: "dien-so" } as unknown as CauHoi)).toEqual([]));
  it("câu tốt: không lỗi", () => expect(kiemGiaiToan(c())).toEqual([]));
  it("lời giải mẫu hai bước vẫn tự đạt với ketQuaCan ở bước giữa", () => {
    expect(kiemGiaiToan(c({ dapAn: "14", ketQuaCan: ["17"], giaiThich: ["12 + 5 = 17.", "17 − 3 = 14."] }))).toEqual([]);
    expect(kiemGiaiToan(c({ dapAn: "14", ketQuaCan: ["9"], giaiThich: ["12 + 5 = 17.", "17 − 3 = 14."] })).join()).toContain("ketQuaCan");
  });
  it("dòng mẫu đúng mà kết quả cuối khác đáp số: mẫu tự chấm sai", () => { expect(kiemGiaiToan(c({ dapAn: "15", giaiThich: ["12 + 5 = 17."] })).join()).toContain("tự chấm vẫn SAI"); });
  it("đáp số thập phân", () => { expect(kiemGiaiToan(c({ de: "Sợi dây dài 1,5 m, nối thêm 2 m. Sợi dây dài bao nhiêu mét?", dapAn: "3,5", giaiThich: ["1,5 + 2 = 3,5."] }))).toEqual([]); });
});
