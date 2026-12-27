/** Máy kiểm tra Tiếng Anh chặng 5 (B4, C9c) phải kêu khi dữ liệu sai. Toàn bộ dữ liệu ở đây là giả. */
import { describe, expect, it, vi } from "vitest";
import { chuaDuyet, mucCanDuyet } from "../scripts/kiem-tra-duyet";
import { COT_THU_AM, docB4, kiemTraNoiDung, lapCsv, lapCsvThuAm, type TepNoiDung } from "../scripts/kiem-tra-noi-dung";

vi.mock("../src/noi-dung", () => ({ DS_BAI: [], DS_BAI_TV: [], CAU_TV: [] }));

type Vat = Record<string, any>;
const TU = ["cat", "dog", "bird", "fish", "duck", "cow", "pig", "horse", "sheep", "goat", "monkey", "rabbit", "chicken", "elephant", "ball",
  "doll", "car", "kite", "robot", "train", "plane"];
const bai = (ma: string, soTu: number): Vat => ({
  ma, lop: Number(ma[1]), mon: "Tiếng Anh", chuDe: "Animals", ten: "Con vật", mucTieu: ["Biết tên con vật"], baiTruoc: [],
  baiGiang: [1, 2, 3].map((i) => ({ tieuDe: `Bước ${i}`, chu: "Chữ giảng." })),
  tiengAnh: { tu: TU.slice(0, soTu).map((en) => ({ en, vi: `nghĩa ${en}`, tranh: en })), mau: [{ en: "It's a cat.", vi: "Đó là con mèo." }] },
  trangThai: "cho-duyet",
});
/** 14 câu: 4 nghe chọn hình, 10 nhìn hình chọn từ; mức 5/5/4 */
const cauHoi = (ma: string): Vat[] => Array.from({ length: 14 }, (_, i) => {
  const chung = {
    id: `${ma}-${i}`, maBai: ma, mucDo: i < 5 ? 1 : i < 10 ? 2 : 3, mau: i < 4 ? "nghe" : "nhin",
    dang: "chon", luaChon: ["cat", "dog"], dapAn: i % 2 ? "cat" : "dog", giaiThich: ["Một.", "Hai."], trangThai: "cho-duyet",
  };
  return i < 4
    ? { ...chung, de: "Nghe rồi chọn hình.", doc: { loi: `It is pet number ${i} of ${ma}.`, ngonNgu: "en-GB" }, hinhLuaChon: { cat: "cat", dog: "dog" } }
    : { ...chung, de: `Đây là con gì? (${i} của ${ma})`, hinh: { loai: "tranh", ma: "cat" } };
});
function duLieu(ma = "A1-01", soTu = 5) {
  const lop = Number(ma[1]), ds = cauHoi(ma);
  const baiDoc = lop >= 4 ? [{ id: `d-${ma}`, tieuDe: "My pet", chu: "word ".repeat(40) }] : [];
  if (lop >= 4) ds[13].baiDoc = `d-${ma}`;
  return { bai: [bai(ma, soTu)], baiDoc, cauHoi: ds };
}
type DuLieu = ReturnType<typeof duLieu>;
const tep = (d: DuLieu, ma = d.bai[0].ma as string): TepNoiDung[] => [{ mon: "A", lop: Number(ma[1]), duLieu: d }];
const chay = (ma: string, soTu: number, pha: (d: DuLieu) => void = () => {}) => {
  const d = duLieu(ma, soTu);
  pha(d);
  return kiemTraNoiDung(tep(d, ma), [{ ma, ten: "x" }]);
};
const loi = (ma: string, soTu: number, pha: (d: DuLieu) => void = () => {}) => chay(ma, soTu, pha).loi.map((x) => `${x.ma}: ${x.loi}`);

describe("danh sách mã Tiếng Anh", () => {
  // Ngày 26/12/2026 chủ dự án yêu cầu thêm bài: B4 nay có 12 chủ đề mỗi lớp (trước là 8)
  it("đủ 70 mã: mỗi lớp 12 chủ đề và 2 bài ôn", () => {
    expect(docB4().map((x) => x.ma)).toEqual([1, 2, 3, 4, 5].flatMap((l) => [...Array.from({ length: 12 }, (_, i) => `A${l}-${String(i + 1).padStart(2, "0")}`), `A${l}-O1`, `A${l}-O2`]));
  });
  it("chưa soạn gì thì bảng vẫn đủ 70 dòng và mỗi mã đều bị kêu thiếu", () => {
    const kq = kiemTraNoiDung([], docB4());
    expect(kq.bang).toHaveLength(70);
    expect(kq.loi.filter((x) => x.loi === "thiếu bài giảng")).toHaveLength(70);
  });
});

describe("dữ liệu đúng", () => {
  it.each([["A1-01", 5], ["A2-01", 6], ["A3-01", 6], ["A3-02", 8], ["A4-01", 8], ["A5-01", 10], ["A1-O1", 14], ["A5-O2", 14]] as const)("%s với %i từ: không lỗi", (ma, n) => {
    expect(loi(ma, n)).toEqual([]);
  });
  it("bài ôn lớp 4–5 không bắt buộc có đoạn đọc", () => {
    expect(loi("A4-O1", 8, (d) => { delete d.cauHoi[13].baiDoc; d.baiDoc = []; })).toEqual([]);
  });
});

describe("số từ mỗi lớp", () => {
  it.each([["A1-01", 4], ["A1-01", 7], ["A2-01", 7], ["A3-01", 5], ["A3-01", 9], ["A4-01", 7], ["A5-01", 11], ["A1-O1", 15], ["A3-O1", 5]] as const)("%s có %i từ thì kêu", (ma, n) => {
    expect(loi(ma, n).join("\n")).toMatch(new RegExp(`${ma}: có ${n} từ mới`));
  });
});

// Bài số đếm dạy cả dãy số của chủ đề ở B4, nên không theo số từ của lớp
describe("số từ của bài số đếm", () => {
  it("đúng là hai bài có chủ đề Numbers ở B4", () => {
    expect(docB4().filter((x) => x.ten.startsWith("Numbers")).map((x) => [x.ma, x.ten])).toEqual([["A1-03", "Numbers 1–10"], ["A2-03", "Numbers 1–20"]]);
  });
  it.each([["A1-03", 10], ["A2-03", 5], ["A2-03", 20]] as const)("%s với %i từ: không lỗi", (ma, n) => {
    expect(loi(ma, n)).toEqual([]);
  });
  it.each([["A1-03", 6], ["A1-03", 9], ["A1-03", 11], ["A2-03", 4], ["A2-03", 21]] as const)("%s có %i từ thì kêu", (ma, n) => {
    expect(loi(ma, n).join("\n")).toMatch(new RegExp(`${ma}: có ${n} từ mới`));
  });
});

describe("dữ liệu sai thì kêu", () => {
  const nghe = (d: DuLieu) => d.cauHoi[0], nhin = (d: DuLieu) => d.cauHoi[5];
  const truong: [string, string, (d: DuLieu) => void, RegExp][] = [
    ["13 câu", "A1-01", (d) => { d.cauHoi.pop(); }, /chỉ có 13 câu, cần ít nhất 14/],
    ["3 câu nghe", "A1-01", (d) => { delete nghe(d).doc; }, /chỉ có 3 câu nghe/],
    ["8 câu không nghe", "A1-01", (d) => { d.cauHoi[4].doc = { loi: "x y", ngonNgu: "en-GB" }; d.cauHoi[5].doc = { loi: "z t", ngonNgu: "en-GB" }; }, /chỉ có 8 câu không nghe/],
    ["mức 3 chỉ 1 câu", "A1-01", (d) => { for (const c of d.cauHoi.slice(11)) c.mucDo = 2; }, /mức 3 có 1 câu, cần ít nhất 2/],
    ["mức 1 chỉ 3 câu", "A1-01", (d) => { d.cauHoi[0].mucDo = d.cauHoi[1].mucDo = 2; }, /mức 1 có 3 câu, cần ít nhất 4/],
    ["mức 2 chỉ 3 câu", "A1-01", (d) => { d.cauHoi[5].mucDo = d.cauHoi[6].mucDo = 1; }, /mức 2 có 3 câu, cần ít nhất 4/],
    ["mẫu một câu", "A1-01", (d) => { nhin(d).mau = "le"; }, /mẫu "le" chỉ có 1 câu/],
    ["câu trùng", "A1-01", (d) => { d.cauHoi[6] = { ...nhin(d), id: "khac" }; }, /câu trùng toàn bộ/],
    ["thiếu tiengAnh", "A3-01", (d) => { delete d.bai[0].tiengAnh; }, /thiếu tiengAnh/],
    ["từ lặp cho đủ số", "A1-01", (d) => { d.bai[0].tiengAnh.tu[1] = { ...d.bai[0].tiengAnh.tu[0] }; }, /từ mới bị lặp: cat/],
    ["lớp 1 từ thiếu tranh", "A1-01", (d) => { delete d.bai[0].tiengAnh.tu[0].tranh; }, /từ "cat" thiếu tranh/],
    ["lớp 2 từ thiếu tranh", "A2-01", (d) => { delete d.bai[0].tiengAnh.tu[0].tranh; }, /từ "cat" thiếu tranh/],
    ["mã tranh lạ ở từ", "A3-01", (d) => { d.bai[0].tiengAnh.tu[0].tranh = "tiger"; }, /TEN_TRANH: tiger/],
    ["mã tranh lạ ở hình", "A1-01", (d) => { nhin(d).hinh.ma = "tiger"; }, /TEN_TRANH: tiger/],
    ["mã tranh trùng tên thuộc tính có sẵn", "A1-01", (d) => { nhin(d).hinh.ma = "constructor"; }, /TEN_TRANH: constructor/],
    ["mã tranh lạ ở lựa chọn", "A1-01", (d) => { nghe(d).hinhLuaChon.dog = "tiger"; }, /TEN_TRANH: tiger/],
    ["mã tranh lạ ở bài giảng", "A1-01", (d) => { d.bai[0].baiGiang[0].hinh = { loai: "tranh", ma: "tiger" }; }, /bài giảng: mã tranh không có/],
    ["hinhLuaChon thiếu khoá", "A1-01", (d) => { delete nghe(d).hinhLuaChon.dog; }, /thiếu tranh cho lựa chọn: dog/],
    ["hai lựa chọn cùng tranh", "A1-01", (d) => { nghe(d).hinhLuaChon.dog = "cat"; }, /hai lựa chọn cùng một tranh: cat/],
    ["đề lộ lời nghe", "A1-01", (d) => { nghe(d).doc.loi = "A cat"; nghe(d).de = 'Nghe "a cat!" rồi chọn hình.'; }, /đề lộ lời câu nghe "A cat"/],
    ["đề lộ lời nghe dạng rút gọn", "A3-01", (d) => { nghe(d).doc.loi = "I'm Nam."; nghe(d).de = "Câu I am Nam nghĩa là gì?"; }, /đề lộ lời/],
    ["giọng Mỹ", "A1-01", (d) => { nghe(d).doc.ngonNgu = "en-US"; }, /giọng đọc là "en-US"/],
    ["giọng Việt đọc Tiếng Anh", "A3-01", (d) => { nghe(d).doc.ngonNgu = "vi-VN"; }, /giọng đọc là "vi-VN"/],
    ["lớp 1 dùng đúng/sai", "A1-01", (d) => { Object.assign(nhin(d), { dang: "dung-sai", dapAn: true }); }, /lớp 1 chỉ dùng/],
    ["lớp 2 dùng điền từ", "A2-01", (d) => { Object.assign(nhin(d), { dang: "dien-tu", dapAn: "cat" }); }, /lớp 2 chỉ dùng/],
    ["lớp 2 dùng sắp xếp", "A2-01", (d) => { Object.assign(nhin(d), { dang: "sap-xep", luaChon: ["a", "b", "c"], dapAn: ["c", "b", "a"] }); }, /lớp 2 chỉ dùng/],
    ["lớp 1 chọn chữ không có hình", "A1-01", (d) => { delete nhin(d).hinh; }, /lớp 1 chỉ dùng/],
    ["lớp 1 nghe mà lựa chọn không có hình", "A1-01", (d) => { delete nghe(d).hinhLuaChon; }, /lớp 1 chỉ dùng/],
    ["lớp 1 nối từ với nghĩa", "A1-01", (d) => { Object.assign(nhin(d), { dang: "noi", hinh: undefined, veTrai: ["cat", "dog"], luaChon: ["mèo", "chó"], dapAn: ["mèo", "chó"] }); }, /lớp 1 chỉ dùng/],
    ["lớp 4 không có đoạn đọc", "A4-01", (d) => { delete d.cauHoi[13].baiDoc; d.baiDoc = []; }, /lớp 4 thiếu đoạn đọc/],
    ["đoạn đọc 29 từ", "A4-01", (d) => { d.baiDoc[0].chu = "word ".repeat(29); }, /dài 29 từ, cần 30–80/],
    ["đoạn đọc 81 từ", "A5-01", (d) => { d.baiDoc[0].chu = "word ".repeat(81); }, /dài 81 từ, cần 30–80/],
  ];
  it.each(truong)("%s", (_, ma, pha, mong) => {
    const n = { 1: 5, 2: 5, 3: 6, 4: 8, 5: 8 }[Number(ma[1]) as 1];
    expect(loi(ma, n, pha).join("\n")).toMatch(mong);
  });
  it("đoạn đọc đúng 30 và 80 từ thì không kêu", () => {
    for (const n of [30, 80]) expect(loi("A4-01", 8, (d) => { d.baiDoc[0].chu = "word ".repeat(n); })).toEqual([]);
  });
});

describe("can-thu-am.csv", () => {
  const dong = (d: DuLieu) => lapCsvThuAm(tep(d)).replace("\uFEFF", "").trimEnd().split("\r\n");
  it("đúng cột, có từ, mẫu câu, lời câu nghe", () => {
    const ds = dong(duLieu());
    expect(ds[0]).toBe(COT_THU_AM.map((x) => `"${x}"`).join(","));
    expect(ds).toContain('"A1-01","từ","cat","en-GB"');
    expect(ds).toContain('"A1-01","mẫu câu","It\'s a cat.","en-GB"');
    expect(ds).toContain('"A1-01","câu nghe","It is pet number 0 of A1-01.","en-GB"');
    expect(ds).toHaveLength(1 + 5 + 1 + 4);
  });
  it("không có dòng trùng, kể cả khác hoa thường và khoảng trắng", () => {
    const d = duLieu();
    d.cauHoi[1].doc.loi = d.cauHoi[0].doc.loi;
    d.cauHoi[2].doc.loi = ` ${d.cauHoi[0].doc.loi.toUpperCase()}  `;
    const ds = dong(d);
    expect(ds.filter((x) => x.includes('"câu nghe"'))).toHaveLength(2);
    expect(new Set(ds.map((x) => x.toLowerCase())).size).toBe(ds.length);
  });
});

describe("giáo viên thấy trường mới trước khi duyệt", () => {
  it("duyet-noi-dung.csv có lời máy đọc, từ và mẫu câu, tranh của lựa chọn, đáp án cũng nhận", () => {
    const d = duLieu("A3-01", 6);
    Object.assign(d.cauHoi[5], { dang: "dien-tu", dapAn: "cat", chapNhan: ["kitty"] });
    const csv = lapCsv(tep(d));
    expect(csv).toContain("[Máy đọc en-GB] It is pet number 0 of A3-01.");
    expect(csv).toContain("fish = nghĩa fish [tranh fish: con cá]");
    expect(csv).toContain("It's a cat. = Đó là con mèo.");
    expect(csv).toContain("cat [tranh cat: con mèo]");
    expect(csv).toContain("cũng nhận: kitty");
  });
  it("cổng phát hành chặn bài và câu chưa duyệt, liệt kê kèm doc.loi, tiengAnh, hinhLuaChon", () => {
    const con = chuaDuyet(mucCanDuyet([], [], tep(duLieu()))).filter((x) => x.ma === "A1-01").map((x) => x.ten);
    expect(con).toHaveLength(15);
    expect(con[0]).toContain("tiengAnh: 5 từ, 1 mẫu câu");
    expect(con[1]).toContain("doc.loi: It is pet number 0 of A1-01.");
    expect(con[1]).toContain("hinhLuaChon: cat → cat; dog → dog");
  });
});
