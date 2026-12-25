import { describe, expect, it } from "vitest";
import { moThanhToanGiaLap, TAI_KHOAN_GIAO_VIEN_MAU, TAI_KHOAN_QUAN_TRI_MAU } from "../src/luu-tru/thanh-toan-gia-lap";
import { oExcel } from "../src/trang/quan-tri-chung";

/** Các việc quản trị thêm ngày 24/12/2026, trên bản giả lập (bản thật có pgTAP và thu-edge riêng). */
const vao = async (t = TAI_KHOAN_QUAN_TRI_MAU) => { const g = moThanhToanGiaLap(); await g.quanTri.dangNhap(t.email, t.matKhau, t.maHaiLop); return g; };
const LY = "Lý do đủ dài để ghi";
const goi = (g: Awaited<ReturnType<typeof vao>>) => [
  () => g.quanTri.tongQuan(), () => g.quanTri.chiTietNha("gia-dinh-mau-3"), () => g.quanTri.suaGhiChu("tai-khoan-mau-3", "a", "b"), () => g.quanTri.datKhoa("tai-khoan-mau-3", true, LY),
  () => g.quanTri.xoaTaiKhoan("tai-khoan-mau-3", "nhabong", LY), () => g.quanTri.hoanTien("b2e1d3", LY), () => g.quanTri.dsGoiQuanTri(),
  () => g.quanTri.suaGoi("00000000-0000-4000-8000-0000000000a2", { gia: 2000, soNgay: 1, hoanTien: "a", moTa: ["a"], dangBan: true }), () => g.quanTri.dsThongBao(), () => g.quanTri.dangThongBao("abc", "abc", 1), () => g.quanTri.goThongBao("x"), () => g.quanTri.nhatKy("tat-ca"),
];

describe("quyền", () => {
  it("giáo viên và người chưa đăng nhập bị từ chối ở mọi việc, dữ liệu không đổi", async () => {
    const gv = await vao(TAI_KHOAN_GIAO_VIEN_MAU); for (const v of goi(gv)) expect(await v()).toMatchObject({ ok: false, loi: { ma: "KHONG_CO_QUYEN" } });
    for (const v of goi(moThanhToanGiaLap())) expect(await v()).toMatchObject({ ok: false, loi: { ma: "HET_PHIEN" } });
    expect(gv.nhatKy().filter((x) => x.hanhDong !== "dang-nhap-quan-tri")).toEqual([]);
  });
});

describe("xoá, khoá, hoàn tiền", () => {
  it("xoá phải đúng tên và có lý do; nhật ký còn tên sau khi xoá", async () => {
    const { quanTri: q } = await vao();
    expect((await q.xoaTaiKhoan("tai-khoan-mau-3", "nhabon", LY)).ok).toBe(false); expect((await q.xoaTaiKhoan("tai-khoan-mau-3", "nhabong", "a")).ok).toBe(false);
    expect((await q.chiTietNha("gia-dinh-mau-3")).ok).toBe(true);
    expect((await q.xoaTaiKhoan("tai-khoan-mau-3", "nhabong", LY)).ok).toBe(true); expect((await q.chiTietNha("gia-dinh-mau-3")).ok).toBe(false);
    const nk = await q.nhatKy("tai-khoan"); expect(nk.ok && nk.gt.dong[0]).toMatchObject({ hanhDong: "xoa-tai-khoan", ve: "nhabong", lyDo: LY }); // dòng sau là lần đăng nhập
  });
  it("hoàn tiền trừ đúng số ngày của đơn, gọi lặp không trừ hai lần, sửa gói không đổi đơn cũ", async () => {
    const g = await vao(), GOI = "00000000-0000-4000-8000-0000000000a2", han = async () => { const r = await g.thanhToan.quyenDung(); return r.ok && r.gt.hetHanLuc ? Date.parse(r.gt.hetHanLuc) : 0; };
    const mua = async (k: string) => { const r = await g.thanhToan.taoDon(GOI, k); if (!r.ok) throw new Error("không tạo được đơn"); return r.gt.don.id; };
    const a = await mua("khoa-mot-1"), b = await mua("khoa-hai-2");
    await g.quanTri.suaGoi(GOI, { gia: 99000, soNgay: 90, hoanTien: "a", moTa: ["a"], dangBan: false });
    expect(g.giaLapCongTra(a)).toBe("da-mo-goi"); const mot = await han(); expect(g.giaLapCongTra(b)).toBe("da-mo-goi"); const hai = await han();
    expect(Math.round((hai - mot) / 86_400_000), "đơn cũ vẫn 30 ngày").toBe(30);
    await g.quanTri.hoanTien(b, LY); await g.quanTri.hoanTien(b, LY); expect(Math.abs((await han()) - mot)).toBeLessThan(2000);
    expect((await g.thanhToan.taoDon(GOI, "khoa-ba-33")).ok, "đã ngừng bán").toBe(false);
  });
});

it("thông báo: tối đa ba tin đang hiện, gỡ rồi đăng tiếp được, quá hạn thì phụ huynh không thấy", async () => {
  const g = await vao(); for (const t of ["Tin một", "Tin hai", "Tin ba"]) expect((await g.quanTri.dangThongBao(t, "Nội dung", 1)).ok).toBe(true);
  expect((await g.quanTri.dangThongBao("Tin bốn", "Nội dung", 1)).ok).toBe(false); await g.quanTri.goThongBao("tin-1"); expect((await g.quanTri.dangThongBao("Tin bốn", "Nội dung", 1)).ok).toBe(true);
  g.tuaThoiGian(2 * 86_400_000); expect(await g.thanhToan.thongBao()).toEqual({ ok: true, gt: [] });
});

it("ô Excel: không chạy thành công thức, giữ số 0 đầu của số điện thoại, dấu nháy và xuống dòng không làm lệch cột", () => {
  expect(oExcel("=1+1")).toBe(`"'=1+1"`); expect(oExcel("@a")).toBe(`"'@a"`); expect(oExcel("0912345678")).toBe(`"=""0912345678"""`); expect(oExcel(`a"b\nc\td`)).toBe(`"a""b c d"`); expect(oExcel(69000)).toBe("69000");
});
