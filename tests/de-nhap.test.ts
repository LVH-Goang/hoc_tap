/** Đề chủ dự án nhập bằng JSON (src/luyen-tap/de-nhap.ts): đọc, báo lỗi, tự chia theo môn và lớp. */
import { describe, expect, it } from "vitest";
import { sCauHoi, type CauHoi } from "../src/kieu";
import { cham } from "../src/luyen-tap/cham";
import { docDeNhap, CAU_TOI_DA_MOI_DE, CHU_TOI_DA_TEP, MAU_JSON } from "../src/luyen-tap/de-nhap";

type Vat = Record<string, unknown>;
const CAU: Vat = { mon: "Toán", lop: 3, dang: "dien-so", cauHoi: "Tính: 125 + 75", dapAn: "200" };
const nhap = (cau: unknown[], tenDe: unknown = "Đề thử") => docDeNhap(JSON.stringify({ tenDe, cau }));
const mot = (them: Vat) => nhap([{ ...CAU, ...them }]);
const cauDau = (them: Vat): CauHoi => { const kq = mot(them); expect(kq.loi).toEqual([]); return kq.de[0]!.cau[0]!; };

describe("mẫu JSON trên trang nhập", () => {
  const kq = docDeNhap(MAU_JSON);
  it("nhập được ngay, không lỗi, tự chia theo môn và lớp", () => {
    expect(kq.loi).toEqual([]);
    expect(kq.de.map((d) => [d.lop, d.mon, d.cau.length, d.ten])).toEqual([
      [2, "tieng-viet", 2, "Ôn tập cuối học kì 1"], [3, "toan", 3, "Ôn tập cuối học kì 1"], [4, "tieng-anh", 1, "Ôn tập cuối học kì 1"],
    ]);
  });
  it("câu đúng cấu trúc, mã bài đúng môn và lớp, không trùng mã câu", () => {
    for (const d of kq.de) for (const c of d.cau) {
      expect(sCauHoi.safeParse(c).success).toBe(true);
      expect(c.maBai.slice(0, 2)).toBe(`${{ toan: "T", "tieng-viet": "V", "tieng-anh": "A" }[d.mon as "toan"]}${d.lop}`);
    }
    const id = kq.de.flatMap((d) => d.cau.map((c) => c.id));
    expect(new Set(id).size).toBe(id.length);
  });
  it("chấm được đáp án đúng và không nhận đáp án sai", () => {
    const [van, da] = kq.de[0]!.cau, [chon, so, loiVan] = kq.de[1]!.cau, tu = kq.de[2]!.cau[0]!;
    expect([cham(chon!, "42"), cham(chon!, "48")]).toEqual([true, false]);
    expect([cham(so!, "200"), cham(so!, "201")]).toEqual([true, false]);
    expect(loiVan!.dang).toBe("giai-toan");
    expect([cham(loiVan!, ["15 + 8 = 23", "23"]), cham(loiVan!, ["15 + 8 = 23", "24"])]).toEqual([true, false]);
    expect([cham(van!, true), cham(van!, false)]).toEqual([true, false]);
    expect([cham(da!, "Mẹ em nấu cơm rất ngon."), cham(da!, "Bố em đi làm rất sớm.")]).toEqual([true, false]);
    expect([cham(tu, "am"), cham(tu, "is")]).toEqual([true, false]);
  });
});

describe("đáp án số", () => {
  it.each([["200", "200", "nguyen"], [200, "200", "nguyen"], ["12 000", "12000", "nguyen"], ["3,5", "3,5", "thap-phan"], ["3.5", "3,5", "thap-phan"], ["1/2", "1/2", "phan-so"]] as const)("%s", (vao, ra, kieu) => {
    const c = cauDau({ dapAn: vao });
    expect(c.dang === "dien-so" && [c.dapAn, c.kieuSo]).toEqual([ra, kieu]);
    expect(cham(c, ra)).toBe(true);
  });
  // Người Việt hay ngăn hàng nghìn bằng dấu chấm: không được lặng lẽ hiểu "12.000" là 12
  it("\"12.000\" không bị hiểu thành mười hai", () => {
    const kq = mot({ dapAn: "12.000" });
    const c = kq.de[0]?.cau[0];
    if (c) expect([cham(c, "12000"), cham(c, "12")]).toEqual([true, false]);
    else expect(kq.loi).toHaveLength(1);
  });
  it("phân số mẫu 0 bị từ chối, vì bé không thể trả lời đúng", () => { expect(mot({ dapAn: "1/0" }).loi).toHaveLength(1); });
});

describe("tên môn viết nhiều kiểu", () => {
  it.each(["Toán", "toán", "toan", "TOÁN", "Toán".normalize("NFD"), "  Toán "])("%j là môn Toán", (mon) => { expect(mot({ mon }).de[0]?.mon).toBe("toan"); });
  it.each(["Tin học", "Khoa học", "Tự nhiên và Xã hội", "tieng-anh", "Tiếng Việt"])("%s được nhận", (mon) => { expect(mot({ mon }).loi).toEqual([]); });
});

describe("báo lỗi, không lặng lẽ bỏ câu", () => {
  it.each<[string, Vat, RegExp]>([
    ["môn lạ", { mon: "Vẽ" }, /môn "Vẽ" không có/],
    ["lớp 0", { lop: 0 }, /lop/], ["lớp 6", { lop: 6 }, /lop/], ["thiếu lớp", { lop: undefined }, /lop/],
    ["thiếu câu hỏi", { cauHoi: "  " }, /cauHoi/], ["thiếu đáp án", { dapAn: "" }, /dapAn/],
    ["số viết chữ", { dapAn: "hai trăm" }, /phải là một số/],
    ["trắc nghiệm một lựa chọn", { dang: "trac-nghiem", luaChon: ["200"] }, /ít nhất 2/],
    ["lựa chọn trùng", { dang: "trac-nghiem", luaChon: ["200", "200"] }, /giống nhau/],
    ["đáp án ngoài lựa chọn", { dang: "trac-nghiem", luaChon: ["1", "2"] }, /không nằm trong/],
    ["đúng sai ghi bằng chữ", { dang: "dung-sai", dapAn: "true" }, /true hoặc false/],
    ["dạng lạ", { dang: "ve-tranh" }, /không có/],
  ])("%s", (_, them, mau) => {
    const kq = nhap([CAU, { ...CAU, ...them }]);
    expect(kq.loi).toHaveLength(1);
    expect(kq.loi[0]).toMatch(/^Câu 2: /);
    expect(kq.loi[0]).toMatch(mau);
    expect(kq.de.flatMap((d) => d.cau)).toHaveLength(1);
  });
  it.each<[string, string]>([
    ["không phải JSON", "{ tenDe:"], ["mảng trần", "[]"], ["chữ null", "null"], ["không có câu", JSON.stringify({ tenDe: "a", cau: [] })],
    ["thiếu tên đề", JSON.stringify({ cau: [CAU] })], ["tên đề quá dài", JSON.stringify({ tenDe: "a".repeat(101), cau: [CAU] })],
    ["tệp quá dài", JSON.stringify({ tenDe: "a", cau: [CAU] }) + " ".repeat(CHU_TOI_DA_TEP)],
  ])("cả tệp hỏng: %s", (_, van) => {
    const kq = docDeNhap(van);
    expect(kq.de).toEqual([]);
    expect(kq.loi).toHaveLength(1);
  });
  it("phần tử không phải đối tượng thì báo đúng số câu", () => { expect(nhap([CAU, "abc", null]).loi.map((x) => x.split(":")[0])).toEqual(["Câu 2", "Câu 3"]); });
  it("tệp có BOM (lưu từ Notepad) vẫn đọc được", () => { expect(docDeNhap("\uFEFF" + MAU_JSON).loi).toEqual([]); });
  it("đúng giới hạn số câu một đề thì nhận, thêm một câu thì báo", () => {
    const n = (k: number) => nhap(Array.from({ length: k }, (_, i) => ({ ...CAU, cauHoi: `Tính: ${i} + 1`, dapAn: `${i + 1}` })));
    expect(n(CAU_TOI_DA_MOI_DE).loi).toEqual([]);
    expect(n(CAU_TOI_DA_MOI_DE + 1).loi).toHaveLength(1);
  });
});

it("hai môn cùng một lớp, một môn ở hai lớp: chia thành ba đề riêng", () => {
  const cau = (mon: string, lop: number) => ({ mon, lop, dang: "dung-sai", cauHoi: `Câu ${mon} lớp ${lop}`, dapAn: true });
  const kq = docDeNhap(JSON.stringify({ tenDe: "Trộn", cau: [cau("Toán", 3), cau("Tiếng Việt", 3), cau("Toán", 4), cau("Toán", 3)] }));
  expect(kq.loi).toEqual([]);
  expect(kq.de.map((d) => `${d.mon} ${d.lop}: ${d.cau.length}`).sort()).toEqual(["tieng-viet 3: 1", "toan 3: 2", "toan 4: 1"]);
});

// Lỗi phản biện ngày 27/12/2026: chấm sai với đề nhập
describe("không đổi đáp án thành số khác", () => {
  it.each(["1 1/2", "2 3", "1 2,5"])("%j bị báo lỗi, không bị dính liền", (dapAn) => { expect(mot({ dapAn }).loi).toHaveLength(1); });
  it("\"0.125\" là số thập phân, không phải một trăm hai mươi lăm", () => {
    const c = cauDau({ dapAn: "0.125" });
    expect([cham(c, "0,125"), cham(c, "125")]).toEqual([true, false]);
  });
});

describe("đáp án là dấu câu", () => {
  it.each(["?", ".", ",", "!"])("chỉ nhận đúng dấu %s", (dau) => {
    const c = cauDau({ mon: "Tiếng Việt", dang: "dien-tu", cauHoi: "Điền dấu câu: Em tên là gì ___", dapAn: dau });
    for (const go of ["?", ".", ",", "!", ""]) expect(cham(c, go)).toBe(go === dau);
    expect(cham(c, ` ${dau} `)).toBe(true);
  });
});

describe("tự luận ngoài Toán: chép đúng câu mẫu thì phải được tính đúng", () => {
  const tl = { mon: "Tiếng Anh", dang: "tu-luan", cauHoi: "What colour is it?" };
  it("câu mẫu hai từ", () => { expect(cham(cauDau({ ...tl, dapAn: "It's red." }), "It's red.")).toBe(true); });
  it.each<[string, Vat]>([
    ["câu mẫu thiếu dấu chấm", { dapAn: "Mẹ em nấu cơm" }],
    ["từ khoá không có trong câu mẫu", { dapAn: "Mẹ em nấu cơm.", tuKhoa: ["bố"] }],
  ])("%s thì báo lỗi lúc nhập", (_, them) => { expect(mot({ ...tl, ...them }).loi).toHaveLength(1); });
});

describe("đáp án ghi kiểu số và đáp án dấu câu trong lời giải", () => {
  it.each([[1.125, "1,125"], [2.375, "2,375"]] as const)("số JSON %s không bị hiểu là hàng nghìn", (vao, ra) => {
    const c = cauDau({ dapAn: vao });
    expect([cham(c, ra), cham(c, ra.replace(",", ""))]).toEqual([true, false]);
  });
  it.each(["?", ".", ",", "!"])("lời giải giữ nguyên dấu %s", (dau) => {
    const c = cauDau({ mon: "Tiếng Việt", dang: "dien-tu", cauHoi: "Điền dấu câu: Em tên là gì ___", dapAn: dau });
    expect(c.giaiThich.at(-1)).toBe(`Đáp án: “${dau}”`);
  });
});
