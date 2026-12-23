import { describe, expect, it } from "vitest";
import { moThanhToanGiaLap, TAI_KHOAN_QUAN_TRI_MAU } from "../src/luu-tru/thanh-toan-gia-lap";

// Phản biện chặng 6 (N1): form cấp gói phải lấy danh sách gói bằng phiên quản trị, không nhờ phiên phụ huynh.
describe("quản trị lấy danh sách gói bằng phiên của mình", () => {
  it("chưa đăng nhập quản trị thì không lấy được (HET_PHIEN), không rơi về phiên phụ huynh", async () => {
    const { quanTri } = moThanhToanGiaLap();
    const r = await quanTri.dsGoi();
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.loi.ma).toBe("HET_PHIEN");
  });
  it("đã đăng nhập hai lớp thì thấy đủ gói trả phí để cấp", async () => {
    const { quanTri } = moThanhToanGiaLap();
    const m = TAI_KHOAN_QUAN_TRI_MAU;
    const dn = await quanTri.dangNhap(m.email, m.matKhau, m.maHaiLop);
    expect(dn.ok).toBe(true);
    const r = await quanTri.dsGoi();
    expect(r.ok && r.gt.filter((g) => g.ma !== "mien-phi").length).toBeGreaterThanOrEqual(2);
  });
});
