import type { KetQuaApi, LoiApi } from "./tai-khoan";
import { DANG_TEN } from "./ten-dang-nhap";
import { khoanKhongGanDon, LoiXuLyKhoan } from "./thanh-toan";
import type {
  BaiChoDuyet, DichVuQuanTri, DichVuThanhToan, DonHang, DonQuanTri, DonVuaTao, Goi, KetQuaThongBao, TaiKhoanPh, BeDaThuong, DongNhatKy, GoiQuanTri, NhomNhatKy, CauBiBao, MayMoi, MayXacThuc, ThongBaoQuanTri, UngVien, TrangThaiDon, VaiTroQuanTri,
} from "./thanh-toan";

/**
 * Bản GIẢ LẬP của thanh toán và quản trị, chạy trong bộ nhớ (không localStorage, không mạng) để thử giao diện và test.
 * Mọi quy tắc của máy chủ được làm lại ở đây: số tiền do "máy chủ" tính, đơn hết hạn sau 15 phút, gửi lặp chỉ xử lý một lần,
 * trả trễ hoặc sai tiền thì chờ kiểm tra và không mở gói, giáo viên không cấp được gói, mọi thao tác quản trị ghi nhật ký.
 * Tải lại trang là mọi thứ về trạng thái ban đầu. Không dùng ở bản phát hành thật.
 */

const tienViet = (n: number) => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");
export const TAI_KHOAN_QUAN_TRI_MAU = { email: "quan-tri@mau.local", matKhau: "mat-khau-mau-123", maHaiLop: "123456", vaiTro: "quan-tri" as VaiTroQuanTri };
export const TAI_KHOAN_GIAO_VIEN_MAU = { email: "giao-vien@mau.local", matKhau: "mat-khau-mau-123", maHaiLop: "123456", vaiTro: "giao-vien" as VaiTroQuanTri };
/** Giáo viên mới, chưa cài ứng dụng xác thực. Mọi điện thoại trong bản giả lập đều có mã 123456. */
export const TAI_KHOAN_CHUA_CAI_MA_MAU = { email: "giao-vien-moi@mau.local", matKhau: "mat-khau-mau-123", vaiTro: "giao-vien" as VaiTroQuanTri };
/** Mã gia đình của phụ huynh đang thử trong bản giả lập */
export const GIA_DINH_MAU_CUA_TOI = "gia-dinh-mau-cua-toi";

export interface NhatKyGiaLap { hanhDong: string; doiTuong: string; nguoi: string; luc: string; chiTiet: Record<string, unknown> }

const PHUT_HET_HAN_DON = 15;
const TOI_DA_DON_CHO = 3;
const MS_NGAY = 86_400_000;
const SO_TK_HIEN_THI = "••••0000";

const GOI_MAU: Goi[] = [
  { id: "00000000-0000-4000-8000-0000000000a1", ma: "mien-phi", ten: "Miễn phí", gia: 0, soNgay: 0,
    hoanTien: "Không thu tiền nên không có hoàn tiền.",
    moTa: ["Các bài đã duyệt dành cho học miễn phí", "Học thử không cần tài khoản", "Tiến độ lưu trên máy, đồng bộ khi có tài khoản"] },
  { id: "00000000-0000-4000-8000-0000000000a2", ma: "thang", ten: "Gói tháng", gia: 69000, soNgay: 30,
    hoanTien: "Hoàn lại toàn bộ tiền nếu phụ huynh báo trong 7 ngày đầu kể từ ngày trả.",
    moTa: ["Mở toàn bộ bài trả phí đã duyệt trong 30 ngày", "Không tự gia hạn, sắp hết hạn sẽ nhắc phụ huynh", "Hết hạn vẫn giữ tiến độ và xem được báo cáo cũ"] },
  { id: "00000000-0000-4000-8000-0000000000a3", ma: "nam", ten: "Gói năm", gia: 590000, soNgay: 365,
    hoanTien: "Hoàn lại toàn bộ tiền nếu phụ huynh báo trong 7 ngày đầu kể từ ngày trả.",
    moTa: ["Mở toàn bộ bài trả phí đã duyệt trong 365 ngày", "Tiết kiệm hơn gói tháng", "Không tự gia hạn, sắp hết hạn sẽ nhắc phụ huynh", "Hết hạn vẫn giữ tiến độ và xem được báo cáo cũ"] },
];

const loi = (ma: LoiApi["ma"], thongBao: string, thuLai = false): LoiApi => ({ ma, thongBao, thuLai });
const loiChuaDn = loi("HET_PHIEN", "Phụ huynh cần đăng nhập lại.");
const loiKhongQuyen = loi("KHONG_CO_QUYEN", "Không có quyền với yêu cầu này.");
const loiDuLieu = loi("DU_LIEU_SAI", "Dữ liệu gửi lên không đúng.");
const ok = <T>(gt: T): KetQuaApi<T> => ({ ok: true, gt });
const sai = <T>(l: LoiApi): KetQuaApi<T> => ({ ok: false, loi: l });

interface DonTrong extends Omit<DonHang, "taoLuc" | "hetHanThanhToanLuc" | "goiHetHanLuc"> {
  maDon: string; giaDinhId: string; khoa: string; tao: number; hetHan: number; goiHetHan?: number; lyDo?: string;
  /** mã giao dịch của cổng cho đơn này (chỉ giả lập) */
  daNhanGiaoDich: boolean;
  /** Số ngày chụp lúc tạo đơn: sửa gói sau đó không đổi đơn cũ */ soNgay: number;
  hoan?: number;
}
interface BaiTrong extends BaiChoDuyet { cauCho: number }

export interface GiaLapThanhToan {
  thanhToan: DichVuThanhToan;
  quanTri: DichVuQuanTri;
  /** Đẩy đồng hồ của "máy chủ" đi tới ms mili giây, để thử đơn hết hạn và gói sắp hết mà không phải chờ */
  tuaThoiGian(ms: number): void;
  /** Cổng thanh toán giả "báo đã nhận tiền" đúng số tiền của đơn (đúng chữ ký). Gọi lần hai cho cùng đơn trả "trung-lap". */
  giaLapCongTra(donId: string): KetQuaThongBao;
  /** Như giaLapCongTra nhưng với số tiền tuỳ ý (để thử sai tiền). */
  giaLapCongTraSoTien(donId: string, soTien: number, maGiaoDich?: string): KetQuaThongBao;
  /** Nhật ký quản trị (chỉ đọc), để test */
  nhatKy(): readonly NhatKyGiaLap[];
}

export function moThanhToanGiaLap(): GiaLapThanhToan {
  let lech = 0;
  const goiMau = GOI_MAU.map((g) => ({ ...g, moTa: [...g.moTa], dangBan: true })); // quản trị sửa được, nên mỗi lần mở là một bản riêng
  const bayGio = () => Date.now() + lech;
  const iso = (ms: number) => new Date(ms).toISOString();

  const dsDon: DonTrong[] = [];
  const theoKhoa = new Map<string, DonTrong>();
  const giaoDichDaNhan = new Set<string>();
  /** Tiền đã nhận nhưng mã đơn không khớp đơn nào: chờ người xử lý (C14) */
  const khoanLa: DonQuanTri[] = [];
  let demDon = 0;
  let quyenHetHan = 0; // ms, 0 = không có gói
  const nhatKyLuu: NhatKyGiaLap[] = [];
  let vaiTroHienTai: VaiTroQuanTri | null = null;

  const baiMau: BaiTrong[] = [
    { maBai: "T3-04", phienBan: 2, tieuDe: "Nhân số có hai chữ số với số có một chữ số", trangThai: "cho-duyet", cauCho: 12 },
    { maBai: "V2-07", phienBan: 1, tieuDe: "Từ chỉ hoạt động", trangThai: "cho-duyet", cauCho: 8 },
    { maBai: "A3-02", phienBan: 1, tieuDe: "Animals at the farm", trangThai: "cho-duyet", cauCho: 10 },
    { maBai: "T1-05", phienBan: 3, tieuDe: "Phép cộng trong phạm vi 10", trangThai: "da-duyet", cauCho: 0 },
    { maBai: "X4-01", phienBan: 1, tieuDe: "Nước và vòng tuần hoàn của nước", trangThai: "tra-lai", ghiChu: "Cần sửa lại câu 3, đáp án chưa rõ.", cauCho: 4 },
  ];

  // Hai đơn của gia đình khác để quản trị có việc: một chờ kiểm tra (sai tiền), một đã trả
  function donMauKhac(id: string, giaDinhId: string, goi: Goi, trangThai: TrangThaiDon, truocMs: number, lyDo?: string): DonTrong {
    const tao = bayGio() - truocMs;
    return {
      id, goiId: goi.id, tenGoi: goi.ten, soTien: goi.gia, trangThai, maDon: `KV-${id.toUpperCase().replace(/[^0-9A-F]/g, "0").padEnd(10, "0").slice(0, 10)}`,
      giaDinhId, khoa: id, tao, hetHan: tao + PHUT_HET_HAN_DON * 60_000,
      goiHetHan: trangThai === "da-tra" ? tao + goi.soNgay * MS_NGAY : undefined, lyDo, daNhanGiaoDich: trangThai === "da-tra", soNgay: goi.soNgay,
    };
  }
  dsDon.push(
    donMauKhac("a1f0c2", "gia-dinh-mau-2", goiMau[1], "cho-kiem-tra", 3 * 3_600_000, "Số tiền nhận 60 000 khác số tiền đơn 69 000."),
    donMauKhac("b2e1d3", "gia-dinh-mau-3", goiMau[2], "da-tra", 5 * MS_NGAY),
  );

  const hieuLuc = (d: DonTrong): TrangThaiDon => (d.trangThai === "cho-tra" && d.hetHan < bayGio() ? "het-han" : d.trangThai);
  const chotHetHan = (d: DonTrong) => { if (hieuLuc(d) === "het-han") d.trangThai = "het-han"; };
  const sangDon = (d: DonTrong): DonHang => {
    chotHetHan(d);
    return {
      id: d.id, maDon: d.maDon, goiId: d.goiId, tenGoi: d.tenGoi, soTien: d.soTien, trangThai: d.trangThai,
      taoLuc: iso(d.tao), hetHanThanhToanLuc: iso(d.hetHan), ...(d.goiHetHan ? { goiHetHanLuc: iso(d.goiHetHan) } : {}), ...(d.hoan ? { hoanLuc: iso(d.hoan) } : {}),
    };
  };

  function congHan(goi: { soNgay: number }): number {
    quyenHetHan = Math.max(quyenHetHan, bayGio()) + goi.soNgay * MS_NGAY;
    return quyenHetHan;
  }

  // --------------------------------------------------------- Cổng thanh toán giả (làm lại quy tắc của xu_ly_thong_bao_cong)
  function nhanThongBao(d: DonTrong | undefined, maDon: string, maGiaoDich: string, soTien: number): KetQuaThongBao {
    if (giaoDichDaNhan.has(maGiaoDich)) return "trung-lap";
    giaoDichDaNhan.add(maGiaoDich);
    if (!d) {
      khoanLa.push(khoanKhongGanDon({ id: `giao-dich-${khoanLa.length + 1}`, maGiaoDich, maDon, soTien, lyDoChoKiemTra: "Không tìm thấy mã đơn.", nhanLuc: iso(bayGio()), daXuLy: false }));
      return "cho-kiem-tra";
    }
    chotHetHan(d);
    if (d.trangThai === "da-tra" || d.trangThai === "cho-kiem-tra") return "cho-kiem-tra";
    if (soTien !== d.soTien) { d.trangThai = "cho-kiem-tra"; d.lyDo = `Số tiền nhận ${tienViet(soTien)} khác số tiền đơn ${tienViet(d.soTien)}.`; return "cho-kiem-tra"; }
    if (bayGio() > d.hetHan + 30 * 60_000) { /* khớp CHO_THEM_MS của máy chủ */ d.trangThai = "cho-kiem-tra"; d.lyDo = "Tiền đến sau khi đơn hết hạn."; return "cho-kiem-tra"; }
    d.goiHetHan = congHan(d);
    d.trangThai = "da-tra";
    d.daNhanGiaoDich = true;
    return "da-mo-goi";
  }

  // --------------------------------------------------------- Phụ huynh
  // --------------------------------------------------------- Thưởng tháng: số liệu mẫu, ba bé cùng tên Mèo Con để thấy vì sao cần mã
  const thangCach = (n: number) => { const d = new Date(bayGio()); d.setDate(1); d.setMonth(d.getMonth() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
  const beThuong = [{ beId: "be-mau-1", ten: "Mèo Con", conVat: "meo", lop: 3, soNgay: 9, soNgayTruoc: 14 }, { beId: "be-mau-2", ten: "Tôm", conVat: "ech", lop: 1, soNgay: 12, soNgayTruoc: 4 }];
  const maThuong = new Map<string, number>();
  const ungVienMau: UngVien[] = [
    { beId: "be-la-1", ten: "Mèo Con", lop: 3, ma: 4827, soNgay: 21, taiKhoan: "mebong3a", lienHe: "0912 000 000", daThuong: 1 },
    { beId: "be-la-2", ten: "Mèo Con", lop: 3, ma: 7310, soNgay: 16, taiKhoan: "bolan88", lienHe: "", daThuong: 0 },
    { beId: "be-la-3", ten: "Bống", lop: 1, ma: 2056, soNgay: 13, taiKhoan: "nhabong", lienHe: "0987 000 000", daThuong: 0 },
  ];
  const daTrao: (BeDaThuong & { beId: string; soNgay: number })[] = [{ thang: thangCach(2), lop: 3, ten: "Mèo Con", ma: 4827, cuaToi: false, moi: false, beId: "be-la-1", soNgay: 18 }];
  const ungVien = (): UngVien[] => [...ungVienMau, ...beThuong.filter((b) => maThuong.has(b.beId) && b.soNgayTruoc >= 12).map((b) => ({ beId: b.beId, ten: b.ten, lop: b.lop, ma: maThuong.get(b.beId)!, soNgay: b.soNgayTruoc, taiKhoan: "phu-huynh@mau.local", lienHe: "", daThuong: 0 }))]
    .map((u) => ({ ...u, daThuong: daTrao.filter((d) => d.beId === u.beId).length })).sort((a, b) => a.lop - b.lop || b.soNgay - a.soNgay);
  const tinMau: ThongBaoQuanTri[] = [];
  // Câu bị báo: hai câu mẫu của nhà khác, câu của nhà đang thử thêm vào khi gửi
  const cauBao: (CauBiBao & { cuaToi?: true })[] = [
    { maBai: "T3-04", mau: "nhanLon", mucDo: 2, hat: 12345, de: "Tính:\n7 × 7 = ?\nLựa chọn: 14; 49; 56; 42", dapAn: "49", traLoi: "42", soNha: 3, luc: iso(bayGio() - 5 * 3_600_000), ids: ["bao-1", "bao-2", "bao-3"],
      y: [{ lyDo: "de-kho-hieu", ghiChu: "Bé tưởng phải viết cả phép tính." }, { lyDo: "dap-an-sai", ghiChu: "" }] },
    { maBai: "V2-07", mau: "hoàn thành câu theo kiểu", mucDo: 2, hat: 1976721469, de: "Chọn phần hợp để được câu giới thiệu:\nBạn Kim Chi ___\nLựa chọn: tưới hoa ở trước lớp.; vui tính và tốt bụng.; là lớp trưởng lớp em.", dapAn: "là lớp trưởng lớp em.", traLoi: "", soNha: 1, luc: iso(bayGio() - 30 * 3_600_000), ids: ["bao-4"], y: [{ lyDo: "khac", ghiChu: "Câu này dễ quá so với lớp 2." }] },
  ];
  const MA_DUNG = "123456";
  let dsMay: MayXacThuc[] = [{ id: "may-1", ten: "Điện thoại đầu tiên", themLuc: iso(bayGio() - 30 * MS_NGAY) }], demMay = 1, dangCai: { may: MayMoi; vaiTro: VaiTroQuanTri } | null = null;
  const mayMoi = (ten: string, vaiTro: VaiTroQuanTri): MayMoi => { const id = `may-${++demMay}`, khoa = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP", may = { id, ten, khoa, maQR: `otpauth://totp/KhuVuon:mau?secret=${khoa}&issuer=KhuVuon` }; dangCai = { may, vaiTro }; return may; };
  const daNgung = (x: ThongBaoQuanTri) => x.daNgung || Date.parse(x.hetHanLuc) <= bayGio();
  const thanhToan: DichVuThanhToan = {
    coBackend: true,
    async thuongCuaToi() { return ok({ thang: thangCach(0), be: beThuong.map((b) => ({ ...b, ma: maThuong.get(b.beId) })), daTrao: daTrao.map(({ beId: _b, soNgay: _s, ...d }) => d).sort((a, b) => b.thang.localeCompare(a.thang) || a.lop - b.lop) }); },
    async datThamGiaThuong(beId, co) {
      const i = beThuong.findIndex((b) => b.beId === beId);
      if (i < 0) return sai(loi("KHONG_CO_QUYEN", "Không có quyền với dữ liệu này."));
      if (co) maThuong.set(beId, maThuong.get(beId) ?? 5101 + i); else maThuong.delete(beId);
      return ok({ ma: maThuong.get(beId) });
    },
    async guiBaoCau(c) {
      const ghiChu = c.ghiChu.trim();
      if (ghiChu.length > 300 || !c.de || (c.lyDo === "khac" && ghiChu.length < 3)) return sai(loi("DU_LIEU_SAI", "Dữ liệu gửi lên không đúng."));
      const i = cauBao.findIndex((x) => x.cuaToi && !x.ketQua && x.maBai === c.maBai && x.mau === c.mau && x.hat === c.hat);
      if (i >= 0) cauBao.splice(i, 1);
      cauBao.push({ maBai: c.maBai, mau: c.mau, mucDo: c.mucDo, hat: c.hat, de: c.de, dapAn: c.dapAn, traLoi: c.traLoi, soNha: 1, luc: iso(bayGio()), ids: [`bao-${cauBao.length + 10}`], y: [{ lyDo: c.lyDo, ghiChu }], cuaToi: true });
      return ok(undefined);
    },
    async thongBao() { return ok(tinMau.filter((x) => !daNgung(x)).slice(0, 3).map(({ id, tieuDe, noiDung, dangLuc }) => ({ id, tieuDe, noiDung, dangLuc }))); },
    async dsGoi() { return ok(goiMau.filter((g) => g.dangBan).map(({ dangBan: _b, ...g }) => ({ ...g, moTa: [...g.moTa] }))); },
    async quyenDung() {
      const con = quyenHetHan > bayGio();
      const vip = taiKhoanCap.some((t) => t.giaDinhId === GIA_DINH_MAU_CUA_TOI && t.vip);
      if (vip) return ok({ conGoi: true, vip, ...(con ? { hetHanLuc: iso(quyenHetHan) } : {}), sapHet: false });
      return ok({ conGoi: con, ...(con ? { hetHanLuc: iso(quyenHetHan) } : {}), sapHet: con && quyenHetHan - bayGio() <= 7 * MS_NGAY });
    },
    async noiDungTraPhi() { return ok(null); }, // bản giả lập đóng sẵn mọi bài
    async taoDon(goiId, khoaChongLap) {
      if (!/^[A-Za-z0-9_-]{8,64}$/.test(khoaChongLap)) return sai(loiDuLieu);
      const cu = theoKhoa.get(khoaChongLap);
      if (cu) {
        if (cu.goiId !== goiId) return sai(loi("DU_LIEU_SAI", "Khoá này đã dùng cho gói khác."));
        return ok(vuaTao(cu));
      }
      const goi = goiMau.find((g) => g.id === goiId && g.dangBan);
      if (!goi || goi.gia <= 0) return sai(loi("DU_LIEU_SAI", "Gói này không cần thanh toán."));
      const dangCho = dsDon.filter((d) => d.giaDinhId === GIA_DINH_MAU_CUA_TOI && hieuLuc(d) === "cho-tra").length;
      if (dangCho >= TOI_DA_DON_CHO) return sai(loi("QUA_NHIEU", "Đang có nhiều đơn chờ trả. Hãy trả hoặc đợi các đơn đó hết hạn."));
      demDon += 1;
      const tao = bayGio();
      const d: DonTrong = {
        id: `don-gia-lap-${demDon}`, goiId: goi.id, tenGoi: goi.ten, soTien: goi.gia, trangThai: "cho-tra",
        maDon: `KV-${(0x1000000000 + demDon).toString(16).toUpperCase().padStart(10, "0")}`,
        giaDinhId: GIA_DINH_MAU_CUA_TOI, khoa: khoaChongLap, tao, hetHan: tao + PHUT_HET_HAN_DON * 60_000, daNhanGiaoDich: false, soNgay: goi.soNgay,
      };
      dsDon.push(d);
      theoKhoa.set(khoaChongLap, d);
      return ok(vuaTao(d));
    },
    async trangThaiDon(donId) {
      const d = dsDon.find((x) => x.id === donId && x.giaDinhId === GIA_DINH_MAU_CUA_TOI);
      return d ? ok(sangDon(d)) : sai(loi("KHONG_CO_QUYEN", "Không có quyền với dữ liệu này."));
    },
    async lichSuDon() {
      return ok(dsDon.filter((d) => d.giaDinhId === GIA_DINH_MAU_CUA_TOI).sort((a, b) => b.tao - a.tao).map(sangDon));
    },
  };
  function vuaTao(d: DonTrong): DonVuaTao {
    return { don: sangDon(d), maDon: d.maDon, noiDungQR: `KHUVUON|${d.maDon}|${d.soTien}|${SO_TK_HIEN_THI}`, soTaiKhoanHienThi: SO_TK_HIEN_THI,
      chuyenKhoan: { nganHang: "Ngân hàng thử", soTaiKhoan: "0000000000", tenNhan: "TAI KHOAN THU", noiDung: d.maDon.replace("-", "") } };
  }

  // --------------------------------------------------------- Quản trị
  const ghi = (hanhDong: string, doiTuong: string, chiTiet: Record<string, unknown> = {}) => {
    nhatKyLuu.push({ hanhDong, doiTuong, nguoi: vaiTroHienTai ?? "khong-ro", luc: iso(bayGio()), chiTiet });
  };
  const khongDuocDangNhap = loi("KHONG_CO_QUYEN", "Email, mật khẩu hoặc mã hai lớp chưa đúng.");
  const boDau = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();

  // Nhà đang thử có sẵn trong danh sách như một người tự đăng ký, để tích VIP rồi xem bài mở
  const taiKhoanCap: TaiKhoanPh[] = [{ id: "tai-khoan-mau", ten: "phu-huynh@mau.local", coTen: false, tuDangKy: true, vip: false, ghiChu: "", lienHe: "", giaDinhId: GIA_DINH_MAU_CUA_TOI, taoLuc: iso(bayGio()), khoa: false }];
  /** Hai nhà của hai đơn mẫu: chỉ mở được bằng chi tiết nhà, không xen vào danh sách để các bước thử khác giữ nguyên */
  const nhaKhac: TaiKhoanPh[] = [
    { id: "tai-khoan-mau-2", ten: "bolan88", coTen: true, tuDangKy: true, vip: false, ghiChu: "", lienHe: "0912 000 000", giaDinhId: "gia-dinh-mau-2", taoLuc: iso(bayGio() - 20 * MS_NGAY), khoa: false },
    { id: "tai-khoan-mau-3", ten: "nhabong", coTen: true, tuDangKy: true, vip: false, ghiChu: "Bạn của mẹ Lan", lienHe: "0987 000 000", giaDinhId: "gia-dinh-mau-3", taoLuc: iso(bayGio() - 40 * MS_NGAY), khoa: false },
  ];
  const moiNha = () => [...taiKhoanCap, ...nhaKhac];
  const donCua = (g: string) => dsDon.filter((d) => d.giaDinhId === g).sort((a, b) => b.tao - a.tao);
  const hanCua = (g: string) => (g === GIA_DINH_MAU_CUA_TOI ? quyenHetHan : Math.max(0, ...donCua(g).filter((d) => !d.hoan).map((d) => d.goiHetHan ?? 0)));
  const xemTk = (t: TaiKhoanPh): TaiKhoanPh => { const h = hanCua(t.giaDinhId); return { ...t, ...(h ? { goiHetHanLuc: iso(h) } : {}) }; };
  const sangDonQt = (d: DonTrong): DonQuanTri => ({ ...sangDon(d), giaDinhId: d.giaDinhId, maDon: d.maDon, ...(d.lyDo && d.trangThai === "cho-kiem-tra" ? { lyDoChoKiemTra: d.lyDo } : {}) });
  const NHOM: Record<string, NhomNhatKy> = { "duyet-bai": "noi-dung", "xu-ly-bao-cau": "noi-dung", "cap-goi": "tien", "cap-goi-bi-tu-choi": "tien", "xu-ly-khoan": "tien", "hoan-tien": "tien", "sua-goi": "tien", "trao-thuong": "tien", "dang-thong-bao": "thong-bao", "go-thong-bao": "thong-bao" };
  /** Nhật ký để đọc: bỏ dòng chỉ xem, đổi mã nhà thành tên tài khoản */
  const dongNhatKy = (): (DongNhatKy & { nha: string })[] => nhatKyLuu.map((x, i) => ({ x, i })).filter(({ x }) => !x.hanhDong.startsWith("xem-")).map(({ x, i }) => {
    const t = moiNha().find((n) => n.giaDinhId === x.doiTuong || n.id === x.doiTuong), ve = x.chiTiet.ve ?? t?.ten ?? x.doiTuong;
    return { id: String(i + 1), luc: x.luc, ten: x.nguoi === "giao-vien" ? TAI_KHOAN_GIAO_VIEN_MAU.email : TAI_KHOAN_QUAN_TRI_MAU.email, hanhDong: x.hanhDong, ve: String(ve), nha: t?.giaDinhId ?? "", ...(x.chiTiet.lyDo ? { lyDo: String(x.chiTiet.lyDo) } : {}) };
  }).reverse();
  const lyDoDu = (l: string) => l.trim().length >= 5 && l.trim().length <= 500;
  const loiLyDo = loi("DU_LIEU_SAI", "Cần ghi lý do (5 đến 500 ký tự).");
  const khongThay = loi("DU_LIEU_SAI", "Không tìm thấy tài khoản này.");
  let soMatKhau = 0;
  /** Mật khẩu giả lập: đúng dạng của máy chủ, không dùng vào đâu */
  const matKhauMau = () => `mau${(++soMatKhau % 8) + 2}-khu2-vuon`;
  const chanTaiKhoan = (): LoiApi | null => (!vaiTroHienTai ? loiChuaDn : vaiTroHienTai !== "quan-tri" ? loiKhongQuyen : null);

  const goiQt = ({ dangBan, ...g }: (typeof goiMau)[number]): GoiQuanTri => ({ ...g, moTa: [...g.moTa], dangBan, daBan: dsDon.filter((d) => d.goiId === g.id && d.trangThai === "da-tra" && !d.hoan).length });

  const quanTri: DichVuQuanTri = {
    coBackend: true,
    async dsGoi() { return vaiTroHienTai ? ok(goiMau.filter((g) => g.dangBan).map(({ dangBan: _b, ...g }) => ({ ...g, moTa: [...g.moTa] }))) : { ok: false as const, loi: { ma: "HET_PHIEN" as const, thongBao: "Cần đăng nhập quản trị.", thuLai: false } }; },
    async vaiTro() { return vaiTroHienTai; },
    async dangNhap(email, matKhau, maHaiLop) {
      const tk = [TAI_KHOAN_QUAN_TRI_MAU, TAI_KHOAN_GIAO_VIEN_MAU].find((t) => t.email === email.trim().toLowerCase());
      if (!tk || tk.matKhau !== matKhau || tk.maHaiLop !== maHaiLop.trim()) return sai(khongDuocDangNhap);
      vaiTroHienTai = tk.vaiTro;
      ghi("dang-nhap-quan-tri", "phien");
      return ok(tk.vaiTro);
    },
    async dangXuat() { vaiTroHienTai = null; dangCai = null; },
    async batDauCaiMa(email, matKhau) {
      const t = TAI_KHOAN_CHUA_CAI_MA_MAU;
      return email.trim().toLowerCase() === t.email && matKhau === t.matKhau ? ok(mayMoi("Điện thoại đầu tiên", t.vaiTro)) : sai(khongDuocDangNhap);
    },
    async xacNhanMay(may, ma) {
      if (!dangCai || dangCai.may.id !== may.id) return sai(loiChuaDn);
      if (ma !== MA_DUNG) return sai(loi("DU_LIEU_SAI", "Mã chưa đúng. Đợi mã mới hiện trên điện thoại rồi gõ lại nhé."));
      if (!vaiTroHienTai) dsMay = [];
      const vt = vaiTroHienTai = dangCai.vaiTro;
      dangCai = null;
      dsMay.push({ id: may.id, ten: may.ten, themLuc: iso(bayGio()) });
      ghi("them-ma-xac-thuc", may.ten);
      return ok(vt);
    },
    async dsMayXacThuc() { return vaiTroHienTai ? ok(dsMay.map((m) => ({ ...m }))) : sai(loiChuaDn); },
    async themMay(ten) {
      if (!vaiTroHienTai) return sai(loiChuaDn);
      return dsMay.some((m) => m.ten === ten) ? sai(loi("DU_LIEU_SAI", "Tên này đã dùng cho điện thoại khác.")) : ok(mayMoi(ten, vaiTroHienTai));
    },
    async goMay(id, maConLai) {
      if (!vaiTroHienTai) return sai(loiChuaDn);
      const bo = dsMay.find((m) => m.id === id);
      if (!bo) return sai(loi("DU_LIEU_SAI", "Không tìm thấy điện thoại này."));
      if (dsMay.length < 2) return sai(loi("DU_LIEU_SAI", "Đây là điện thoại duy nhất. Thêm điện thoại mới trước rồi mới gỡ máy này."));
      if (maConLai !== MA_DUNG) return sai(loi("DU_LIEU_SAI", "Mã chưa đúng. Đợi mã mới hiện trên điện thoại còn giữ rồi gõ lại, không phải máy đang gỡ."));
      dsMay = dsMay.filter((m) => m.id !== id);
      ghi("go-ma-xac-thuc", bo.ten);
      return ok(undefined);
    },
    async dsBaoCau(daXong) {
      if (!vaiTroHienTai) return sai(loiChuaDn);
      return ok(cauBao.filter((c) => !!c.ketQua === daXong).sort((a, b) => (daXong ? (b.xuLyLuc ?? "").localeCompare(a.xuLyLuc ?? "") : b.soNha - a.soNha || b.luc.localeCompare(a.luc))).map(({ cuaToi: _c, ...c }) => ({ ...c })));
    },
    async xuLyBaoCau(ids, ketQua, ghiChu) {
      if (!vaiTroHienTai) return sai(loiChuaDn);
      if (!ids.length || ghiChu.length > 500) return sai(loiDuLieu);
      for (const c of cauBao) if (!c.ketQua && c.ids.some((x) => ids.includes(x))) { c.ketQua = ketQua; c.xuLyLuc = iso(bayGio()); ghi("xu-ly-bao-cau", c.maBai, { lyDo: ghiChu.trim() }); }
      return ok(undefined);
    },
    async dsBai(tuKhoa) {
      if (!vaiTroHienTai) return sai(loiChuaDn);
      const k = boDau(tuKhoa.trim().slice(0, 60));
      const ds = baiMau
        .filter((b) => !k || boDau(`${b.maBai} ${b.tieuDe}`).includes(k))
        .sort((a, b) => Number(b.trangThai === "cho-duyet") - Number(a.trangThai === "cho-duyet") || a.maBai.localeCompare(b.maBai))
        .map(({ cauCho: _c, ...b }): BaiChoDuyet => ({ ...b }));
      return ok(ds);
    },
    async duyetBai(maBai, phienBan, quyetDinh, ghiChu) {
      if (!vaiTroHienTai) return sai(loiChuaDn);
      if (quyetDinh !== "duyet" && quyetDinh !== "tra-lai") return sai(loiDuLieu);
      if (ghiChu.length > 500 || (quyetDinh === "tra-lai" && ghiChu.trim().length < 3)) return sai(loi("DU_LIEU_SAI", "Dữ liệu gửi lên không đúng. Trả lại bài thì cần ghi chú."));
      const b = baiMau.find((x) => x.maBai === maBai && x.phienBan === phienBan);
      if (!b) return sai(loi("DU_LIEU_SAI", "Không tìm thấy bài này."));
      b.trangThai = quyetDinh === "duyet" ? "da-duyet" : "tra-lai";
      const g = ghiChu.trim();
      if (g) b.ghiChu = g; else delete b.ghiChu;
      ghi("duyet-bai", maBai, { phienBan, quyetDinh });
      const { cauCho: _c, ...ra } = b;
      return ok<BaiChoDuyet>({ ...ra });
    },
    async dsDon(chiChoXuLy) {
      if (!vaiTroHienTai) return sai(loiChuaDn);
      if (vaiTroHienTai !== "quan-tri") return sai(loiKhongQuyen);
      ghi("xem-don", "don_hang", { chiChoXuLy });
      const ds = dsDon
        .filter((d) => !chiChoXuLy || d.trangThai === "cho-kiem-tra")
        .sort((a, b) => b.tao - a.tao)
        .map(sangDonQt);
      return ok([...khoanLa.filter((k) => !chiChoXuLy || !k.daXuLy).map((k) => ({ ...k })), ...ds].sort((a, b) => b.taoLuc.localeCompare(a.taoLuc)));
    },
    async capGoi(giaDinhId, goiId, lyDo) {
      if (!vaiTroHienTai) return sai(loiChuaDn);
      if (vaiTroHienTai !== "quan-tri") { ghi("cap-goi-bi-tu-choi", giaDinhId); return sai(loiKhongQuyen); }
      const goi = goiMau.find((g) => g.id === goiId);
      const ly = lyDo.trim();
      if (!goi || goi.gia <= 0 || ly.length < 5 || ly.length > 500 || !giaDinhId.trim()) return sai(loi("DU_LIEU_SAI", "Cần chọn gia đình, gói và ghi lý do (5 đến 500 ký tự)."));
      let het: number;
      if (giaDinhId === GIA_DINH_MAU_CUA_TOI) het = congHan(goi);
      else het = bayGio() + goi.soNgay * MS_NGAY;
      let xuLy = 0;
      for (const d of dsDon) {
        if (d.giaDinhId === giaDinhId && d.trangThai === "cho-kiem-tra") { d.trangThai = "da-tra"; d.goiHetHan = het; d.lyDo = undefined; xuLy++; }
      }
      ghi("cap-goi", giaDinhId, { goiMa: goi.ma, lyDo: ly, hetHanLuc: iso(het), soDonXuLy: xuLy });
      return ok({ hetHanLuc: iso(het) });
    },
    async xuLyKhoan(maGiaoDich, lyDo) {
      if (!vaiTroHienTai) throw new LoiXuLyKhoan(loiChuaDn);
      if (vaiTroHienTai !== "quan-tri") throw new LoiXuLyKhoan(loiKhongQuyen);
      const ly = lyDo.trim();
      if (ly.length < 5 || ly.length > 500) throw new LoiXuLyKhoan(loi("DU_LIEU_SAI", "Cần ghi lý do xử lý khoản tiền (5 đến 500 ký tự)."));
      const k = khoanLa.find((x) => x.maGiaoDich === maGiaoDich);
      if (!k) throw new LoiXuLyKhoan(loi("DU_LIEU_SAI", "Không tìm thấy khoản tiền không gắn đơn này."));
      if (k.daXuLy) return;
      k.daXuLy = true;
      ghi("xu-ly-khoan", maGiaoDich, { maDonNhan: k.maDon, soTien: k.soTien, lyDo: ly });
    },
    async dsTaiKhoan(tuKhoa, loc = "tat-ca") {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const k = tuKhoa.trim().toLowerCase();
      return ok(taiKhoanCap.filter((t) => !k || `${t.ten} ${t.ghiChu} ${t.lienHe}`.toLowerCase().includes(k)).map(xemTk).filter((t) => {
        const con = t.goiHetHanLuc ? Date.parse(t.goiHetHanLuc) - bayGio() : null;
        switch (loc) {
          case "vip": return t.vip;
          case "khoa": return t.khoa;
          case "con-goi": return con !== null && con > 0;
          case "sap-het": return con !== null && con > 0 && con <= 7 * MS_NGAY;
          case "het-goi": return con !== null && con <= 0;
          case "chua-mua": return con === null && !t.vip;
          default: return true;
        }
      }).reverse());
    },
    async taoTaiKhoan(ten, ghiChu, vip) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      if (!DANG_TEN.test(ten)) return sai(loi("DU_LIEU_SAI", "Tên đăng nhập gồm 3 đến 30 chữ thường không dấu hoặc số."));
      if (ghiChu.length > 120) return sai(loi("DU_LIEU_SAI", "Ghi chú dài tối đa 120 chữ."));
      if (taiKhoanCap.some((t) => t.ten === ten)) return sai(loi("DU_LIEU_SAI", "Tên này đã có người dùng. Chọn tên khác nhé."));
      const id = `tai-khoan-${ten}`;
      taiKhoanCap.push({ id, ten, coTen: true, tuDangKy: false, vip, lienHe: "", ghiChu: ghiChu.trim(), giaDinhId: `gia-dinh-${ten}`, taoLuc: iso(bayGio()), khoa: false });
      ghi("cap-tai-khoan", `gia-dinh-${ten}`);
      return ok({ id, ten, matKhau: matKhauMau(), maKhoiPhuc: "MAU2-KHOI-PHUC" });
    },
    async datLaiMatKhau(id) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const t = taiKhoanCap.find((x) => x.id === id && x.coTen);
      if (!t) return sai(loi("DU_LIEU_SAI", "Không tìm thấy tài khoản cấp sẵn này."));
      ghi("dat-lai-mat-khau", id);
      return ok({ id, ten: t.ten, matKhau: matKhauMau(), maKhoiPhuc: "MAU2-KHOI-PHUC" });
    },
    async datVip(giaDinhId, vip) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const t = taiKhoanCap.find((x) => x.giaDinhId === giaDinhId);
      if (!t) return sai(loi("DU_LIEU_SAI", "Không tìm thấy tài khoản này."));
      if (t.vip !== vip) { t.vip = vip; ghi(vip ? "bat-vip" : "tat-vip", giaDinhId); }
      return ok(undefined);
    },
    async tongQuan() {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const thang = thangCach(1);
      return ok({
        tienCho: khoanLa.filter((x) => !x.daXuLy).length + dsDon.filter((d) => d.trangThai === "cho-kiem-tra").length, cauBao: cauBao.filter((c) => !c.ketQua).length, baiCho: baiMau.filter((b) => b.trangThai === "cho-duyet").length, sapHet: 2,
        thuong: { thang, khoiCho: [...new Set(ungVien().map((u) => u.lop))].filter((l) => !daTrao.some((d) => d.thang === thang && d.lop === l)) },
        nhaMoi7: 5, beHocHomNay: 20, luotHomNay: 45, thuThangNay: 897_000, taiKhoanKhoa: moiNha().filter((t) => t.khoa).length,
        moiNhat: [...taiKhoanCap].reverse().concat(nhaKhac).slice(0, 5).map((t) => ({ ten: t.ten, taoLuc: t.taoLuc })),
      });
    },
    async chiTietNha(giaDinhId) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const t = moiNha().find((x) => x.giaDinhId === giaDinhId);
      if (!t) return sai(khongThay);
      ghi("xem-nha", giaDinhId);
      const mau = nhaKhac.includes(t) || giaDinhId === GIA_DINH_MAU_CUA_TOI;
      return ok({ taiKhoan: xemTk(t), ...(mau ? { dangNhapLuc: iso(bayGio() - 3 * 3_600_000) } : {}),
        be: mau ? [{ lop: 1, luot30: 24, hocLuc: iso(bayGio() - 5 * 3_600_000) }, { lop: 3, luot30: 0 }] : [],
        don: donCua(giaDinhId).map(sangDonQt), nhatKy: dongNhatKy().filter((d) => d.nha === giaDinhId).slice(0, 20).map(({ nha: _n, ...d }) => d) });
    },
    async suaGhiChu(id, ghiChu, lienHe) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const t = moiNha().find((x) => x.id === id && x.coTen);
      if (!t || ghiChu.length > 120 || lienHe.length > 120) return sai(loiDuLieu);
      t.ghiChu = ghiChu.trim(); t.lienHe = lienHe.trim();
      ghi("sua-ghi-chu", t.giaDinhId);
      return ok(undefined);
    },
    async datKhoa(id, khoa, lyDo) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const t = moiNha().find((x) => x.id === id);
      if (!t) return sai(khongThay);
      if (khoa && !lyDoDu(lyDo)) return sai(loiLyDo);
      if (t.khoa !== khoa) { t.khoa = khoa; ghi(khoa ? "khoa-tai-khoan" : "mo-khoa", t.giaDinhId, { lyDo: lyDo.trim() }); }
      return ok(undefined);
    },
    async xoaTaiKhoan(id, tenXacNhan, lyDo) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const t = moiNha().find((x) => x.id === id);
      if (!t) return sai(khongThay);
      if (tenXacNhan !== t.ten) return sai(loi("DU_LIEU_SAI", "Tên xác nhận chưa đúng."));
      if (!lyDoDu(lyDo)) return sai(loiLyDo);
      ghi("xoa-tai-khoan", t.giaDinhId, { ve: t.ten, lyDo: lyDo.trim() });
      for (const ds of [taiKhoanCap, nhaKhac]) { const i = ds.indexOf(t); if (i >= 0) ds.splice(i, 1); }
      for (let i = dsDon.length - 1; i >= 0; i--) if (dsDon[i].giaDinhId === t.giaDinhId) dsDon.splice(i, 1);
      return ok(undefined);
    },
    async hoanTien(donId, lyDo) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const d = dsDon.find((x) => x.id === donId);
      if (!d || d.trangThai !== "da-tra") return sai(loi("DU_LIEU_SAI", "Chỉ hoàn được đơn đã thanh toán."));
      if (!lyDoDu(lyDo)) return sai(loiLyDo);
      if (!d.hoan) {
        d.hoan = bayGio();
        if (d.giaDinhId === GIA_DINH_MAU_CUA_TOI) { const het = d.goiHetHan ?? 0, conLai = Math.max(0, het - Math.max(bayGio(), het - d.soNgay * MS_NGAY)); quyenHetHan = Math.max(bayGio(), quyenHetHan - conLai); }
        ghi("hoan-tien", d.giaDinhId, { ve: d.maDon, lyDo: lyDo.trim() });
      }
      const h = hanCua(d.giaDinhId);
      return ok(h > bayGio() ? { hetHanLuc: iso(h) } : {});
    },
    async dsGoiQuanTri() {
      const chan = chanTaiKhoan();
      return chan ? sai(chan) : ok(goiMau.filter((g) => g.gia > 0).map(goiQt));
    },
    async suaGoi(goiId, sua) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const g = goiMau.find((x) => x.id === goiId && x.gia > 0), nguyen = (n: number, a: number, b: number) => Number.isInteger(n) && n >= a && n <= b, chu = (c: string, b: number) => c.trim().length >= 1 && c.trim().length <= b;
      if (!g || !nguyen(sua.gia, 1000, 10_000_000) || !nguyen(sua.soNgay, 1, 3650) || !chu(sua.hoanTien, 500) || !nguyen(sua.moTa.length, 1, 6) || !sua.moTa.every((m) => chu(m, 120))) return sai(loiDuLieu);
      Object.assign(g, { gia: sua.gia, soNgay: sua.soNgay, hoanTien: sua.hoanTien.trim(), moTa: sua.moTa.map((m) => m.trim()), dangBan: sua.dangBan });
      ghi("sua-goi", goiId, { ve: g.ten });
      return ok(goiQt(g));
    },
    async dsThongBao() {
      const chan = chanTaiKhoan();
      return chan ? sai(chan) : ok(tinMau.slice(0, 20).map((x) => ({ ...x, daNgung: daNgung(x) })));
    },
    async dangThongBao(tieuDe, noiDung, soNgay) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const a = tieuDe.trim(), b = noiDung.trim();
      if (a.length < 3 || a.length > 80 || b.length < 3 || b.length > 500 || !Number.isInteger(soNgay) || soNgay < 1 || soNgay > 90) return sai(loiDuLieu);
      if (tinMau.filter((x) => !daNgung(x)).length >= 3) return sai(loi("DU_LIEU_SAI", "Đang có 3 tin hiện. Gỡ bớt một tin rồi đăng nhé."));
      const tin: ThongBaoQuanTri = { id: `tin-${tinMau.length + 1}`, tieuDe: a, noiDung: b, dangLuc: iso(bayGio()), hetHanLuc: iso(bayGio() + soNgay * MS_NGAY), daNgung: false };
      tinMau.unshift(tin);
      ghi("dang-thong-bao", tin.id, { ve: a });
      return ok({ ...tin });
    },
    async goThongBao(id) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const x = tinMau.find((y) => y.id === id);
      if (!x) return sai(loiDuLieu);
      if (!daNgung(x)) { x.daNgung = true; ghi("go-thong-bao", id, { ve: x.tieuDe }); }
      return ok(undefined);
    },
    async nhatKy(nhom, truocId) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const ds = dongNhatKy().filter((d) => (nhom === "tat-ca" || (NHOM[d.hanhDong] ?? "tai-khoan") === nhom) && (!truocId || Number(d.id) < Number(truocId)));
      return ok({ dong: ds.slice(0, 50).map(({ nha: _n, ...d }) => d), con: ds.length > 50 });
    },
    async baoCao() {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      const theoNgay = Array.from({ length: 30 }, (_, i) => { const d = new Date(bayGio() - (29 - i) * MS_NGAY), nghi = d.getDay() === 0 ? 0.45 : 1, luot = Math.round((14 + i * 0.9 + (i * 7) % 9) * nghi);
        return { ngay: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, luot, be: Math.round(luot / 2.2) }; });
      return ok({ soNha: 46, nhaMoi: 12, beTheoLop: [18, 14, 21, 9, 6].map((n, i) => ({ lop: i + 1, so: n, dangHoc: Math.round(n * 0.6) })), theoNgay,
        baiNhieu: [{ ma: "T3-10", luot: 64, dung: 540, cau: 640 }, { ma: "T1-05", luot: 51, dung: 470, cau: 510 }, { ma: "V3-02", luot: 38, dung: 330, cau: 380 }],
        baiKho: [{ ma: "T5-12", luot: 11, dung: 48, cau: 110 }, { ma: "T4-10", luot: 17, dung: 96, cau: 170 }],
        vip: taiKhoanCap.filter((t) => t.vip).length, conGoi: 9, sapHet: 2, choXuLy: khoanLa.filter((x) => !x.daXuLy).length,
        thu: [0, 0, 69_000, 207_000, 621_000, 897_000].map((tien, i) => ({ thang: thangCach(5 - i), tien, don: Math.round(tien / 69_000) })) });
    },
    async dsThuong(thang) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      return ok({ daHet: thang < thangCach(0), ungVien: thang === thangCach(1) ? ungVien() : [], daTrao: daTrao.filter((d) => d.thang === thang).map(({ lop, beId, ten, ma, soNgay }) => ({ lop, beId, ten, ma, soNgay })) });
    },
    async traoThuong(thang, beId) {
      const chan = chanTaiKhoan();
      if (chan) return sai(chan);
      if (thang >= thangCach(0)) return sai(loi("DU_LIEU_SAI", "Hết tháng mới trao thưởng được."));
      const u = thang === thangCach(1) ? ungVien().find((x) => x.beId === beId) : undefined;
      if (!u) return sai(loi("DU_LIEU_SAI", "Bé này chưa học đủ 12 ngày trong tháng."));
      if (daTrao.some((d) => d.thang === thang && d.lop === u.lop)) return sai(loi("DU_LIEU_SAI", "Khối này đã trao thưởng tháng đó rồi."));
      const cuaToi = beThuong.some((b) => b.beId === beId), het = cuaToi ? congHan({ ...goiMau[1], soNgay: 30 }) : bayGio() + 30 * MS_NGAY;
      daTrao.push({ thang, lop: u.lop, ten: u.ten, ma: u.ma, cuaToi, moi: true, beId, soNgay: u.soNgay });
      ghi("trao-thuong", beId, { thang, lop: u.lop });
      return ok({ hetHanLuc: iso(het) });
    },
  };

  return {
    thanhToan, quanTri,
    tuaThoiGian(ms) { if (Number.isFinite(ms) && ms > 0) lech += ms; },
    giaLapCongTra(donId) { const d = dsDon.find((x) => x.id === donId); return nhanThongBao(d, donId, `GD-${donId}`, d?.soTien ?? 0); },
    giaLapCongTraSoTien(donId, soTien, maGiaoDich) { return nhanThongBao(dsDon.find((x) => x.id === donId), donId, maGiaoDich ?? `GD-${donId}-${soTien}`, soTien); },
    nhatKy() { return nhatKyLuu; },
  };
}
