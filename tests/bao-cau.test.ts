import { describe, expect, it } from "vitest";
import { moThanhToanGiaLap, TAI_KHOAN_CHUA_CAI_MA_MAU, TAI_KHOAN_GIAO_VIEN_MAU, TAI_KHOAN_QUAN_TRI_MAU } from "../src/luu-tru/thanh-toan-gia-lap";
import { dungLaiCau, lapCauBao, type MaCau } from "../src/luyen-tap/bao-cau";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { BAI } from "../src/noi-dung";
import { taoLuot } from "../src/luyen-tap/luot";

/** Phụ huynh báo câu sai và mã xác thực trên web, bản giả lập (bản thật có pgTAP 10_bao_cau và e2e-1b/quan-tri). */
const MA: MaCau = { maBai: "T3-04", mau: "nhanLon", mucDo: 2, hat: 12345 };

describe("gói một câu để báo", () => {
  it("dựng lại đúng câu cũ từ mã, ghi đề, đáp án và câu bé trả lời", () => {
    const cau = dungLaiCau(MA)!;
    expect(lapCauBao(cau, MA, "42", "dap-an-sai", "  sai rồi ")).toEqual({ ...MA, lyDo: "dap-an-sai", ghiChu: "sai rồi", de: "Tính:\n7 × 7 = ?\nLựa chọn: 14; 49; 56; 42", dapAn: "49", traLoi: "42" });
    expect(lapCauBao(cau, MA, "", "khac", "x".repeat(500))).toMatchObject({ traLoi: "", ghiChu: "x".repeat(300) });
  });
  it("mã lạ, mẫu đã bỏ hay mức sai thì trả null, không ném lỗi", () => {
    for (const x of [{ maBai: "KHONG-CO" }, { maBai: "constructor" }, { mau: "mẫu đã bỏ" }, { mucDo: 9 }, { hat: 1.5 }]) expect(dungLaiCau({ ...MA, ...x } as MaCau), JSON.stringify(x)).toBeNull();
  });
  it("mọi bài: câu lấy từ một lượt học dựng lại được và vừa giới hạn của máy chủ", () => {
    for (const ma of Object.keys(BAI)) for (const c of taoLuot(ma, 5, tienDoMoi("a"), 7, "2026-12-25").cau) {
      const cau = dungLaiCau(c); expect(cau, `${ma} ${c.mau}`).not.toBeNull();
      const g = lapCauBao(cau!, c, "", "khac", "abc");
      expect(g.de.length && g.dapAn.length, `${ma} ${c.mau}`).toBeGreaterThan(0); expect(g.mau.length, g.mau).toBeLessThanOrEqual(80); expect(ma.length).toBeLessThanOrEqual(20); expect(String(g.hat)).toMatch(/^\d{1,15}$/);
    }
  });
});

describe("câu bị báo", () => {
  const bao = lapCauBao(dungLaiCau(MA)!, { ...MA, hat: 99 }, "", "dap-an-sai", "");
  it("chưa đăng nhập quản trị thì không xem hay đánh dấu được; giáo viên thì được", async () => {
    const { quanTri: q } = moThanhToanGiaLap();
    for (const r of [await q.dsBaoCau(false), await q.xuLyBaoCau(["bao-1"], "da-sua", "")]) expect(r).toMatchObject({ ok: false, loi: { ma: "HET_PHIEN" } });
    await q.dangNhap(TAI_KHOAN_GIAO_VIEN_MAU.email, TAI_KHOAN_GIAO_VIEN_MAU.matKhau, TAI_KHOAN_GIAO_VIEN_MAU.maHaiLop);
    expect((await q.dsBaoCau(false)).ok).toBe(true);
  });
  it("hai câu mẫu của bản giả lập là câu có thật trong web", async () => {
    const { quanTri: q } = moThanhToanGiaLap(); await q.dangNhap(TAI_KHOAN_QUAN_TRI_MAU.email, TAI_KHOAN_QUAN_TRI_MAU.matKhau, TAI_KHOAN_QUAN_TRI_MAU.maHaiLop);
    const r = await q.dsBaoCau(false); if (!r.ok) throw new Error(r.loi.ma);
    for (const c of r.gt) expect(lapCauBao(dungLaiCau(c)!, c, "", "khac", "abc"), c.maBai).toMatchObject({ de: c.de, dapAn: c.dapAn });
  });
  it("báo lại đúng câu thì thay dòng cũ; đánh dấu xong thì sang danh sách kia", async () => {
    const g = moThanhToanGiaLap(), q = g.quanTri; await q.dangNhap(TAI_KHOAN_QUAN_TRI_MAU.email, TAI_KHOAN_QUAN_TRI_MAU.matKhau, TAI_KHOAN_QUAN_TRI_MAU.maHaiLop);
    await g.thanhToan.guiBaoCau(bao); await g.thanhToan.guiBaoCau({ ...bao, ghiChu: "lần hai" });
    const ds = await q.dsBaoCau(false), cua = ds.ok ? ds.gt.filter((c) => c.hat === 99) : [];
    expect(cua).toHaveLength(1); expect(cua[0].y).toEqual([{ lyDo: "dap-an-sai", ghiChu: "lần hai" }]);
    await q.xuLyBaoCau(cua[0].ids, "khong-sai", ""); const sau = await q.dsBaoCau(false), xong = await q.dsBaoCau(true);
    expect(sau.ok && sau.gt.some((c) => c.hat === 99)).toBe(false); expect(xong.ok && xong.gt.map((c) => [c.hat, c.ketQua])).toEqual([[99, "khong-sai"]]);
  });
});

describe("mã xác thực", () => {
  it("tài khoản đã có mã không cài lại bằng mật khẩu; tài khoản mới gõ đúng mã mới vào", async () => {
    const { quanTri: q } = moThanhToanGiaLap(), m = TAI_KHOAN_CHUA_CAI_MA_MAU;
    expect((await q.batDauCaiMa(TAI_KHOAN_QUAN_TRI_MAU.email, TAI_KHOAN_QUAN_TRI_MAU.matKhau)).ok).toBe(false); expect((await q.batDauCaiMa(m.email, "sai-mat-khau")).ok).toBe(false);
    const r = await q.batDauCaiMa(m.email, m.matKhau); if (!r.ok) throw new Error(r.loi.ma);
    expect((await q.xacNhanMay(r.gt, "000000")).ok).toBe(false); expect(await q.vaiTro()).toBeNull();
    expect(await q.xacNhanMay(r.gt, "123456")).toMatchObject({ ok: true, gt: "giao-vien" });
  });
});
