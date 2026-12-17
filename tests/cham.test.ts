import { describe, expect, it } from "vitest";
import type { CauHoi } from "../src/kieu";
import { bangNhau, cham, docSo, goiY } from "../src/luyen-tap/cham";

const chung = { id: "x", maBai: "T5-03", mau: "m", mucDo: 1 as const, de: "?", giaiThich: ["Bước một", "Bước hai"], trangThai: "cho-duyet" as const };
const dien = (dapAn: string, them = {}): CauHoi => ({ ...chung, dang: "dien-so", dapAn, kieuSo: "thap-phan", ...them }) as CauHoi;

describe("đọc số bé gõ", () => {
  it.each([["3,5", "3.5"], [" 3,50 ", "3,5"], ["12 345", "12345"], ["12 345", "12 345"], ["007", "7"], ["2/4", "{1/2}"], ["1{1/2}", "1,5"], ["{3/2}", "1,5"]])("%s bằng %s", (a, b) => expect(bangNhau(a, b)).toBe(true));
  it.each([["3,5", "35"], ["1/2", "1/3"], ["", "0"], ["abc", "0"], ["3,", "3"], ["1/0", "0"], ["1,2,3", "1,2"]])("%s khác %s", (a, b) => expect(bangNhau(a, b)).toBe(false));
  it("không sai số như số thực", () => expect(bangNhau("0,3", "0,30000000000000004")).toBe(false));
  it("mẫu 0 không phải là số", () => expect(docSo("3/0")).toBeNull());
});
describe("chấm", () => {
  it("nhận cả dấu phẩy, dấu chấm và khoảng trắng thừa", () => { for (const x of ["3,5", "3.5", " 3,5 ", "3,50"]) expect(cham(dien("3,5"), x)).toBe(true); });
  it("số tự nhiên: dấu chấm ngăn hàng nghìn được nhận, số thập phân thì không", () => {
    const n = dien("12 000", { kieuSo: "nguyen", loiHayGap: { "1200": "Con viết thiếu một chữ số 0." } });
    for (const x of ["12000", "12 000", "12.000"]) expect(cham(n, x)).toBe(true);
    for (const x of ["12", "12.00", "1.2000", "120.00"]) expect(cham(n, x)).toBe(false);
    expect(cham(dien("1 000 000", { kieuSo: "nguyen" }), "1.000.000")).toBe(true); expect(goiY(n, "1.200")).toContain("thiếu");
    expect(cham(dien("1,234"), "1.234")).toBe(true); expect(cham(dien("1234"), "1.234")).toBe(false);
  });
  it("phân số bằng nhau được tính đúng khi đề không bắt tối giản", () => expect(cham(dien("{1/2}"), "2/4")).toBe(true));
  it("đề bắt tối giản thì 2/4 chưa đạt, và gợi ý nói đúng chỗ", () => {
    const c = dien("{1/2}", { toiGian: true });
    expect(cham(c, "2/4")).toBe(false); expect(cham(c, "1/2")).toBe(true); expect(goiY(c, "2/4")).toContain("rút gọn");
  });
  it("nối và sắp xếp phải đúng thứ tự và đủ", () => {
    const c = { ...chung, dang: "sap-xep", luaChon: ["3", "1", "2"], dapAn: ["1", "2", "3"] } as CauHoi;
    expect(cham(c, ["1", "2", "3"])).toBe(true); expect(cham(c, ["1", "3", "2"])).toBe(false); expect(cham(c, ["1", "2"])).toBe(false);
  });
  it("đồng hồ: 12 giờ và 0 giờ là một", () => {
    const c = { ...chung, dang: "dong-ho", buocPhut: 15, dapAn: { gio: 12, phut: 30 } } as CauHoi;
    expect(cham(c, { gio: 0, phut: 30 })).toBe(true); expect(cham(c, { gio: 1, phut: 30 })).toBe(false);
  });
  it("gợi ý theo đúng lỗi bé mắc, không thì lấy bước đầu", () => {
    const c = dien("24", { loiHayGap: { "20": "Con vừa tính chu vi." } });
    expect(goiY(c, "20")).toBe("Con vừa tính chu vi."); expect(goiY(c, "99")).toBe("Bước một");
  });
});
