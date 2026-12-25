import { afterEach, describe, expect, it, vi } from "vitest";
import {
  GIA_DINH_MAU_CUA_TOI, TAI_KHOAN_GIAO_VIEN_MAU, TAI_KHOAN_QUAN_TRI_MAU, moThanhToanGiaLap, type GiaLapThanhToan,
} from "../src/luu-tru/thanh-toan-gia-lap";
import type { KetQuaApi } from "../src/luu-tru/tai-khoan";
import type { DonVuaTao, Goi } from "../src/luu-tru/thanh-toan";

/**
 * Chặng 6, bản giả lập thanh toán và quản trị (C14, C15): làm lại đúng quy tắc của máy chủ để thử giao diện.
 * Mỗi test tự mở một bản giả lập mới. Số tiền và ngày trong đáp án viết tay (69 000 đ, 30 ngày), không lấy từ code.
 */

afterEach(() => vi.unstubAllGlobals());

const NGAY = 86_400_000, PHUT = 60_000;
const khoa = (() => { let n = 0; return () => `khoa-thu-${String(++n).padStart(4, "0")}`; })();

function lay<T>(kq: KetQuaApi<T>): T {
  if (!kq.ok) throw new Error(`mong thành công, nhận lỗi ${kq.loi.ma}: ${kq.loi.thongBao}`);
  return kq.gt;
}
function loiCua(kq: KetQuaApi<unknown>) {
  if (kq.ok) throw new Error("mong lỗi, nhận thành công");
  return kq.loi;
}
async function goi(g: GiaLapThanhToan, ma: "thang" | "nam"): Promise<Goi> {
  const x = lay(await g.thanhToan.dsGoi()).find((y) => y.ma === ma);
  if (!x) throw new Error(`không có gói ${ma}`);
  return x;
}
async function tao(g: GiaLapThanhToan, ma: "thang" | "nam" = "thang", k = khoa()): Promise<DonVuaTao> {
  return lay(await g.thanhToan.taoDon((await goi(g, ma)).id, k));
}
const dangNhapQuanTri = async (g: GiaLapThanhToan) => lay(await g.quanTri.dangNhap(TAI_KHOAN_QUAN_TRI_MAU.email, TAI_KHOAN_QUAN_TRI_MAU.matKhau, TAI_KHOAN_QUAN_TRI_MAU.maHaiLop));
const dangNhapGiaoVien = async (g: GiaLapThanhToan) => lay(await g.quanTri.dangNhap(TAI_KHOAN_GIAO_VIEN_MAU.email, TAI_KHOAN_GIAO_VIEN_MAU.matKhau, TAI_KHOAN_GIAO_VIEN_MAU.maHaiLop));
const hetHan = async (g: GiaLapThanhToan) => { const q = lay(await g.thanhToan.quyenDung()); return q.hetHanLuc ? Date.parse(q.hetHanLuc) : null; };

describe("các gói và giá do máy chủ quyết", () => {
  it("có ba gói, giá nguyên đồng: miễn phí 0 đ, tháng 69 000 đ trong 30 ngày, năm 590 000 đ trong 365 ngày, có điều kiện hoàn tiền", async () => {
    const g = moThanhToanGiaLap();
    const ds = lay(await g.thanhToan.dsGoi());
    expect(ds.map((x) => [x.ma, x.gia, x.soNgay])).toEqual([["mien-phi", 0, 0], ["thang", 69000, 30], ["nam", 590000, 365]]);
    for (const x of ds) { expect(Number.isInteger(x.gia)).toBe(true); expect(x.hoanTien).toMatch(/\S/); expect(x.moTa.length).toBeGreaterThan(0); }
    expect(g.thanhToan.coBackend).toBe(true);
  });

  it("trình duyệt sửa kết quả dsGoi (giá 1 đồng) thì lần sau và đơn mới vẫn theo giá máy chủ", async () => {
    const g = moThanhToanGiaLap();
    const ds = lay(await g.thanhToan.dsGoi());
    ds.forEach((x) => { x.gia = 1; x.moTa.length = 0; });
    expect((await goi(g, "thang")).gia).toBe(69000);
    const d = await tao(g, "thang");
    expect(d.don.soTien).toBe(69000);
  });

  it("taoDon chỉ nhận hai tham số; truyền thêm số tiền giả vẫn không đổi tiền của đơn", async () => {
    const g = moThanhToanGiaLap();
    expect(g.thanhToan.taoDon.length).toBe(2);
    const id = (await goi(g, "nam")).id;
    const d = lay(await (g.thanhToan.taoDon as unknown as (a: string, b: string, c: number) => Promise<KetQuaApi<DonVuaTao>>)(id, khoa(), 1));
    expect(d.don.soTien).toBe(590000);
    expect(d.noiDungQR).toContain("590000");
    expect(d.noiDungQR).not.toMatch(/\|1\|/);
  });

  it("giao diện của dịch vụ không có cách nào tự đánh dấu đã trả hay tự cấp gói", () => {
    const g = moThanhToanGiaLap();
    expect(Object.keys(g.thanhToan).sort()).toEqual(["coBackend", "datThamGiaThuong", "dsGoi", "guiBaoCau", "lichSuDon", "noiDungTraPhi", "quyenDung", "taoDon", "thongBao", "thuongCuaToi", "trangThaiDon"]);
    // Báo câu sai và mã xác thực trên web (25/12/2026): phụ huynh thêm guiBaoCau, quản trị thêm bảy việc, không việc nào đụng tới tiền hay gói. Xem tests/bao-cau.test.ts
    // Đợt quản trị mở rộng (24/12/2026) thêm 12 việc, đều chỉ quản trị gọi được: xem tests/quan-tri-them.test.ts
    // Thêm bốn việc của mục Tài khoản và VIP (24/12/2026): đều chỉ quản trị gọi được, xem tests/tai-khoan-cap.test.ts
    expect(Object.keys(g.quanTri).sort()).toEqual(["baoCao", "batDauCaiMa", "capGoi", "chiTietNha", "coBackend", "dangNhap", "dangThongBao", "dangXuat", "datKhoa", "datLaiMatKhau", "datVip", "dsBai", "dsBaoCau", "dsDon", "dsGoi", "dsGoiQuanTri", "dsMayXacThuc", "dsTaiKhoan", "dsThongBao", "dsThuong", "duyetBai", "goMay", "goThongBao", "hoanTien", "nhatKy", "suaGhiChu", "suaGoi", "taoTaiKhoan", "themMay", "tongQuan", "traoThuong", "vaiTro", "xacNhanMay", "xoaTaiKhoan", "xuLyBaoCau", "xuLyKhoan"]);
  });
});

describe("tạo đơn và khoá chống lặp", () => {
  it("đơn mới: chờ trả, đúng số tiền, mã đơn dạng KV-, hết hạn sau 15 phút, mã QR chứa mã đơn và số tiền", async () => {
    const g = moThanhToanGiaLap();
    const t0 = Date.now();
    const d = await tao(g, "thang");
    expect(d.don.trangThai).toBe("cho-tra");
    expect(d.don.soTien).toBe(69000);
    expect(d.maDon).toMatch(/^KV-[0-9A-F]{10}$/);
    expect(d.noiDungQR).toContain(d.maDon);
    expect(d.noiDungQR).toContain("69000");
    const han = Date.parse(d.don.hetHanThanhToanLuc);
    expect(han - Date.parse(d.don.taoLuc)).toBe(15 * PHUT);
    expect(Date.parse(d.don.taoLuc)).toBeGreaterThanOrEqual(t0 - 5);
  });

  it("cùng khoá chống lặp: trả lại đúng đơn cũ, lịch sử chỉ có một đơn, gửi mười lần cũng vậy", async () => {
    const g = moThanhToanGiaLap();
    const id = (await goi(g, "thang")).id, k = khoa();
    const a = lay(await g.thanhToan.taoDon(id, k));
    for (let i = 0; i < 10; i++) {
      const b = lay(await g.thanhToan.taoDon(id, k));
      expect(b.don.id).toBe(a.don.id);
      expect(b.maDon).toBe(a.maDon);
      expect(b.don.soTien).toBe(a.don.soTien);
    }
    expect(lay(await g.thanhToan.lichSuDon()).filter((d) => !d.id.startsWith("a1") && !d.id.startsWith("b2")).length).toBe(1);
  });

  it("gửi hai yêu cầu cùng lúc với cùng khoá cũng chỉ ra một đơn", async () => {
    const g = moThanhToanGiaLap();
    const id = (await goi(g, "thang")).id, k = khoa();
    const [a, b] = await Promise.all([g.thanhToan.taoDon(id, k), g.thanhToan.taoDon(id, k)]);
    expect(lay(a).don.id).toBe(lay(b).don.id);
    expect(lay(await g.thanhToan.lichSuDon()).filter((d) => d.id.startsWith("don-gia-lap")).length).toBe(1);
  });

  it("khoá khác thì đơn khác, mã đơn khác", async () => {
    const g = moThanhToanGiaLap();
    const a = await tao(g), b = await tao(g);
    expect(a.don.id).not.toBe(b.don.id);
    expect(a.maDon).not.toBe(b.maDon);
  });

  it("cùng khoá nhưng đổi sang gói khác: bị từ chối, không đổi đơn cũ", async () => {
    const g = moThanhToanGiaLap();
    const k = khoa();
    const a = lay(await g.thanhToan.taoDon((await goi(g, "thang")).id, k));
    const l = loiCua(await g.thanhToan.taoDon((await goi(g, "nam")).id, k));
    expect(l.ma).toBe("DU_LIEU_SAI");
    expect(lay(await g.thanhToan.trangThaiDon(a.don.id)).soTien).toBe(69000);
  });

  it("dữ liệu sai: khoá ngắn, khoá có ký tự lạ, gói không tồn tại, gói miễn phí", async () => {
    const g = moThanhToanGiaLap();
    const tra = (await goi(g, "thang")).id;
    const mienPhi = lay(await g.thanhToan.dsGoi()).find((x) => x.ma === "mien-phi")!.id;
    for (const k of ["", "ngan", "a".repeat(65), "co dau cach 123", "khoa;drop--", "khóa-tiếng-việt-1"])
      expect(loiCua(await g.thanhToan.taoDon(tra, k)).ma, JSON.stringify(k)).toBe("DU_LIEU_SAI");
    expect(loiCua(await g.thanhToan.taoDon("khong-co-goi", khoa())).ma).toBe("DU_LIEU_SAI");
    expect(loiCua(await g.thanhToan.taoDon(mienPhi, khoa())).ma).toBe("DU_LIEU_SAI");
    expect(lay(await g.thanhToan.lichSuDon()).filter((d) => d.id.startsWith("don-gia-lap"))).toHaveLength(0);
  });

  it("tối đa 3 đơn đang chờ trả; đơn thứ tư bị QUA_NHIEU; sau khi các đơn hết hạn thì tạo được lại", async () => {
    const g = moThanhToanGiaLap();
    await tao(g); await tao(g); await tao(g);
    const l = loiCua(await g.thanhToan.taoDon((await goi(g, "thang")).id, khoa()));
    expect(l.ma).toBe("QUA_NHIEU");
    g.tuaThoiGian(16 * PHUT);
    expect((await tao(g)).don.trangThai).toBe("cho-tra");
  });
});

describe("đơn của nhà khác không hiện ra", () => {
  it("đơn của nhà khác và đơn không tồn tại trả đúng cùng một lỗi (không cho biết đơn có tồn tại)", async () => {
    const g = moThanhToanGiaLap();
    await dangNhapQuanTri(g);
    const dsDon = lay(await g.quanTri.dsDon(false));
    const cuaNguoiKhac = dsDon.find((d) => d.giaDinhId !== GIA_DINH_MAU_CUA_TOI)!;
    const a = await g.thanhToan.trangThaiDon(cuaNguoiKhac.id);
    const b = await g.thanhToan.trangThaiDon("khong-co-don-nay");
    expect(a.ok).toBe(false);
    expect(a).toEqual(b);
    expect(loiCua(a).ma).toBe("KHONG_CO_QUYEN");
  });

  it("lịch sử của phụ huynh không chứa đơn nhà khác và không lộ lý do chờ kiểm tra hay mã gia đình khác", async () => {
    const g = moThanhToanGiaLap();
    await tao(g);
    const ds = lay(await g.thanhToan.lichSuDon());
    expect(ds.length).toBe(1);
    expect(JSON.stringify(ds)).not.toMatch(/gia-dinh-mau-[23]|lyDo|giaDinhId/);
  });
});

describe("thanh toán qua cổng giả lập", () => {
  it("trả đúng tiền, đúng hạn: mở gói 30 ngày, đơn thành da-tra, lịch sử có ngày hết hạn gói", async () => {
    const g = moThanhToanGiaLap();
    const d = await tao(g, "thang");
    expect(lay(await g.thanhToan.quyenDung()).conGoi).toBe(false);
    const t0 = Date.now();
    expect(g.giaLapCongTra(d.don.id)).toBe("da-mo-goi");
    const q = lay(await g.thanhToan.quyenDung());
    expect(q).toMatchObject({ conGoi: true, sapHet: false });
    expect(Math.abs(Date.parse(q.hetHanLuc!) - (t0 + 30 * NGAY))).toBeLessThan(5000);
    const don = lay(await g.thanhToan.trangThaiDon(d.don.id));
    expect(don.trangThai).toBe("da-tra");
    expect(don.goiHetHanLuc).toBe(q.hetHanLuc);
    expect(lay(await g.thanhToan.lichSuDon()).find((x) => x.id === d.don.id)?.goiHetHanLuc).toBe(q.hetHanLuc);
  });

  it("gói năm mở 365 ngày", async () => {
    const g = moThanhToanGiaLap();
    const d = await tao(g, "nam"), t0 = Date.now();
    expect(g.giaLapCongTra(d.don.id)).toBe("da-mo-goi");
    expect(Math.abs((await hetHan(g))! - (t0 + 365 * NGAY))).toBeLessThan(5000);
  });

  it("gửi lặp: lần hai trở đi là trung-lap, hạn gói không dài thêm, đơn không đổi", async () => {
    const g = moThanhToanGiaLap();
    const d = await tao(g);
    expect(g.giaLapCongTra(d.don.id)).toBe("da-mo-goi");
    const han = await hetHan(g);
    for (let i = 0; i < 5; i++) expect(g.giaLapCongTra(d.don.id), `lần ${i + 2}`).toBe("trung-lap");
    for (let i = 0; i < 3; i++) expect(g.giaLapCongTraSoTien(d.don.id, 69000, `GD-${d.don.id}`)).toBe("trung-lap");
    expect(await hetHan(g)).toBe(han);
    expect(lay(await g.thanhToan.trangThaiDon(d.don.id)).trangThai).toBe("da-tra");
  });

  it("sai số tiền (thiếu, thừa, 0, lệch 1 đồng): chờ kiểm tra, KHÔNG mở gói, đơn chuyển cho-kiem-tra", async () => {
    for (const tien of [0, 1, 68999, 69001, 138000, 590000]) {
      const g = moThanhToanGiaLap();
      const d = await tao(g, "thang");
      expect(g.giaLapCongTraSoTien(d.don.id, tien), String(tien)).toBe("cho-kiem-tra");
      expect(lay(await g.thanhToan.quyenDung()).conGoi, String(tien)).toBe(false);
      expect(lay(await g.thanhToan.trangThaiDon(d.don.id)).trangThai, String(tien)).toBe("cho-kiem-tra");
    }
  });

  it("đơn đã vào chờ kiểm tra thì khoản trả đúng đến sau (mã giao dịch mới) cũng không tự mở gói", async () => {
    const g = moThanhToanGiaLap();
    const d = await tao(g);
    expect(g.giaLapCongTraSoTien(d.don.id, 60000, "GD-lan-1")).toBe("cho-kiem-tra");
    expect(g.giaLapCongTraSoTien(d.don.id, 69000, "GD-lan-2")).toBe("cho-kiem-tra");
    expect(lay(await g.thanhToan.quyenDung()).conGoi).toBe(false);
  });

  it("gửi lặp cùng mã giao dịch đã bị chờ kiểm tra, lần này đổi số tiền cho đúng: vẫn không mở gói (trung-lap)", async () => {
    const g = moThanhToanGiaLap();
    const d = await tao(g);
    expect(g.giaLapCongTraSoTien(d.don.id, 1000, "GD-x1")).toBe("cho-kiem-tra");
    expect(g.giaLapCongTraSoTien(d.don.id, 69000, "GD-x1")).toBe("trung-lap");
    expect(lay(await g.thanhToan.quyenDung()).conGoi).toBe(false);
  });

  it("đến trễ: quá 45 phút (hạn 15, chờ thêm 30) thì chờ kiểm tra, không mở gói; phút 14 và phút 20 thì còn kịp", async () => {
    const tre = moThanhToanGiaLap();
    const d1 = await tao(tre);
    tre.tuaThoiGian(45 * PHUT + 1000);
    expect(tre.giaLapCongTra(d1.don.id)).toBe("cho-kiem-tra");
    expect(lay(await tre.thanhToan.quyenDung()).conGoi).toBe(false);
    expect(lay(await tre.thanhToan.trangThaiDon(d1.don.id)).trangThai).toBe("cho-kiem-tra");

    const kip = moThanhToanGiaLap();
    const d2 = await tao(kip);
    kip.tuaThoiGian(14 * PHUT);
    expect(kip.giaLapCongTra(d2.don.id)).toBe("da-mo-goi");
    const d3 = await tao(kip);
    kip.tuaThoiGian(20 * PHUT);
    expect(lay(await kip.thanhToan.trangThaiDon(d3.don.id)).trangThai).toBe("het-han");
    expect(kip.giaLapCongTra(d3.don.id)).toBe("da-mo-goi");
    expect(lay(await kip.thanhToan.quyenDung()).conGoi).toBe(true);
  });

  it("đơn hết hạn mà chưa ai trả: trạng thái het-han, không có gói", async () => {
    const g = moThanhToanGiaLap();
    const d = await tao(g);
    g.tuaThoiGian(16 * PHUT);
    expect(lay(await g.thanhToan.trangThaiDon(d.don.id)).trangThai).toBe("het-han");
    expect(lay(await g.thanhToan.quyenDung()).conGoi).toBe(false);
  });

  it("nhận thêm một khoản (mã giao dịch mới) cho đơn đã trả: chờ kiểm tra, hạn gói không đổi", async () => {
    const g = moThanhToanGiaLap();
    const d = await tao(g);
    g.giaLapCongTra(d.don.id);
    const han = await hetHan(g);
    expect(g.giaLapCongTraSoTien(d.don.id, 69000, "GD-khoan-thu-hai")).toBe("cho-kiem-tra");
    expect(await hetHan(g)).toBe(han);
    expect(lay(await g.thanhToan.trangThaiDon(d.don.id)).trangThai).toBe("da-tra");
  });

  it("mã đơn không tồn tại: chờ kiểm tra, không có gói", async () => {
    const g = moThanhToanGiaLap();
    expect(g.giaLapCongTra("khong-co-don")).toBe("cho-kiem-tra");
    expect(g.giaLapCongTraSoTien("khong-co-don", 69000)).toBe("cho-kiem-tra");
    expect(lay(await g.thanhToan.quyenDung()).conGoi).toBe(false);
  });

  it("trả hai đơn: hạn cộng dồn từ hạn cũ, không mất ngày đã trả", async () => {
    const g = moThanhToanGiaLap();
    const a = await tao(g), b = await tao(g);
    g.giaLapCongTra(a.don.id);
    const han1 = (await hetHan(g))!;
    g.giaLapCongTra(b.don.id);
    expect((await hetHan(g))! - han1).toBe(30 * NGAY);
  });

  it("gói đã hết hạn rồi mua lại: tính từ bây giờ, không cộng thời gian đã hết", async () => {
    const g = moThanhToanGiaLap();
    g.giaLapCongTra((await tao(g)).don.id);
    g.tuaThoiGian(40 * NGAY);
    expect(lay(await g.thanhToan.quyenDung()).conGoi).toBe(false);
    const d2 = await tao(g);
    const t = Date.now();
    g.giaLapCongTra(d2.don.id);
    // đồng hồ giả lập đã tua 40 ngày: bây giờ của máy chủ = t + 40 ngày
    expect(Math.abs((await hetHan(g))! - (t + 40 * NGAY + 30 * NGAY))).toBeLessThan(5000);
  });

  it("hai bản giả lập không dùng chung trạng thái: trả ở bản này, bản kia không có gói", async () => {
    const a = moThanhToanGiaLap(), b = moThanhToanGiaLap();
    a.giaLapCongTra((await tao(a)).don.id);
    expect(lay(await a.thanhToan.quyenDung()).conGoi).toBe(true);
    expect(lay(await b.thanhToan.quyenDung()).conGoi).toBe(false);
    expect(lay(await b.thanhToan.lichSuDon())).toHaveLength(0);
  });
});

describe("hết hạn gói", () => {
  it("sắp hết (còn dưới 7 ngày) thì nhắc, hết hạn thì khoá nhưng đơn và ngày hết hạn vẫn xem được", async () => {
    const g = moThanhToanGiaLap();
    const d = await tao(g);
    g.giaLapCongTra(d.don.id);
    g.tuaThoiGian(22 * NGAY);
    expect(lay(await g.thanhToan.quyenDung())).toMatchObject({ conGoi: true, sapHet: false });
    g.tuaThoiGian(2 * NGAY);
    expect(lay(await g.thanhToan.quyenDung())).toMatchObject({ conGoi: true, sapHet: true });
    g.tuaThoiGian(7 * NGAY);
    const q = lay(await g.thanhToan.quyenDung());
    expect(q.conGoi).toBe(false);
    expect(q.sapHet).toBe(false);
    const don = lay(await g.thanhToan.lichSuDon()).find((x) => x.id === d.don.id)!;
    expect(don.trangThai).toBe("da-tra");
    expect(don.goiHetHanLuc).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("gói không tự gia hạn: hết hạn rồi thì không tự sinh đơn mới", async () => {
    const g = moThanhToanGiaLap();
    g.giaLapCongTra((await tao(g)).don.id);
    const truoc = lay(await g.thanhToan.lichSuDon()).length;
    g.tuaThoiGian(400 * NGAY);
    expect(lay(await g.thanhToan.quyenDung()).conGoi).toBe(false);
    expect(lay(await g.thanhToan.lichSuDon()).length).toBe(truoc);
  });
});

describe("quản trị: đăng nhập hai lớp", () => {
  it("chưa đăng nhập: không có vai trò, mọi thao tác trả HET_PHIEN", async () => {
    const g = moThanhToanGiaLap();
    expect(await g.quanTri.vaiTro()).toBeNull();
    expect(loiCua(await g.quanTri.dsDon(false)).ma).toBe("HET_PHIEN");
    expect(loiCua(await g.quanTri.dsBai("")).ma).toBe("HET_PHIEN");
    expect(loiCua(await g.quanTri.duyetBai("T3-04", 2, "duyet", "")).ma).toBe("HET_PHIEN");
    expect(loiCua(await g.quanTri.capGoi(GIA_DINH_MAU_CUA_TOI, (await goi(g, "thang")).id, "Lý do hợp lệ")).ma).toBe("HET_PHIEN");
    expect(lay(await g.thanhToan.quyenDung()).conGoi).toBe(false);
  });

  it("sai email, sai mật khẩu, sai mã hai lớp, thiếu mã: cùng một lỗi, không cho biết sai phần nào, không đăng nhập được", async () => {
    const g = moThanhToanGiaLap();
    const t = TAI_KHOAN_QUAN_TRI_MAU;
    const thu = [
      await g.quanTri.dangNhap("khong-co@mau.local", t.matKhau, t.maHaiLop),
      await g.quanTri.dangNhap(t.email, "sai-mat-khau", t.maHaiLop),
      await g.quanTri.dangNhap(t.email, t.matKhau, "000000"),
      await g.quanTri.dangNhap(t.email, t.matKhau, ""),
      await g.quanTri.dangNhap(t.email, "", ""),
      await g.quanTri.dangNhap("", "", ""),
    ];
    for (const k of thu) expect(loiCua(k).ma).toBe("KHONG_CO_QUYEN");
    for (const k of thu) expect(k).toEqual(thu[0]);
    expect(await g.quanTri.vaiTro()).toBeNull();
  });

  it("đăng nhập đúng thì có vai trò; đăng xuất thì mất vai trò và mất quyền", async () => {
    const g = moThanhToanGiaLap();
    expect(await dangNhapQuanTri(g)).toBe("quan-tri");
    expect(await g.quanTri.vaiTro()).toBe("quan-tri");
    await g.quanTri.dangXuat();
    expect(await g.quanTri.vaiTro()).toBeNull();
    expect(loiCua(await g.quanTri.dsDon(false)).ma).toBe("HET_PHIEN");
  });

  it("tài khoản phụ huynh thường không đăng nhập được vào quản trị", async () => {
    const g = moThanhToanGiaLap();
    expect(loiCua(await g.quanTri.dangNhap("phu-huynh@mau.local", "mat-khau-mau-123", "123456")).ma).toBe("KHONG_CO_QUYEN");
    expect(await g.quanTri.vaiTro()).toBeNull();
  });
});

describe("quản trị cấp gói", () => {
  it("quản trị cấp gói cho gia đình mình kèm lý do: có gói, hạn đúng 30 ngày, ghi nhật ký có lý do", async () => {
    const g = moThanhToanGiaLap();
    await dangNhapQuanTri(g);
    const t0 = Date.now();
    const r = lay(await g.quanTri.capGoi(GIA_DINH_MAU_CUA_TOI, (await goi(g, "thang")).id, "Chuyển khoản bị sai nội dung, đã đối chiếu sao kê"));
    expect(Math.abs(Date.parse(r.hetHanLuc) - (t0 + 30 * NGAY))).toBeLessThan(5000);
    expect(lay(await g.thanhToan.quyenDung()).conGoi).toBe(true);
    const nk = g.nhatKy().filter((x) => x.hanhDong === "cap-goi");
    expect(nk).toHaveLength(1);
    expect(JSON.stringify(nk[0].chiTiet)).toContain("đối chiếu sao kê");
    expect(nk[0].nguoi).toBe("quan-tri");
  });

  it("thiếu lý do hoặc lý do quá ngắn, quá dài, gói miễn phí, gia đình rỗng: bị từ chối và KHÔNG cấp gói", async () => {
    const g = moThanhToanGiaLap();
    await dangNhapQuanTri(g);
    const thang = (await goi(g, "thang")).id, mienPhi = lay(await g.thanhToan.dsGoi()).find((x) => x.ma === "mien-phi")!.id;
    for (const [gd, id, ly] of [[GIA_DINH_MAU_CUA_TOI, thang, ""], [GIA_DINH_MAU_CUA_TOI, thang, "    "], [GIA_DINH_MAU_CUA_TOI, thang, "ngắn"], [GIA_DINH_MAU_CUA_TOI, thang, "x".repeat(501)],
      [GIA_DINH_MAU_CUA_TOI, mienPhi, "Lý do đầy đủ"], [GIA_DINH_MAU_CUA_TOI, "khong-co", "Lý do đầy đủ"], ["", thang, "Lý do đầy đủ"]] as const)
      expect(loiCua(await g.quanTri.capGoi(gd, id, ly)).ma, `${gd}|${id}|${ly.slice(0, 8)}`).toBe("DU_LIEU_SAI");
    expect(lay(await g.thanhToan.quyenDung()).conGoi).toBe(false);
    expect(g.nhatKy().filter((x) => x.hanhDong === "cap-goi")).toHaveLength(0);
  });

  it("cấp gói xử lý luôn đơn đang chờ kiểm tra của gia đình đó", async () => {
    const g = moThanhToanGiaLap();
    const d = await tao(g);
    g.giaLapCongTraSoTien(d.don.id, 1000);
    await dangNhapQuanTri(g);
    expect(lay(await g.quanTri.dsDon(true)).some((x) => x.id === d.don.id)).toBe(true);
    lay(await g.quanTri.capGoi(GIA_DINH_MAU_CUA_TOI, (await goi(g, "thang")).id, "Đã đối chiếu, khách trả thiếu"));
    expect(lay(await g.thanhToan.trangThaiDon(d.don.id)).trangThai).toBe("da-tra");
    expect(lay(await g.quanTri.dsDon(true)).some((x) => x.id === d.don.id)).toBe(false);
  });

  it("danh sách chờ xử lý có lý do và mã gia đình; đơn bình thường chờ trả không lọt vào danh sách chờ xử lý", async () => {
    const g = moThanhToanGiaLap();
    const d = await tao(g);
    await dangNhapQuanTri(g);
    const cho = lay(await g.quanTri.dsDon(true));
    expect(cho.length).toBeGreaterThan(0);
    for (const x of cho) { expect(x.trangThai).toBe("cho-kiem-tra"); expect(x.lyDoChoKiemTra).toMatch(/\S/); expect(x.giaDinhId).toMatch(/\S/); }
    expect(cho.some((x) => x.id === d.don.id)).toBe(false);
    expect(lay(await g.quanTri.dsDon(false)).some((x) => x.id === d.don.id)).toBe(true);
  });

  it("khoản không gắn đơn: đánh dấu xử lý thì rời danh sách chờ, vẫn thấy khi xem tất cả, gọi lặp chỉ một dòng nhật ký", async () => {
    const g = moThanhToanGiaLap();
    g.giaLapCongTraSoTien("KV-FFFFFFFFFF", 69000, "GD-la");
    const maLoi = (p: Promise<void>) => p.then(() => "ok", (e: { loi: { ma: string } }) => e.loi.ma);
    const lyDo = "Đã hoàn lại tiền cho người chuyển";
    expect(await maLoi(g.quanTri.xuLyKhoan("GD-la", lyDo))).toBe("HET_PHIEN");
    await dangNhapGiaoVien(g);
    expect(await maLoi(g.quanTri.xuLyKhoan("GD-la", lyDo))).toBe("KHONG_CO_QUYEN");
    await dangNhapQuanTri(g);
    expect(await maLoi(g.quanTri.xuLyKhoan("GD-la", "  x "))).toBe("DU_LIEU_SAI");
    expect(await maLoi(g.quanTri.xuLyKhoan("GD-khong-co", lyDo))).toBe("DU_LIEU_SAI");
    const tim = async (cho: boolean) => lay(await g.quanTri.dsDon(cho)).find((x) => x.maGiaoDich === "GD-la");
    expect(await tim(true)).toMatchObject({ khongGanDon: true, maDon: "KV-FFFFFFFFFF", soTien: 69000 });
    expect(await maLoi(g.quanTri.xuLyKhoan("GD-la", lyDo))).toBe("ok");
    expect(await maLoi(g.quanTri.xuLyKhoan("GD-la", lyDo))).toBe("ok");
    expect(await tim(true)).toBeUndefined();
    expect((await tim(false))?.daXuLy).toBe(true);
    expect(g.nhatKy().filter((x) => x.hanhDong === "xu-ly-khoan")).toHaveLength(1);
  });
});

describe("giáo viên: chỉ duyệt nội dung", () => {
  it("giáo viên đăng nhập được với vai trò giao-vien", async () => {
    const g = moThanhToanGiaLap();
    expect(await dangNhapGiaoVien(g)).toBe("giao-vien");
    expect(await g.quanTri.vaiTro()).toBe("giao-vien");
  });

  it("giáo viên KHÔNG thấy đơn hàng, dù chỉ xem danh sách chờ xử lý", async () => {
    const g = moThanhToanGiaLap();
    await tao(g);
    await dangNhapGiaoVien(g);
    for (const cho of [true, false]) {
      const kq = await g.quanTri.dsDon(cho);
      expect(loiCua(kq).ma, String(cho)).toBe("KHONG_CO_QUYEN");
      expect(JSON.stringify(kq)).not.toMatch(/gia-dinh-mau|KV-|soTien/);
    }
  });

  it("giáo viên KHÔNG cấp được gói: lỗi KHONG_CO_QUYEN, gói không mở, việc từ chối được ghi nhật ký", async () => {
    const g = moThanhToanGiaLap();
    await dangNhapGiaoVien(g);
    const thang = (await goi(g, "thang")).id;
    for (const gd of [GIA_DINH_MAU_CUA_TOI, "gia-dinh-mau-2"])
      expect(loiCua(await g.quanTri.capGoi(gd, thang, "Giáo viên thử cấp gói cho bạn")).ma, gd).toBe("KHONG_CO_QUYEN");
    expect(lay(await g.thanhToan.quyenDung()).conGoi).toBe(false);
    expect(g.nhatKy().filter((x) => x.hanhDong === "cap-goi")).toHaveLength(0);
    expect(g.nhatKy().filter((x) => x.hanhDong === "cap-goi-bi-tu-choi").length).toBeGreaterThan(0);
  });

  it("giáo viên cấp gói thử rồi quản trị xem đơn: đơn chờ kiểm tra của nhà khác vẫn chờ (giáo viên không xử lý được)", async () => {
    const g = moThanhToanGiaLap();
    await dangNhapGiaoVien(g);
    await g.quanTri.capGoi("gia-dinh-mau-2", (await goi(g, "thang")).id, "Giáo viên thử xử lý đơn");
    await g.quanTri.dangXuat();
    await dangNhapQuanTri(g);
    const don = lay(await g.quanTri.dsDon(true)).find((x) => x.giaDinhId === "gia-dinh-mau-2");
    expect(don?.trangThai).toBe("cho-kiem-tra");
  });

  it("giáo viên duyệt bài được, danh sách bài không chứa dữ liệu gia đình hay kết quả học của bé", async () => {
    const g = moThanhToanGiaLap();
    await dangNhapGiaoVien(g);
    const ds = lay(await g.quanTri.dsBai(""));
    expect(ds.length).toBeGreaterThan(0);
    expect(JSON.stringify(ds)).not.toMatch(/giaDinh|soTien|KV-|bietDanh|email/i);
    const cho = ds.find((b) => b.trangThai === "cho-duyet")!;
    const kq = lay(await g.quanTri.duyetBai(cho.maBai, cho.phienBan, "duyet", ""));
    expect(kq.trangThai).toBe("da-duyet");
    expect(g.nhatKy().some((x) => x.hanhDong === "duyet-bai" && x.doiTuong === cho.maBai && x.nguoi === "giao-vien")).toBe(true);
  });

  it("trả lại bài mà không ghi chú: bị từ chối, trạng thái bài không đổi", async () => {
    const g = moThanhToanGiaLap();
    await dangNhapGiaoVien(g);
    const cho = lay(await g.quanTri.dsBai("")).find((b) => b.trangThai === "cho-duyet")!;
    for (const ghi of ["", "  ", "ab"]) expect(loiCua(await g.quanTri.duyetBai(cho.maBai, cho.phienBan, "tra-lai", ghi)).ma, JSON.stringify(ghi)).toBe("DU_LIEU_SAI");
    expect(lay(await g.quanTri.dsBai(cho.maBai)).find((b) => b.maBai === cho.maBai && b.phienBan === cho.phienBan)?.trangThai).toBe("cho-duyet");
  });

  it("duyệt bài không tồn tại hoặc quyết định lạ: DU_LIEU_SAI", async () => {
    const g = moThanhToanGiaLap();
    await dangNhapQuanTri(g);
    expect(loiCua(await g.quanTri.duyetBai("T9-99", 1, "duyet", "")).ma).toBe("DU_LIEU_SAI");
    expect(loiCua(await g.quanTri.duyetBai("T3-04", 2, "xoa" as unknown as "duyet", "")).ma).toBe("DU_LIEU_SAI");
  });
});

describe("nhật ký quản trị và quyền riêng tư", () => {
  it("mọi thao tác quản trị đều có dòng nhật ký có người làm và giờ; nhật ký không chứa email, mật khẩu hay mã hai lớp", async () => {
    const g = moThanhToanGiaLap();
    await dangNhapQuanTri(g);
    await g.quanTri.dsDon(false);
    await g.quanTri.dsBai("");
    await g.quanTri.duyetBai("T3-04", 2, "duyet", "");
    await g.quanTri.capGoi(GIA_DINH_MAU_CUA_TOI, (await goi(g, "nam")).id, "Cấp bù do lỗi cổng thanh toán");
    const hanhDong = g.nhatKy().map((x) => x.hanhDong);
    expect(hanhDong).toEqual(expect.arrayContaining(["dang-nhap-quan-tri", "xem-don", "duyet-bai", "cap-goi"]));
    for (const x of g.nhatKy()) { expect(x.nguoi).toMatch(/\S/); expect(Date.parse(x.luc)).not.toBeNaN(); }
    const tho = JSON.stringify(g.nhatKy());
    expect(tho).not.toContain(TAI_KHOAN_QUAN_TRI_MAU.email);
    expect(tho).not.toContain(TAI_KHOAN_QUAN_TRI_MAU.matKhau);
    expect(tho).not.toContain(TAI_KHOAN_QUAN_TRI_MAU.maHaiLop);
  });
});

describe("mọi lỗi đúng dạng C15, không gọi mạng", () => {
  it("lỗi có ma thuộc danh sách, thongBao không rỗng, thuLai là boolean; không có yêu cầu mạng nào", async () => {
    const fetchGia = vi.fn(() => { throw new Error("không được gọi mạng"); });
    vi.stubGlobal("fetch", fetchGia);
    const g = moThanhToanGiaLap();
    const hop = ["HET_PHIEN", "KHONG_CO_QUYEN", "CHUA_DONG_Y", "DU_LIEU_SAI", "QUA_NHIEU", "HET_GOI", "SAI_SO_TIEN", "LOI_MAY_CHU"];
    const loi = [
      await g.thanhToan.taoDon("x", "ngan"), await g.thanhToan.trangThaiDon("x"), await g.quanTri.dsDon(true),
      await g.quanTri.dangNhap("a@b.vn", "x", "1"), await g.quanTri.dsBai(""),
    ];
    for (const k of loi) {
      const l = loiCua(k);
      expect(hop).toContain(l.ma);
      expect(l.thongBao).toMatch(/\S/);
      expect(typeof l.thuLai).toBe("boolean");
    }
    await tao(g); await dangNhapQuanTri(g); await g.quanTri.dsDon(false);
    expect(fetchGia).not.toHaveBeenCalled();
  });
});
