// Hai bé trên một máy không được trùng cả biệt danh lẫn hình.
import { describe, expect, it } from "vitest";
import type { Be } from "../src/luu-tru/kieu-luu";
import { CON_VAT } from "../src/thanh-phan/Ve";
import { cauTrungBe, hinhMacDinh } from "../src/trang/ChonBe";

const [A, B] = CON_VAT;
const be = (id: string, bietDanh: string, conVat: string): Be => ({ id, bietDanh, conVat, lop: 3, amThanh: true });

describe("trùng tên và hình", () => {
  const ds = [be("1", "Bống", A.ma)];
  it.each(["Bống", "  bống ", "BỐNG", "Bống".normalize("NFD")])("“%s” cùng hình là trùng, câu nhắc ghi tên kèm lớp", (ten) => {
    expect(cauTrungBe(ds, ten, A.ma)).toContain("Đã có bé Bống · Lớp 3");
  });
  it("khác hình, khác tên, hoặc đang sửa chính bé đó thì không trùng", () => {
    expect(cauTrungBe(ds, "Bống", B.ma)).toBe("");
    expect(cauTrungBe(ds, "Bong", A.ma)).toBe("");
    expect(cauTrungBe(ds, "Bống", A.ma, "1")).toBe("");
  });
  it("để trống tên thì xét theo tên gợi ý của hình", () => {
    expect(cauTrungBe([be("1", A.bietDanh, A.ma)], "  ", A.ma)).not.toBe("");
  });
  it("hình chọn sẵn là hình chưa bé nào dùng", () => {
    expect(hinhMacDinh([])).toBe(A.ma);
    expect(hinhMacDinh(ds)).toBe(B.ma);
  });
});
