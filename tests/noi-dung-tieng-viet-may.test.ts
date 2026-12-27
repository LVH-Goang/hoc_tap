/** Máy kiểm tra nội dung phải kêu khi dữ liệu sai. Toàn bộ dữ liệu ở đây là giả. */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { chuaDuyet, mucCanDuyet } from "../scripts/kiem-tra-duyet";
import { COT_CSV, demTieng, docB2, docB3, docB4, docBaiMau, docTep, kiemTraNoiDung, lapCsv, type TepNoiDung } from "../scripts/kiem-tra-noi-dung";

vi.mock("../src/noi-dung", () => ({ DS_BAI: [], DS_BAI_TV: [], CAU_TV: [] }));

type Vat = Record<string, any>;
const MA = [{ ma: "V1-05", ten: "Đọc hiểu" }, { ma: "V2-06", ten: "Viết" }];
const bai = (ma: string, them: Vat = {}): Vat => ({
  ma, lop: Number(ma[1]), mon: "Tiếng Việt", chuDe: "Chủ đề", ten: "Tên bài", mucTieu: ["Mục tiêu"], baiTruoc: [],
  baiGiang: [1, 2, 3].map((i) => ({ tieuDe: `Bước ${i}`, chu: "Chữ giảng." })), trangThai: "cho-duyet", ...them,
});
const cauHoi = (ma: string, them: Vat = {}): Vat[] => ([[1, 5], [2, 7], [3, 4]] as const).flatMap(([mucDo, n]) =>
  Array.from({ length: n }, (_, i) => ({
    id: `${ma}-${mucDo}-${i}`, maBai: ma, mucDo, mau: `m${mucDo}`, dang: "chon", de: `Đề ${mucDo}-${i} của ${ma}`,
    luaChon: ["a", "b", "c"], dapAn: ["a", "b", "c"][i % 3], giaiThich: ["Một.", "Hai."], trangThai: "cho-duyet", ...them,
  })));
const VIET_VAN = { deBai: "Đề", danY: ["1", "2", "3"], goiY: ["1", "2", "3"], tuKiemTra: ["1", "2", "3", "4", "5", "6"] };

function duLieuTot() {
  return {
    l1: { bai: [bai("V1-05")], baiDoc: [{ id: "d1", tieuDe: "Con mèo", chu: "tiếng ".repeat(40) }], cauHoi: cauHoi("V1-05", { baiDoc: "d1" }) },
    l2: { bai: [bai("V2-06", { vietVan: structuredClone(VIET_VAN) })], baiDoc: [] as Vat[], cauHoi: cauHoi("V2-06") },
  };
}
type DuLieu = ReturnType<typeof duLieuTot>;
const tep = (d: DuLieu): TepNoiDung[] => [{ lop: 1, duLieu: d.l1 }, { lop: 2, duLieu: d.l2 }];
const chay = (pha: (d: DuLieu) => void = () => {}) => { const d = duLieuTot(); pha(d); return kiemTraNoiDung(tep(d), MA); };
const loiCua = (pha: (d: DuLieu) => void) => chay(pha).loi.map((x) => `${x.ma}: ${x.loi}`).join("\n");
/** Câu thứ i của bài V2-06 */
const c = (d: DuLieu, i = 0) => d.l2.cauHoi[i];

describe("danh sách mã lấy từ tài liệu", () => {
  // Ngày 26/12/2026 chủ dự án yêu cầu thêm bài: B2b thêm bài 13–18 mỗi lớp
  it("B2 và B2b đủ mã, mỗi lớp 18, đánh số liền từ 01", () => {
    const ds = docB2();
    expect(ds.map((x) => x.ma)).toEqual([1, 2, 3, 4, 5].flatMap((l) => Array.from({ length: 18 }, (_, i) => `V${l}-${String(i + 1).padStart(2, "0")}`)));
  });
});

describe("dữ liệu đúng", () => {
  it("không báo lỗi, bảng đủ hai mã", () => {
    const kq = chay();
    expect(kq.loi).toEqual([]);
    expect(kq.bang.map((d) => [d.ma, d.soCau, d.muc, d.soLoi])).toEqual([["V1-05", 16, [5, 7, 4], 0], ["V2-06", 16, [5, 7, 4], 0]]);
  });
});

// Bản trước chốt "mọi trạng thái khác cho-duyet là lỗi". Sai với tài liệu C4: người duyệt được đổi sang "da-duyet",
// và duyệt đúng quy trình thì máy kiểm tra cấu trúc không được hỏng.
describe("nội dung đã duyệt", () => {
  it("chưa duyệt gì thì đếm 0", () => expect(chay().duyet).toEqual({ bai: 0, tongBai: 2, cau: 0, tongCau: 32 }));
  it("duyệt một phần: không phải lỗi, đếm đúng số đã duyệt", () => {
    const kq = chay((d) => { d.l2.bai[0].trangThai = "da-duyet"; c(d).trangThai = c(d, 1).trangThai = d.l1.cauHoi[0].trangThai = "da-duyet"; });
    expect(kq.loi).toEqual([]);
    expect(kq.duyet).toEqual({ bai: 1, tongBai: 2, cau: 3, tongCau: 32 });
  });
  it("CSV hiện trạng thái của từng bài giảng, bài viết văn và câu hỏi", () => {
    const d = duLieuTot();
    d.l2.bai[0].trangThai = c(d).trangThai = "da-duyet";
    const dong = lapCsv(tep(d)).trimEnd().split("\r\n");
    const cot = COT_CSV.indexOf("Trạng thái");
    const tt = (loai: string, ma: string) => dong.filter((x) => x.startsWith(`"${loai}"`) && x.includes(`"${ma}"`)).map((x) => x.split('","')[cot]);
    expect(tt("Bài giảng", "V2-06")).toEqual(["da-duyet", "da-duyet", "da-duyet"]);
    expect(tt("Viết văn", "V2-06")).toEqual(["da-duyet"]);
    expect(tt("Bài giảng", "V1-05")).toEqual(["cho-duyet", "cho-duyet", "cho-duyet"]);
    expect(tt("Câu hỏi", "V2-06").filter((x) => x === "da-duyet")).toHaveLength(1);
    expect(tt("Câu hỏi", "V2-06").filter((x) => x === "cho-duyet")).toHaveLength(15);
  });
});

// Bản trước chốt "docTep chỉ đọc năm file Tiếng Việt". Từ chặng 3 máy phải kiểm cả bài mẫu môn khác,
// nên nay đọc đủ các môn ở B3; file ngoài danh sách vẫn không được đụng tới.
describe("đọc file trong thư mục nội dung", () => {
  const rong = { bai: [], baiDoc: [], cauHoi: [] };
  const trongThuMuc = (ghi: (thuMuc: string) => void, xet: (ds: TepNoiDung[]) => void) => {
    const thuMuc = mkdtempSync(join(tmpdir(), "nd-"));
    try { ghi(thuMuc); xet(docTep(thuMuc)); } finally { rmSync(thuMuc, { recursive: true, force: true }); }
  };
  const tenTep = ["tieng-viet-lop-1", "tieng-viet-lop-2", "tieng-viet-lop-3", "tieng-viet-lop-4", "tieng-viet-lop-5",
    "tieng-anh-lop-1", "tieng-anh-lop-2", "tieng-anh-lop-3", "tieng-anh-lop-4", "tieng-anh-lop-5",
    "tu-nhien-xa-hoi-lop-1", "tu-nhien-xa-hoi-lop-2", "tu-nhien-xa-hoi-lop-3", "khoa-hoc-lop-4", "khoa-hoc-lop-5",
    "tin-hoc-lop-3", "tin-hoc-lop-4", "tin-hoc-lop-5"];
  it("đủ 18 file thì không lỗi file, file lạ dù hỏng cũng không ảnh hưởng", () => {
    trongThuMuc((t) => {
      for (const ten of tenTep) writeFileSync(join(t, `${ten}.json`), JSON.stringify(rong));
      writeFileSync(join(t, "lich-su-lop-4.json"), "{ đang soạn dở");
    }, (ds) => {
      expect(ds).toHaveLength(18);
      expect(kiemTraNoiDung(ds, MA).loi.filter((x) => /file/.test(x.loi))).toEqual([]);
    });
  });
  it("file chưa có hoặc hỏng thì báo đúng tên file", () => {
    trongThuMuc((t) => writeFileSync(join(t, "khoa-hoc-lop-4.json"), "{ dở"), (ds) => {
      const loi = kiemTraNoiDung(ds, MA).loi.map((x) => `${x.ma}: ${x.loi}`).join("\n");
      expect(loi).toMatch(/tieng-anh lớp 1: chưa có file .*tieng-anh-lop-1\.json/);
      expect(loi).toMatch(/khoa-hoc lớp 4: không đọc được file .*khoa-hoc-lop-4\.json/);
      expect(loi).not.toMatch(/khoa-hoc lớp 3|tu-nhien-xa-hoi lớp 4/);
    });
  });
});

describe("mã bài mẫu lấy từ tài liệu", () => {
  const ds = docBaiMau().map((x) => x.ma);
  it("B3: lớp có học của từng môn", () => {
    expect(docB3()).toEqual([{ mon: "A", lop: [1, 2, 3, 4, 5] }, { mon: "X", lop: [1, 2, 3] }, { mon: "K", lop: [4, 5] }, { mon: "C", lop: [3, 4, 5] }]);
  });
  // 26/12/2026: B3b và B4 thêm bài theo yêu cầu của chủ dự án
  it("B3 hai bài mỗi lớp (26) cộng 102 bài mở rộng ở B3b, Tiếng Anh lấy hai mã đầu ở B4", () => {
    expect(ds).toHaveLength(128);
    expect(ds).toEqual(expect.arrayContaining(["X1-14", "X2-14", "X3-15", "K4-16", "K5-16", "C3-14", "C4-15", "C5-14"]));
    expect(ds.filter((m) => m.startsWith("A"))).toEqual([1, 2, 3, 4, 5].flatMap((l) => [`A${l}-01`, `A${l}-02`]));
    expect(ds).toEqual(expect.arrayContaining(["X1-01", "X3-02", "K4-01", "K5-02", "C3-01", "C5-02"]));
    expect(ds).not.toEqual(expect.arrayContaining(["K3-01"]));
    expect(docB4()).toHaveLength(70);
  });
});

describe("bài mẫu môn khác", () => {
  const MAU = [{ ma: "K4-01", ten: "Chất" }];
  const du = (n = 10) => ({ bai: [bai("K4-01")], baiDoc: [], cauHoi: cauHoi("K4-01").slice(0, n).map((x) => ({ ...x, mucDo: 1, mau: x.id })) });
  const chayMau = (duLieu: unknown, them: { ma: string; ten: string }[] = []) => kiemTraNoiDung([{ mon: "K", lop: 4, duLieu }], MAU, them);
  const loi = (duLieu: unknown) => chayMau(duLieu).loi.map((x) => `${x.ma}: ${x.loi}`).join("\n");

  it("10 câu là đủ, không đòi đủ mức hay nhóm hai câu", () => expect(chayMau(du()).loi).toEqual([]));
  it("9 câu thì kêu", () => expect(loi(du(9))).toMatch(/K4-01: chỉ có 9 câu, cần ít nhất 10/));
  it("thiếu cả bài thì kêu", () => expect(loi({ bai: [], baiDoc: [], cauHoi: [] })).toMatch(/K4-01: thiếu bài giảng[\s\S]*K4-01: thiếu câu hỏi/));
  it("vẫn kiểm đáp án và trạng thái như Tiếng Việt", () => {
    const d = du();
    Object.assign(d.cauHoi[0], { dapAn: "z", trangThai: "nhap" });
    expect(loi(d)).toMatch(/đáp án "z" không nằm trong lựa chọn[\s\S]*trạng thái là "nhap"/);
  });
  it("cùng đề nhưng khác hình thì không phải đề trùng", () => {
    const d = du();
    Object.assign(d.cauHoi[0], { de: "Đây là gì?", hinh: { loai: "goc", do: 30 } });
    Object.assign(d.cauHoi[1], { de: "Đây là gì?", hinh: { loai: "goc", do: 90 } });
    expect(chayMau(d).loi).toEqual([]);
  });
  it("bài đặt nhầm file môn khác thì kêu", () => {
    expect(kiemTraNoiDung([{ mon: "C", lop: 4, duLieu: du() }], MAU).loi.some((x) => /nằm trong file tin-hoc/.test(x.loi))).toBe(true);
  });
  it("mã B4 ngoài hai bài đầu: được phép, soạn rồi thì kiểm và hiện trong bảng", () => {
    const them = [{ ma: "K4-07", ten: "Thêm" }];
    expect(chayMau(du(), them).bang.map((x) => x.ma)).toEqual(["K4-01"]);
    const d = du();
    d.bai.push(bai("K4-07"));
    const kq = chayMau(d, them);
    expect(kq.bang.map((x) => x.ma)).toEqual(["K4-01", "K4-07"]);
    expect(kq.loi.map((x) => x.loi)).toEqual(["thiếu câu hỏi", "chỉ có 0 câu, cần ít nhất 10"]);
  });
  it("CSV có cột môn, Tiếng Việt đứng trước môn khác", () => {
    const d = duLieuTot(), csv = lapCsv([{ mon: "K", lop: 4, duLieu: du() }, ...tep(d)]).split("\r\n");
    const mon = csv.slice(1).filter(Boolean).map((x) => x.split('","')[COT_CSV.indexOf("Môn")]);
    expect([...new Set(mon)]).toEqual(["Tiếng Việt", "Khoa học"]);
  });
});

describe("bản phát hành liệt kê môn khác chưa duyệt", () => {
  const muc = (duLieu: unknown) => chuaDuyet(mucCanDuyet([], [], [{ mon: "K", lop: 4, duLieu }])).filter((x) => x.ma.startsWith("K"));
  it("bài giảng và từng câu chưa duyệt đều hiện", () => {
    const d = { bai: [bai("K4-01")], cauHoi: cauHoi("K4-01").slice(0, 2) };
    d.cauHoi[1].trangThai = "da-duyet";
    expect(muc(d).map((x) => x.loai)).toEqual(["Bài giảng", "Câu hỏi"]);
  });
  it("file thiếu hoặc hỏng thì chặn, không bỏ qua", () => {
    expect(muc({ loiDoc: "chưa có file x" })).toMatchObject([{ loai: "File", trangThai: "không đọc được" }]);
    expect(muc(null)).toHaveLength(1);
  });
});

describe("dữ liệu sai thì kêu", () => {
  const nhieu: [string, (d: DuLieu) => void, RegExp][] = [
    ["thiếu cả bài", (d) => { d.l2.bai = []; d.l2.cauHoi = []; }, /V2-06: thiếu bài giảng[\s\S]*V2-06: thiếu câu hỏi/],
    ["câu có maBai không có bài", (d) => { d.l2.bai = []; }, /V2-06-1-0: không có bài giảng nào mang mã V2-06[\s\S]*V2-06: thiếu bài giảng/],
    ["15 câu", (d) => { d.l2.cauHoi.pop(); }, /chỉ có 15 câu, cần ít nhất 16/],
    ["mức 1 thiếu", (d) => { c(d).mucDo = 2; c(d).mau = "m2"; }, /mức 1 có 4 câu, cần ít nhất 5/],
    ["mức 2 thiếu", (d) => { c(d, 5).mucDo = 1; c(d, 5).mau = "m1"; }, /mức 2 có 6 câu, cần ít nhất 7/],
    ["mức 3 thiếu", (d) => { c(d, 12).mucDo = 1; c(d, 12).mau = "m1"; }, /mức 3 có 3 câu, cần ít nhất 4/],
    ["nhóm một câu", (d) => { c(d).mau = "le"; }, /nhóm mức 1, mẫu "le" chỉ có 1 câu/],
    ["đề trùng trong bài, khác đáp án", (d) => { c(d, 1).de = `  ${c(d).de.toUpperCase()} `; }, /đề trùng với V2-06-1-0/],
    ["trùng toàn bộ, đảo lựa chọn", (d) => { Object.assign(c(d, 1), { de: c(d).de, dapAn: c(d).dapAn, luaChon: ["c", "b", "a"] }); }, /câu trùng toàn bộ với V2-06-1-0/],
    ["trùng toàn bộ giữa hai bài", (d) => { Object.assign(d.l1.cauHoi[0], { baiDoc: undefined, de: c(d).de }); }, /câu trùng toàn bộ/],
    ["đáp án ngoài lựa chọn", (d) => { c(d).dapAn = "d"; }, /đáp án "d" không nằm trong lựa chọn/],
    ["lựa chọn trùng", (d) => { c(d).luaChon = ["a", "b", "b "]; }, /lựa chọn trùng: b/],
    ["nối lệch số vế", (d) => { Object.assign(c(d), { dang: "noi", veTrai: ["1", "2", "3"], luaChon: ["a", "b"], dapAn: ["a", "b"] }); }, /nối lệch số vế/],
    ["nối hai vế vào một", (d) => { Object.assign(c(d), { dang: "noi", veTrai: ["1", "2"], luaChon: ["a", "b"], dapAn: ["a", "a"] }); }, /cùng nối vào một vế phải/],
    ["nối ra ngoài lựa chọn", (d) => { Object.assign(c(d), { dang: "noi", veTrai: ["1", "2"], luaChon: ["a", "b"], dapAn: ["a", "z"] }); }, /đáp án không nằm trong lựa chọn/],
    ["sắp xếp không phải hoán vị", (d) => { Object.assign(c(d), { dang: "sap-xep", dapAn: ["a", "a", "b"] }); }, /không phải hoán vị/],
    ["sắp xếp có hai mảnh giống nhau", (d) => { Object.assign(c(d), { dang: "sap-xep", luaChon: ["a", "a", "b"], dapAn: ["a", "b", "a"] }); }, /lựa chọn trùng: a/],
    ["điền số mà đáp án là chữ", (d) => { Object.assign(c(d), { dang: "dien-so", kieuSo: "nguyen", dapAn: "ba" }); }, /không phải số/],
    ["đúng/sai mà đáp án là chữ", (d) => { Object.assign(c(d), { dang: "dung-sai", dapAn: "Đúng" }); }, /true hoặc false/],
    ["không có giải thích", (d) => { delete c(d).giaiThich; }, /thiếu giải thích/],
    ["giải thích rỗng", (d) => { c(d).giaiThich = ["", "  "]; }, /thiếu giải thích/],
    ["giải thích chỉ một bước (app sẽ sập khi nạp)", (d) => { c(d).giaiThich = ["Một."]; }, /sai cấu trúc: giaiThich/],
    ["thiếu trường mẫu", (d) => { delete c(d).mau; }, /sai cấu trúc: mau/],
    ["bài đọc không có", (d) => { d.l1.cauHoi[0].baiDoc = "d9"; }, /trỏ bài đọc không có: d9/],
    ["bài đọc lớp 1 61 tiếng", (d) => { d.l1.baiDoc[0].chu = "tiếng ".repeat(61); }, /V1-05: bài đọc d1 dài 61 tiếng, lớp 1 không quá 60/],
    ["thiếu vietVan", (d) => { delete d.l2.bai[0].vietVan; }, /V2-06: bài viết văn thiếu vietVan/],
    ["vietVan thiếu mục tự kiểm tra", (d) => { d.l2.bai[0].vietVan.tuKiemTra = ["1"]; }, /bài giảng sai cấu trúc: vietVan/],
    ["câu mang trạng thái lạ", (d) => { c(d).trangThai = "nhap"; }, /V2-06-1-0: trạng thái là "nhap"/],
    ["câu thiếu trạng thái", (d) => { delete c(d).trangThai; }, /V2-06-1-0: trạng thái là ""/],
    ["bài giảng mang trạng thái lạ", (d) => { d.l2.bai[0].trangThai = "nhap"; }, /trạng thái bài giảng là "nhap"/],
    ["id câu trùng", (d) => { c(d, 1).id = c(d).id; }, /id câu trùng: V2-06-1-0/],
    ["id câu trùng giữa hai file", (d) => { c(d).id = d.l1.cauHoi[0].id; }, /id câu trùng: V1-05-1-0/],
    ["id bài đọc trùng", (d) => { d.l1.baiDoc.push({ ...d.l1.baiDoc[0] }); }, /id bài đọc trùng: d1/],
    ["id bài trùng", (d) => { d.l2.bai.push(d.l2.bai[0]); }, /V2-06: id trùng/],
    ["mã không có ở B2", (d) => { c(d).maBai = "V2-09"; }, /V2-09: V2-06-1-0: mã bài không có ở mục B2/],
    ["câu nằm sai file lớp", (d) => { d.l1.cauHoi.push(d.l2.cauHoi.pop()!); }, /nằm ở file lớp 1/],
  ];
  it.each(nhieu)("%s", (_, pha, mong) => expect(loiCua(pha)).toMatch(mong));

  it("bài đọc đúng 60 tiếng thì không kêu, lớp 5 kêu từ 251", () => {
    expect(chay((d) => { d.l1.baiDoc[0].chu = "tiếng – ".repeat(60); }).loi).toEqual([]);
    const lop5 = (n: number) => kiemTraNoiDung([{ lop: 5, duLieu: { bai: [], cauHoi: [], baiDoc: [{ id: "d", tieuDe: "t", chu: "a ".repeat(n) }] } }], MA).loi.filter((x) => /tiếng/.test(x.loi));
    expect(lop5(250)).toEqual([]);
    expect(lop5(251)).toHaveLength(1);
    expect(demTieng("Mẹ ơi! – \"Con đây.\"")).toBe(4);
  });
  it("file hỏng hoặc sai khung thì báo lỗi chứ không sập", () => {
    for (const duLieu of [null, [], { bai: [] }, { loiDoc: "x" }, { bai: [null], baiDoc: [1], cauHoi: ["a"] }])
      expect(kiemTraNoiDung([{ lop: 1, duLieu }], MA).loi.some((x) => x.ma === "lớp 1")).toBe(true);
  });
  it("không đọc được mã nào ở tài liệu thì không được coi là qua", () => {
    expect(kiemTraNoiDung([], []).loi).not.toEqual([]);
  });
});

describe("duyet-noi-dung.csv", () => {
  it("có BOM, cột ghi chú, đủ bài giảng, bài đọc, câu hỏi, đáp án, giải thích", () => {
    const d = duLieuTot();
    d.l1.cauHoi[0].de = 'Từ "mèo", nghĩa là gì?';
    const csv = lapCsv(tep(d));
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv.split("\r\n")[0]).toBe("\uFEFF" + COT_CSV.map((x) => `"${x}"`).join(","));
    expect(COT_CSV.at(-1)).toBe("Ghi chú của giáo viên");
    const dong = csv.trimEnd().split("\r\n").slice(1);
    expect(dong.filter((x) => x.startsWith('"Câu hỏi"'))).toHaveLength(32);
    expect(dong.filter((x) => x.startsWith('"Bài giảng"'))).toHaveLength(6);
    expect(dong.filter((x) => x.startsWith('"Bài đọc"'))).toHaveLength(1);
    expect(dong.filter((x) => x.startsWith('"Viết văn"'))).toHaveLength(1);
    expect(csv).toContain('"[Bài đọc d1] Từ ""mèo"", nghĩa là gì?"');
    expect(csv).toContain('"Một.\nHai."');
  });
  it("ô bắt đầu bằng dấu bằng hay dấu trừ không bị Excel tính như công thức", () => {
    const d = duLieuTot();
    c(d).de = "=1+1";
    c(d, 1).de = "- Con chào mẹ!";
    expect(lapCsv(tep(d))).toContain('" =1+1"');
    expect(lapCsv(tep(d))).toContain('" - Con chào mẹ!"');
  });
});

describe("bản phát hành liệt kê nội dung Tiếng Việt chưa duyệt", () => {
  const b = (trangThai: string) => ({ ...bai("V2-06"), trangThai }) as never;
  const q = (id: string, trangThai: string) => ({ ...cauHoi("V2-06")[0], id, trangThai }) as never;
  it("bài giảng và từng câu chưa duyệt đều hiện", () => {
    const con = chuaDuyet(mucCanDuyet([b("cho-duyet")], [q("c1", "cho-duyet"), q("c2", "da-duyet")])).filter((x) => x.ma === "V2-06");
    expect(con.map((x) => x.loai)).toEqual(["Bài giảng", "Câu hỏi"]);
    expect(con[1].ten).toContain("c1");
  });
  it("đã duyệt hết thì không còn mục Tiếng Việt nào chặn", () => {
    expect(chuaDuyet(mucCanDuyet([b("da-duyet")], [q("c1", "da-duyet")])).filter((x) => x.ma === "V2-06")).toEqual([]);
  });
});
