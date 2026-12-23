import type { KetQuaApi, LoiApi } from "./tai-khoan";
import type {
  BaiChoDuyet, DichVuQuanTri, DichVuThanhToan, DonHang, DonQuanTri, DonVuaTao, Goi, KetQuaThongBao, TrangThaiDon, VaiTroQuanTri,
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
  const bayGio = () => Date.now() + lech;
  const iso = (ms: number) => new Date(ms).toISOString();

  const dsDon: DonTrong[] = [];
  const theoKhoa = new Map<string, DonTrong>();
  const giaoDichDaNhan = new Set<string>();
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
      goiHetHan: trangThai === "da-tra" ? tao + goi.soNgay * MS_NGAY : undefined, lyDo, daNhanGiaoDich: trangThai === "da-tra",
    };
  }
  dsDon.push(
    donMauKhac("a1f0c2", "gia-dinh-mau-2", GOI_MAU[1], "cho-kiem-tra", 3 * 3_600_000, "Số tiền nhận 60 000 khác số tiền đơn 69 000."),
    donMauKhac("b2e1d3", "gia-dinh-mau-3", GOI_MAU[2], "da-tra", 5 * MS_NGAY),
  );

  const hieuLuc = (d: DonTrong): TrangThaiDon => (d.trangThai === "cho-tra" && d.hetHan < bayGio() ? "het-han" : d.trangThai);
  const chotHetHan = (d: DonTrong) => { if (hieuLuc(d) === "het-han") d.trangThai = "het-han"; };
  const sangDon = (d: DonTrong): DonHang => {
    chotHetHan(d);
    return {
      id: d.id, goiId: d.goiId, tenGoi: d.tenGoi, soTien: d.soTien, trangThai: d.trangThai,
      taoLuc: iso(d.tao), hetHanThanhToanLuc: iso(d.hetHan), ...(d.goiHetHan ? { goiHetHanLuc: iso(d.goiHetHan) } : {}),
    };
  };

  function congHan(goi: Goi): number {
    quyenHetHan = Math.max(quyenHetHan, bayGio()) + goi.soNgay * MS_NGAY;
    return quyenHetHan;
  }

  // --------------------------------------------------------- Cổng thanh toán giả (làm lại quy tắc của xu_ly_thong_bao_cong)
  function nhanThongBao(d: DonTrong | undefined, maGiaoDich: string, soTien: number): KetQuaThongBao {
    if (giaoDichDaNhan.has(maGiaoDich)) return "trung-lap";
    giaoDichDaNhan.add(maGiaoDich);
    if (!d) return "cho-kiem-tra";
    chotHetHan(d);
    if (d.trangThai === "da-tra" || d.trangThai === "cho-kiem-tra") return "cho-kiem-tra";
    if (soTien !== d.soTien) { d.trangThai = "cho-kiem-tra"; d.lyDo = `Số tiền nhận ${tienViet(soTien)} khác số tiền đơn ${tienViet(d.soTien)}.`; return "cho-kiem-tra"; }
    if (d.trangThai === "het-han" || bayGio() > d.hetHan) { d.trangThai = "cho-kiem-tra"; d.lyDo = "Tiền đến sau khi đơn hết hạn."; return "cho-kiem-tra"; }
    const goi = GOI_MAU.find((g) => g.id === d.goiId)!;
    d.goiHetHan = congHan(goi);
    d.trangThai = "da-tra";
    d.daNhanGiaoDich = true;
    return "da-mo-goi";
  }

  // --------------------------------------------------------- Phụ huynh
  const thanhToan: DichVuThanhToan = {
    coBackend: true,
    async dsGoi() { return ok(GOI_MAU.map((g) => ({ ...g, moTa: [...g.moTa] }))); },
    async quyenDung() {
      const con = quyenHetHan > bayGio();
      return ok({ conGoi: con, ...(con ? { hetHanLuc: iso(quyenHetHan) } : {}), sapHet: con && quyenHetHan - bayGio() <= 7 * MS_NGAY });
    },
    async taoDon(goiId, khoaChongLap) {
      if (!/^[A-Za-z0-9_-]{8,64}$/.test(khoaChongLap)) return sai(loiDuLieu);
      const cu = theoKhoa.get(khoaChongLap);
      if (cu) {
        if (cu.goiId !== goiId) return sai(loi("DU_LIEU_SAI", "Khoá này đã dùng cho gói khác."));
        return ok(vuaTao(cu));
      }
      const goi = GOI_MAU.find((g) => g.id === goiId);
      if (!goi || goi.gia <= 0) return sai(loi("DU_LIEU_SAI", "Gói này không cần thanh toán."));
      const dangCho = dsDon.filter((d) => d.giaDinhId === GIA_DINH_MAU_CUA_TOI && hieuLuc(d) === "cho-tra").length;
      if (dangCho >= TOI_DA_DON_CHO) return sai(loi("QUA_NHIEU", "Đang có nhiều đơn chờ trả. Hãy trả hoặc đợi các đơn đó hết hạn."));
      demDon += 1;
      const tao = bayGio();
      const d: DonTrong = {
        id: `don-gia-lap-${demDon}`, goiId: goi.id, tenGoi: goi.ten, soTien: goi.gia, trangThai: "cho-tra",
        maDon: `KV-${(0x1000000000 + demDon).toString(16).toUpperCase().padStart(10, "0")}`,
        giaDinhId: GIA_DINH_MAU_CUA_TOI, khoa: khoaChongLap, tao, hetHan: tao + PHUT_HET_HAN_DON * 60_000, daNhanGiaoDich: false,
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
    return { don: sangDon(d), maDon: d.maDon, noiDungQR: `KHUVUON|${d.maDon}|${d.soTien}|${SO_TK_HIEN_THI}`, soTaiKhoanHienThi: SO_TK_HIEN_THI };
  }

  // --------------------------------------------------------- Quản trị
  const ghi = (hanhDong: string, doiTuong: string, chiTiet: Record<string, unknown> = {}) => {
    nhatKyLuu.push({ hanhDong, doiTuong, nguoi: vaiTroHienTai ?? "khong-ro", luc: iso(bayGio()), chiTiet });
  };
  const khongDuocDangNhap = loi("KHONG_CO_QUYEN", "Email, mật khẩu hoặc mã hai lớp chưa đúng.");
  const boDau = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").toLowerCase();

  const quanTri: DichVuQuanTri = {
    coBackend: true,
    async dsGoi() { return vaiTroHienTai ? ok(GOI_MAU.map((g) => ({ ...g, moTa: [...g.moTa] }))) : { ok: false as const, loi: { ma: "HET_PHIEN" as const, thongBao: "Cần đăng nhập quản trị.", thuLai: false } }; },
    async vaiTro() { return vaiTroHienTai; },
    async dangNhap(email, matKhau, maHaiLop) {
      const tk = [TAI_KHOAN_QUAN_TRI_MAU, TAI_KHOAN_GIAO_VIEN_MAU].find((t) => t.email === email.trim().toLowerCase());
      if (!tk || tk.matKhau !== matKhau || tk.maHaiLop !== maHaiLop.trim()) return sai(khongDuocDangNhap);
      vaiTroHienTai = tk.vaiTro;
      ghi("dang-nhap-quan-tri", "phien");
      return ok(tk.vaiTro);
    },
    async dangXuat() { vaiTroHienTai = null; },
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
        .map((d): DonQuanTri => ({ ...sangDon(d), giaDinhId: d.giaDinhId, ...(d.lyDo && d.trangThai === "cho-kiem-tra" ? { lyDoChoKiemTra: d.lyDo } : {}) }));
      return ok(ds);
    },
    async capGoi(giaDinhId, goiId, lyDo) {
      if (!vaiTroHienTai) return sai(loiChuaDn);
      if (vaiTroHienTai !== "quan-tri") { ghi("cap-goi-bi-tu-choi", giaDinhId); return sai(loiKhongQuyen); }
      const goi = GOI_MAU.find((g) => g.id === goiId);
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
  };

  return {
    thanhToan, quanTri,
    tuaThoiGian(ms) { if (Number.isFinite(ms) && ms > 0) lech += ms; },
    giaLapCongTra(donId) { const d = dsDon.find((x) => x.id === donId); return nhanThongBao(d, `GD-${donId}`, d?.soTien ?? 0); },
    giaLapCongTraSoTien(donId, soTien, maGiaoDich) { return nhanThongBao(dsDon.find((x) => x.id === donId), maGiaoDich ?? `GD-${donId}-${soTien}`, soTien); },
    nhatKy() { return nhatKyLuu; },
  };
}
