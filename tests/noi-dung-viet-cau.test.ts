/** Máy kiểm tra nội dung phải kêu khi câu viết câu sai. Toàn bộ dữ liệu ở đây là giả. */
import { describe, expect, it, vi } from "vitest";
import { kiemTraNoiDung, loiVietCau, type TepNoiDung } from "../scripts/kiem-tra-noi-dung";

vi.mock("../src/noi-dung", () => ({ DS_BAI: [], DS_BAI_TV: [], CAU_TV: [] }));

type Vat = Record<string, any>;
const MA = [{ ma: "V2-06", ten: "Viết" }];
const bai = (ma: string): Vat => ({
  ma, lop: Number(ma[1]), mon: "Tiếng Việt", chuDe: "Chủ đề", ten: "Tên bài", mucTieu: ["Mục tiêu"], baiTruoc: [],
  baiGiang: [1, 2, 3].map((i) => ({ tieuDe: `Bước ${i}`, chu: "Chữ giảng." })), trangThai: "cho-duyet",
  vietVan: { deBai: "Đề", danY: ["1", "2", "3"], goiY: ["1", "2", "3"], tuKiemTra: ["1", "2", "3", "4", "5", "6"] },
});
const cauHoi = (ma: string): Vat[] => ([[1, 5], [2, 7], [3, 4]] as const).flatMap(([mucDo, n]) =>
  Array.from({ length: n }, (_, i) => ({
    id: `${ma}-${mucDo}-${i}`, maBai: ma, mucDo, mau: `m${mucDo}`, dang: "chon", de: `Đề ${mucDo}-${i} của ${ma}`,
    luaChon: ["a", "b", "c"], dapAn: ["a", "b", "c"][i % 3], giaiThich: ["Một.", "Hai."], trangThai: "cho-duyet",
  })));
const vietCau = (them: Vat = {}): Vat => ({
  id: "V2-06-vc1", maBai: "V2-06", mucDo: 2, mau: "vc", dang: "viet-cau", de: "Viết một câu về mẹ của em.", dapAn: "Mẹ em hôm nay rất vui.",
  toiThieuTu: 5, toiDaTu: 12, giaiThich: ["Con kể về mẹ.", "Nhớ viết hoa và đặt dấu chấm."], trangThai: "cho-duyet",
  tieuChi: [{ ten: "người thân", nhom: [["mẹ", "bà", "ba"]] }, { ten: "cảm xúc vui", nhom: [["vui", "hạnh phúc", "vui vẻ"]] }], ...them,
});
/** Luật cũ của máy: mỗi mẫu ở mỗi mức cần ít nhất 2 câu. Câu thứ hai khác đề, cùng luật. */
const cap = (them: Vat = {}): Vat[] => [vietCau(them), vietCau({ ...them, id: "V2-06-vc2", de: "Viết một câu về bà của em.", dapAn: "Bà em hôm nay rất vui.", ...(them.id ? { id: "V2-06-vc2" } : {}) })];
const chay = (them: Vat[] = []) => {
  const d = { bai: [bai("V2-06")], baiDoc: [] as Vat[], cauHoi: [...cauHoi("V2-06"), ...them] };
  const tep: TepNoiDung[] = [{ lop: 2, duLieu: d }];
  return kiemTraNoiDung(tep, MA).loi.map((x) => `${x.ma}: ${x.loi}`).join("\n");
};

describe("máy kiểm tra nội dung với câu viết câu", () => {
  it("không có câu viết câu nào thì không phải lỗi", () => { expect(chay()).toBe(""); });
  it("câu tốt thì không báo lỗi", () => { expect(chay(cap())).toBe(""); });
  it("câu mẫu tự chấm sai: thiếu viết hoa, thiếu từ khoá, thiếu dấu câu, quá ngắn", () => {
    expect(chay([vietCau({ dapAn: "mẹ em hôm nay rất vui." })])).toContain("câu mẫu tự chấm vẫn sai");
    expect(chay([vietCau({ dapAn: "Hôm nay trời đẹp quá nhỉ." })])).toContain("người thân");
    expect(chay([vietCau({ dapAn: "Mẹ em hôm nay rất vui" })])).toContain("câu mẫu tự chấm vẫn sai");
  });
  it("toiThieuTu lớn hơn số từ của câu mẫu", () => { expect(chay([vietCau({ toiThieuTu: 9 })])).toContain("toiThieuTu 9 lớn hơn số từ của câu mẫu (6)"); });
  it("toiDaTu nhỏ hơn câu mẫu", () => { expect(chay([vietCau({ toiDaTu: 4, toiThieuTu: 3 })])).toContain("toiDaTu 4"); });
  it("tiêu chí quá hẹp: một nhóm chỉ hai từ khoá", () => {
    expect(chay([vietCau({ tieuChi: [{ ten: "người thân", nhom: [["mẹ", "bà"]] }, { ten: "vui", nhom: [["vui", "vui vẻ", "hạnh phúc"]] }] })])).toContain("chỉ có 2 từ khoá");
  });
  it("tiêu chí nhiều nhóm thì một từ mỗi nhóm cũng được", () => {
    expect(chay(cap({ tieuChi: [{ ten: "ai làm gì", nhom: [["mẹ", "bà"], ["vui"]] }] }))).toBe("");
  });
  it("từ khoá trùng trong nhóm", () => { expect(chay([vietCau({ tieuChi: [{ ten: "vui", nhom: [["vui", "Vui", "hạnh phúc"]] }] })])).toContain("trùng nhau"); });
  it("id trùng", () => { expect(chay([vietCau(), vietCau({ de: "Đề khác hẳn." })])).toContain("id câu trùng"); });
  it("thiếu tiêu chí là sai cấu trúc", () => { expect(chay([vietCau({ tieuChi: [] })])).toContain("sai cấu trúc"); });
  it("loiVietCau với dữ liệu hỏng không ném lỗi", () => { for (const x of [{}, { dang: "viet-cau" }, vietCau({ dapAn: "" })]) expect(() => loiVietCau(x)).not.toThrow(); });
});
