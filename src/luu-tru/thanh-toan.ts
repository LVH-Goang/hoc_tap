/**
 * HỢP ĐỒNG CHẶNG 6 (C14, C15): màn hình chỉ nói chuyện với DichVuThanhToan, không gọi Supabase trực tiếp (quy tắc 6).
 * Số tiền, hạn gói, trạng thái đơn luôn do máy chủ quyết. Trình duyệt chỉ hiển thị.
 * Bản thật: thanh-toan-supabase.ts (agent backend). Bản giả lập trên máy: thanh-toan-gia-lap.ts (dùng cho giao diện và test, không mạng).
 * Tiền viết theo kiểu Việt Nam khi hiển thị: 12 000 đ. Trong dữ liệu là số nguyên đồng.
 */
import type { KetQuaApi } from "./tai-khoan";

export type MaGoi = "mien-phi" | "thang" | "nam";
export interface Goi {
  id: string;
  ma: MaGoi;
  ten: string;
  /** Số nguyên đồng. 0 cho gói miễn phí. */
  gia: number;
  /** Số ngày hiệu lực. 0 = không hết hạn (gói miễn phí). Không tự gia hạn. */
  soNgay: number;
  /** Điều kiện hoàn tiền, hiện rõ trước khi trả */
  hoanTien: string;
  moTa: string[];
}

export type TrangThaiDon = "cho-tra" | "da-tra" | "het-han" | "cho-kiem-tra";
export interface DonHang {
  id: string;
  goiId: string;
  tenGoi: string;
  soTien: number;
  trangThai: TrangThaiDon;
  taoLuc: string;
  hetHanThanhToanLuc: string;
  /** Có khi đã trả: ngày gói hết hạn */
  goiHetHanLuc?: string;
}

/** Thông tin để vẽ mã QR. noiDungQR do máy chủ tạo; web không tự ghép số tiền. */
export interface DonVuaTao {
  don: DonHang;
  maDon: string;
  noiDungQR: string;
  soTaiKhoanHienThi: string;
}

export interface QuyenDung {
  /** Còn gói trả phí không. Máy chủ xác nhận, không tin trình duyệt. */
  conGoi: boolean;
  hetHanLuc?: string;
  /** Sắp hết (còn ≤ 7 ngày): nhắc phụ huynh */
  sapHet: boolean;
}

export interface DichVuThanhToan {
  readonly coBackend: boolean;
  dsGoi(): Promise<KetQuaApi<Goi[]>>;
  quyenDung(): Promise<KetQuaApi<QuyenDung>>;
  /** khoaChongLap: cùng khoá thì trả lại đúng đơn cũ, không tạo đơn thứ hai */
  taoDon(goiId: string, khoaChongLap: string): Promise<KetQuaApi<DonVuaTao>>;
  trangThaiDon(donId: string): Promise<KetQuaApi<DonHang>>;
  lichSuDon(): Promise<KetQuaApi<DonHang[]>>;
}

/** Quản trị: trang riêng, bắt buộc xác thực hai lớp, ghi nhật ký (C14). Giáo viên chỉ duyệt nội dung. */
export type VaiTroQuanTri = "quan-tri" | "giao-vien";
export interface BaiChoDuyet { maBai: string; phienBan: number; tieuDe: string; trangThai: "cho-duyet" | "da-duyet" | "tra-lai"; ghiChu?: string }
export interface DonQuanTri extends DonHang { giaDinhId: string; lyDoChoKiemTra?: string }

export interface DichVuQuanTri {
  readonly coBackend: boolean;
  /** null: chưa đăng nhập quản trị hoặc chưa qua lớp xác thực thứ hai */
  vaiTro(): Promise<VaiTroQuanTri | null>;
  dangNhap(email: string, matKhau: string, maHaiLop: string): Promise<KetQuaApi<VaiTroQuanTri>>;
  dangXuat(): Promise<void>;
  /** Gói đang bán, đọc bằng phiên quản trị (không phụ thuộc phiên phụ huynh) */
  dsGoi(): Promise<KetQuaApi<Goi[]>>;
  dsBai(tuKhoa: string): Promise<KetQuaApi<BaiChoDuyet[]>>;
  duyetBai(maBai: string, phienBan: number, quyetDinh: "duyet" | "tra-lai", ghiChu: string): Promise<KetQuaApi<BaiChoDuyet>>;
  dsDon(chiChoXuLy: boolean): Promise<KetQuaApi<DonQuanTri[]>>;
  /** lyDo bắt buộc; giáo viên gọi thì KHONG_CO_QUYEN */
  capGoi(giaDinhId: string, goiId: string, lyDo: string): Promise<KetQuaApi<{ hetHanLuc: string }>>;
}

/** Thông báo từ cổng thanh toán tới Edge `thong-bao-thanh-toan` (cổng giả lập dùng đúng dạng này). */
export interface ThongBaoCong {
  maGiaoDich: string;
  maDon: string;
  soTien: number;
  /** HMAC-SHA256 hex của `${maGiaoDich}|${maDon}|${soTien}` bằng khoá bí mật của cổng */
  chuKy: string;
}
export type KetQuaThongBao = "da-mo-goi" | "trung-lap" | "cho-kiem-tra" | "sai-chu-ky";
