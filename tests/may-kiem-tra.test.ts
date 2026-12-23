// Chứng minh máy kiểm tra Toán bắt được lỗi: cố ý làm hỏng câu rồi xem máy có báo đúng loại lỗi không.
import { describe, expect, it } from "vitest";
import { chuaDuyet, mucCanDuyet } from "../scripts/kiem-tra-duyet";
import { demBoiCanh, docB1 } from "../scripts/kiem-tra-toan";
import { type Phep, bang, cacSo, chuThanhSo, demNho, demNhoNhan, docChuan, docLaMa, giaTri, lamTron, menhDe, q, tinh } from "../scripts/kiem-tra/dai-so";
import { kiemTraBaiGiang, kiemTraCau } from "../scripts/kiem-tra/kiem-cau";
import type { CauHoi } from "../src/kieu";
import { BO_SINH } from "../src/toan";

type Tho = Record<string, unknown>;
// Câu viết tay, không lấy từ bộ sinh, nên đổi câu chữ trong src không làm hỏng các test này.
const chung = { mucDo: 1, trangThai: "cho-duyet", giaiThich: ["Con tính từng bước nhé.", "Tính xong con kiểm tra lại."] };
const cong100: Tho = { ...chung, id: "a", maBai: "T1-05", mau: "thu", dang: "chon", de: "Tính:\n32 + 15 = ?", luaChon: ["47", "57", "17", "46"], dapAn: "47" };
const dien: Tho = { ...chung, id: "b", maBai: "T3-04", mau: "thu", dang: "dien-so", de: "Tính:\n7 × 8 = ?", dapAn: "56", kieuSo: "nguyen" };
const thapPhan: Tho = { ...chung, id: "c", maBai: "T5-03", mau: "thu", dang: "chon", de: "Tính:\n1,25 + 2,5 = ?", luaChon: ["3,75", "1,5", "3,5", "4,75"], dapAn: "3,75" };
const phanSo: Tho = { ...chung, id: "d", maBai: "T4-08", mau: "thu", dang: "chon", de: "Tính:\n{1/4} + {1/2} = ?", luaChon: ["{3/4}", "{2/6}", "{1/4}", "{2/4}"], dapAn: "{3/4}" };
const dungSai: Tho = { ...chung, id: "e", maBai: "T1-05", mau: "thu", dang: "dung-sai", de: "Đúng hay sai?\n40 + 20 = 60", dapAn: true };
const noi: Tho = { ...chung, id: "f", maBai: "T3-04", mau: "thu", dang: "noi", de: "Nối phép tính với kết quả.", veTrai: ["3 × 4", "5 × 6", "2 × 9"], luaChon: ["30", "18", "12"], dapAn: ["12", "30", "18"] };
const xep: Tho = { ...chung, id: "g", maBai: "T1-03", mau: "thu", dang: "sap-xep", de: "Xếp các số từ bé đến lớn.", luaChon: ["41", "14", "37"], dapAn: ["14", "37", "41"] };
const chuVi: Tho = {
  ...chung, id: "h", maBai: "T3-10", mau: "chuViCN", dang: "dien-so", de: "Hình chữ nhật có chiều dài 8 cm, chiều rộng 5 cm. Chu vi hình chữ nhật là bao nhiêu?",
  dapAn: "26", kieuSo: "nguyen", donVi: "cm", hinh: { loai: "chu-nhat", dai: 8, rong: 5, donVi: "cm" },
};
const TOT = { cong100, dien, thapPhan, phanSo, dungSai, noi, xep, chuVi };
/** Mọi lỗi của câu sau khi sửa vài trường */
const loi = (c: Tho, doi: Tho = {}) => kiemTraCau({ ...c, ...doi }).join("\n");

describe("câu tốt thì máy không kêu", () => {
  it.each(Object.entries(TOT))("%s", (_, c) => { expect(kiemTraCau(c)).toEqual([]); });
});

describe("sai đáp án", () => {
  it.each<[string, Tho, unknown]>([
    ["chọn", cong100, "57"], ["điền số", dien, "54"], ["thập phân", thapPhan, "3,5"], ["phân số", phanSo, "{2/6}"], ["đúng sai", dungSai, false],
    ["nối", noi, ["30", "12", "18"]], ["sắp xếp", xep, ["37", "14", "41"]], ["có lời giải riêng", chuVi, "40"],
  ])("%s", (_, c, dapAn) => { expect(loi(c, { dapAn })).toContain("SAI ĐÁP ÁN"); });

  it("chiều sắp xếp trong đề đổi mà đáp án không đổi", () => { expect(loi(xep, { de: "Xếp các số từ lớn đến bé." })).toContain("SAI ĐÁP ÁN"); });
  it("giải thích có đẳng thức sai", () => { expect(loi(dien, { giaiThich: ["Con nhớ bảng nhân 7.", "7 × 8 = 54"] })).toContain("đẳng thức sai"); });
  it("dấu hai chấm của câu văn không bị hiểu là phép chia", () => { expect(loi(phanSo, { giaiThich: ["Con rút gọn.", "Chia cả tử và mẫu cho 7: {14/63} = {2/9}"] })).toBe(""); });
  it("đáp án đúng bị ghi là lỗi hay gặp", () => { expect(loi(cong100, { loiHayGap: { 47: "Con tính lại nhé." } })).toContain("lại bị coi là lỗi hay gặp"); });
});

describe("lựa chọn", () => {
  it("trùng chữ", () => { expect(loi(cong100, { luaChon: ["47", "57", "57", "46"] })).toMatch(/trùng/); });
  it("0,5 và {1/2} bằng nhau về giá trị", () => { expect(loi(phanSo, { luaChon: ["{3/4}", "0,5", "{1/2}", "{1/4}"] })).toContain("bằng nhau về giá trị"); });
  it("1 m và 100 cm bằng nhau về giá trị", () => {
    expect(loi(cong100, { maBai: "T2-08", de: "Tính:\n1 m + 2 m = ?", luaChon: ["3 m", "300 cm", "1 m", "2 m"], dapAn: "3 m" })).toContain("bằng nhau về giá trị");
  });
  it("có hai lựa chọn đúng", () => { expect(loi(phanSo, { luaChon: ["{3/4}", "{6/8}", "{1/4}", "{2/4}"] })).toContain("2 lựa chọn thoả mãn"); });
  it("đáp án không nằm trong lựa chọn", () => { expect(loi(cong100, { luaChon: ["48", "57", "17", "46"] })).toMatch(/nằm/); });
  it("câu nối khớp chéo", () => { expect(loi(noi, { veTrai: ["3 × 4", "2 × 6", "2 × 9"], luaChon: ["12", "18", "20"], dapAn: ["12", "20", "18"] })).toMatch(/SAI ĐÁP ÁN|ĐỀ HỎNG/); });
});

describe("vượt phạm vi theo mục B1", () => {
  const phep = (maBai: string, de: string, dapAn: string, them: Tho = {}) => loi(dien, { maBai, de: `Tính:\n${de} = ?`, dapAn, ...them });
  it.each<[string, string, string, string]>([
    ["T1-04 chỉ trong 10", "T1-04", "8 + 3", "11"],
    ["T1-05 không nhớ", "T1-05", "38 + 25", "63"],
    ["T1-05 trừ không mượn", "T1-05", "52 − 17", "35"],
    ["T2-03 phải có nhớ", "T2-03", "32 + 15", "47"],
    ["T2-04 nhớ quá một lượt", "T2-04", "278 + 156", "434"],
    ["T2-05 chỉ bảng 2 và 5", "T2-05", "3 × 4", "12"],
    ["T2-06 chỉ bảng 2 và 5", "T2-06", "12 : 3", "4"],
    ["T3-04 ngoài bảng", "T3-04", "12 × 3", "36"],
    ["T3-05 quá 100 000", "T3-05", "45\u00a0000 × 3", "135\u00a0000"],
    ["T3-07 quá hai phép tính", "T3-07", "3 + 4 × 2 + 5", "16"],
    ["T4-02 nhớ hai hàng liền nhau", "T4-02", "1\u00a0278 + 1\u00a0156", "2\u00a0434"],
    ["T4-03 số nhân ba chữ số", "T4-03", "215 × 123", "26\u00a0445"],
  ])("%s", (_, ma, de, dapAn) => { const x = phep(ma, de, dapAn); expect(x).toContain("VƯỢT PHẠM VI"); expect(x).not.toContain("SAI ĐÁP ÁN"); });

  it("T4-08 hai mẫu không chia hết cho nhau", () => { expect(phep("T4-08", "{1/3} + {1/4}", "{7/12}", { kieuSo: "phan-so" })).toContain("không cùng và không chia hết"); });
  it("đúng phạm vi thì không kêu", () => { expect(phep("T2-04", "278 + 115", "393")).toBe(""); expect(phep("T4-02", "1\u00a0819 + 1\u00a0271", "3\u00a0090")).toBe(""); });
  it("kết quả trung gian cũng bị xét", () => { expect(phep("T3-07", "60\u00a0000 + 50\u00a0000 − 20\u00a0000", "90\u00a0000")).toContain("vượt quá 100000"); });
  it("kết quả âm và phép chia không hết", () => {
    expect(phep("T1-04", "3 − 7 + 5", "1")).toContain("kết quả âm");
    expect(phep("T3-06", "17 : 5", "{17/5}", { kieuSo: "phan-so" })).toContain("không hết");
  });
  it("số đo được xét đúng như bé viết, không đổi ra mi-li-mét", () => {
    expect(phep("T1-07", "9 cm + 1 cm", "10", { de: "Tính:\n9 cm + 1 cm = ? cm" })).toBe("");
    expect(phep("T1-07", "", "43", { de: "Tính:\n28 cm + 15 cm = ? cm" })).toContain("nhớ 1 lượt");
  });
  it("bài lời văn lớp 1 chỉ một bước", () => {
    const c = BO_SINH["T1-09"].sinhDe(1, 1, "them");
    expect(kiemTraCau({ ...c, maBai: "T4-14" }).join()).toMatch(/KHÔNG ĐỌC|bước tính/);
  });
});

describe("hình lệch với đề", () => {
  it("chiều dài trên hình khác trong đề", () => { expect(loi(chuVi, { hinh: { loai: "chu-nhat", dai: 9, rong: 5, donVi: "cm" } })).toContain("hình ghi 9 cm"); });
  it("đơn vị trên hình khác trong đề", () => { expect(loi(chuVi, { hinh: { loai: "chu-nhat", dai: 8, rong: 5, donVi: "m" } })).toContain("hình ghi 8 m"); });
  it("đồng hồ chỉ giờ khác đề", () => {
    const c = BO_SINH["T1-08"].sinhDe(1, 3, "themGio"), h = c.hinh as { gio: number };
    expect(kiemTraCau({ ...c, hinh: { ...c.hinh, gio: (h.gio % 12) + 1 } }).join()).toContain("hình chỉ");
  });
  it("số vật trong hình đổi thì đáp án đếm sai theo", () => {
    const c = BO_SINH["T1-01"].sinhDe(1, 1, "dem"), h = c.hinh as { nhom: number[] };
    expect(kiemTraCau({ ...c, hinh: { ...c.hinh, nhom: [h.nhom[0] + 1, ...h.nhom.slice(1)] } }).join()).toContain("SAI ĐÁP ÁN");
  });
});

describe("cách viết và đơn vị", () => {
  it.each<[string, string, string]>([
    ["chấm thập phân", "1.25 + 2,5 = 3,75", "dấu chấm giữa số"], ["chữ x", "3 x 4", "chữ x"], ["dấu *", "3 * 4", "dấu phép tính lạ"], ["dấu /", "12/4", "ngoài phân số"],
    ["trừ ASCII", "9 - 4 = 5", "dấu trừ"], ["thiếu ngăn nghìn", "có 1377 cây", "chưa ngăn"], ["cách thường", "1 kg = 1 000 g", "dấu cách thường"], ["chữ máy", "Con được undefined điểm", "chữ lỗi"],
  ])("%s", (_, chu, bao) => { expect(loi(cong100, { giaiThich: ["Con xem nhé.", chu] })).toContain(bao); expect(loi(cong100, { loiHayGap: { 57: chu } })).toContain(bao); });
  it("phần thập phân bốn chữ số và năm thì không phải ngăn nghìn", () => { expect(loi(cong100, { giaiThich: ["981,8 : 1\u00a0000 = 0,9818", "Năm 1945 là năm nào"] })).toBe(""); });
  it("chu vi mà ghi cm²", () => { expect(loi(chuVi, { donVi: "cm²" })).toContain("không hợp câu hỏi"); });
  it("đơn vị không có trong đề", () => { expect(loi(chuVi, { donVi: "kg" })).toContain("không có trong đề"); });
});

describe("không đọc được là lỗi, không bỏ qua", () => {
  it("mẫu chưa có lời giải riêng", () => { expect(loi(chuVi, { mau: "mauMoiToanh" })).toContain("KHÔNG ĐỌC ĐƯỢC"); });
  it("câu chữ đổi khỏi dạng lời giải biết", () => { expect(loi(chuVi, { de: "Hình chữ nhật có chiều dài 8 cm, chiều rộng 5 cm. Diện tích là bao nhiêu?" })).toContain("KHÔNG ĐỌC ĐƯỢC"); });
  it("thiếu trường hoặc mã bài không có luật", () => { expect(loi(dien, { dapAn: undefined })).toContain("sai cấu trúc"); expect(loi(dien, { maBai: "T9-99" })).not.toBe(""); });
});

/** Đổi đáp án của một câu thật thành đáp án sai, giữ nguyên mọi thứ bé nhìn thấy */
function hong(c: CauHoi): unknown {
  const bo = { ...c, loiHayGap: undefined };
  switch (c.dang) {
    case "chon": return { ...bo, dapAn: c.luaChon.find((x) => x !== c.dapAn) };
    case "dien-so": case "giai-toan": return { ...bo, dapAn: c.dapAn.replace(/\d(?=\D*$)/, (x) => String((Number(x) + 1) % 10 || 1)) };
    case "dung-sai": return { ...bo, dapAn: !c.dapAn };
    case "noi": case "sap-xep": return { ...bo, dapAn: [c.dapAn[1], c.dapAn[0], ...c.dapAn.slice(2)] };
    case "dong-ho": return { ...bo, dapAn: { ...c.dapAn, gio: (c.dapAn.gio % 12) + 1 } };
    case "dien-tu": case "viet-cau": throw new Error(`Toán không có dạng ${c.dang}`);
  }
}
describe("mọi mẫu của mọi bài: đáp án bị sửa thì máy phải thấy", () => {
  it.each(Object.keys(BO_SINH))("%s", (ma) => {
    const lot: string[] = [];
    for (const m of [1, 2, 3] as const) for (const t of Object.keys(BO_SINH[ma].mau[m])) for (const hat of [1, 2, 3]) {
      const c = BO_SINH[ma].sinhDe(hat, m, t);
      if (/SAI ĐÁP ÁN|KHÔNG ĐỌC|HỎNG/.test(kiemTraCau(c).join())) lot.push(`${m}.${t} câu gốc đã hỏng: ${kiemTraCau(c).join()}`);
      if (!kiemTraCau(hong(c)).join().includes("SAI ĐÁP ÁN")) lot.push(`${m}.${t} hạt ${hat}: ${c.de} → ${JSON.stringify(hong(c))}`);
    }
    expect(lot).toEqual([]);
  });
});

describe("máy tính riêng", () => {
  const la = (s: string, t: number, m = 1) => expect(bang(tinh(s).v, q(t, m)), s).toBe(true);
  it("thứ tự phép tính, phân số, hỗn số, thập phân, hàng nghìn", () => {
    la("3 + 4 × 2", 11); la("(3 + 4) × 2", 14); la("20 − 8 − 5", 7); la("{1/2} + {1/3}", 5, 6); la("1{1/2} × 2", 3); la("0,1 + 0,2", 3, 10); la("12\u00a0500 : 5", 2500);
  });
  it("đơn vị", () => { expect(menhDe("3 m 25 cm = 325 cm")).toBe(true); expect(menhDe("1 m² = 100 cm²")).toBe(false); expect(() => tinh("1 m + 1 kg")).toThrow(); expect(giaTri("2 tấn")?.chieu).toBe("nặng"); });
  it("đếm lượt nhớ", () => {
    const n = (a: number, p: Phep["p"], b: number) => demNho({ p, a: q(a), b: q(b), kq: q(p === "+" ? a + b : a - b) });
    expect(n(38, "+", 25).luot).toBe(1); expect(n(52, "−", 17).luot).toBe(1); expect(n(300, "−", 1)).toEqual({ luot: 2, lienTiep: true }); expect(n(1819, "+", 1271)).toEqual({ luot: 2, lienTiep: false });
  });
  it("đếm lượt nhớ khi nhân", () => {
    expect(demNhoNhan(2797n, 7n)).toEqual({ luot: 3, lienTiep: true }); expect(demNhoNhan(1215n, 3n)).toEqual({ luot: 1, lienTiep: false }); expect(demNhoNhan(2121n, 4n).luot).toBe(0); expect(demNhoNhan(90n, 9n).luot).toBe(0); expect(demNhoNhan(5163n, 5n)).toEqual({ luot: 2, lienTiep: true }); expect(demNhoNhan(1515n, 3n)).toEqual({ luot: 2, lienTiep: false });
  });
  it("bài giảng có phép tính sai thì bị bắt, phép có số chưa biết thì không", () => {
    const bai = (chu: string) => kiemTraBaiGiang({ ma: "T3-03", baiGiang: [{ tieuDe: "Thử", chu }] } as never);
    expect(bai("12 + 5 = 18")).toHaveLength(1); expect(bai("10 + b × 4 = 10 + 8 = 19")).toHaveLength(1); expect(bai("? + 2\u00a0000 = 7\u00a0000")).toEqual([]); expect(bai("Có 12000 đồng")).toHaveLength(1);
  });
  it("đọc số, số La Mã, làm tròn", () => {
    expect(docChuan(21n)).toBe("hai mươi mốt"); expect(docChuan(305n)).toBe("ba trăm linh năm"); expect(chuThanhSo("ba phẩy không năm")).toEqual(q(305, 100));
    expect([docLaMa("XIV"), docLaMa("IIII")]).toEqual([14, null]); expect(lamTron(q(2500), q(1000))).toEqual(q(3000));
  });
  it("lấy số trong đề, bỏ tên lớp và chữ trong ngoặc kép", () => { expect(cacSo("Lớp 4A có 1\u00a0200 cây “Cột 3”, {1/2} số cây").map((x) => [x.t, x.m])).toEqual([[1200n, 1n], [1n, 2n]]); });
});

describe("bảng tổng hợp và bản phát hành", () => {
  it("đọc đủ mã bài từ mục B1", () => { const b = docB1(); expect(b.length).toBeGreaterThanOrEqual(60); expect(b.filter((x) => !BO_SINH[x.ma]).map((x) => x.ma)).toEqual([]); });
  it("đổi số, đổi tên, đổi đồ vật vẫn là một bối cảnh", () => {
    expect(demBoiCanh(["Nam có 3 quyển vở, mẹ cho thêm 2 quyển. Nam có tất cả mấy quyển vở?", "Lan có 5 quyển vở, mẹ cho thêm 4 quyển. Lan có tất cả mấy quyển vở?", "Trên cây có 9 con chim, 4 con bay đi. Còn lại mấy con?"])).toBe(2);
  });
  it("mục chưa duyệt bị liệt kê, mục đã duyệt thì không", () => {
    const m = (trangThai: string) => ({ loai: "Bài giảng", ma: "T1-01", ten: "Thử", trangThai });
    expect(chuaDuyet([m("da-duyet"), m("cho-duyet"), m("nhap")]).map((x) => x.trangThai)).toEqual(["cho-duyet", "nhap"]);
    expect(mucCanDuyet().filter((x) => x.loai === "Bộ sinh đề").length).toBe(Object.keys(BO_SINH).length);
  });
});
