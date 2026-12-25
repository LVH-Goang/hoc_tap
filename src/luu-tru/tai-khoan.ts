import type { KhoDuLieu } from "./kho";
import type { Be } from "./kieu-luu";

/**
 * HỢP ĐỒNG CHẶNG 1B: màn hình chỉ nói chuyện với DichVuTaiKhoan, không gọi Supabase trực tiếp (quy tắc 6).
 * Bản thật nằm ở tai-khoan-supabase.ts (agent backend). Build không có VITE_SUPABASE_URL thì dùng bản "chưa cấu hình":
 * web chạy y như chặng 1, không có màn hình phụ huynh, không gọi mạng.
 *
 * Quy ước dữ liệu giữa trình duyệt và máy chủ: JSON camelCase như ví dụ ở C15; cột trong PostgreSQL là snake_case.
 * Mã UUID của bé, lượt học, câu trả lời do trình duyệt tạo. Bé trên máy và bé trên máy chủ dùng chung một id.
 */

export const PHIEN_BAN_CHINH_SACH = "2026-12";
/** Tối đa mỗi lần gửi (C15) */
export const TOI_DA_MOI_LAN_GUI = 200;
/** Mật khẩu ít nhất 10 ký tự (C13b) */
export const MAT_KHAU_TOI_THIEU = 10;

export type MaLoi = "HET_PHIEN" | "KHONG_CO_QUYEN" | "CHUA_DONG_Y" | "DU_LIEU_SAI" | "QUA_NHIEU" | "HET_GOI" | "SAI_SO_TIEN" | "LOI_MAY_CHU";
/** Mọi lỗi API tự viết có đúng dạng này (C15) */
export interface LoiApi { ma: MaLoi; thongBao: string; thuLai: boolean }
export type KetQuaApi<T = void> = { ok: true; gt: T } | { ok: false; loi: LoiApi };

/** Lỗi riêng của đăng nhập, đăng ký. Không bao giờ cho biết email có tồn tại hay không. */
export type LoiDangNhap = "SAI_THONG_TIN" | "TEN_DA_CO" | "EMAIL_CHUA_XAC_MINH" | "MAT_KHAU_YEU" | "BI_KHOA" | "QUA_NHIEU" | "MAT_MANG" | "LOI_MAY_CHU";
export type KetQuaDangNhap<T = void> = { ok: true; gt: T } | { ok: false; loi: LoiDangNhap };

export interface PhienPhuHuynh {
  /** Mã người dùng (UUID) của tài khoản. Dùng để biết dữ liệu học trên máy thuộc tài khoản nào. Không phải thông tin cá nhân, nhưng cũng không ghi log. */
  id: string;
  /** Chỉ giữ trong bộ nhớ để hiển thị. Không ghi log. */
  email: string;
  /** Có khi tài khoản do quản trị cấp sẵn: hiện tên này thay email, và không đổi email được (địa chỉ là giả) */
  tenDangNhap?: string;
  daXacMinhEmail: boolean;
  /** Phiên được tạo từ đường dẫn khôi phục mật khẩu: chỉ được đặt mật khẩu mới */
  khoiPhucMatKhau: boolean;
  /** Giây UNIX lúc vừa đăng nhập bằng mật khẩu. Xoá gia đình cần đăng nhập lại trong vài phút. */
  dangNhapLuc: number;
}

export interface DongY { phienBan: string; dongY: boolean; luc: string }

export type TrangThaiDongBo =
  | { loai: "chua-cau-hinh" }
  | { loai: "chua-dang-nhap" }
  | { loai: "chua-dong-y" }
  | { loai: "het-phien" }
  | { loai: "cho-mang"; conLai: number }
  | { loai: "dang-gui"; conLai: number }
  /** tuChoi: số câu trả lời hoặc lượt học máy chủ từ chối (sai dữ liệu, giờ máy lệch quá nhiều). Không bị xoá, giữ trên máy, chỉ báo ở góc phụ huynh. */
  | { loai: "da-dong-bo"; lanCuoi: string; tuChoi?: number }
  | { loai: "loi"; conLai: number; thongBao: string };

export interface KetQuaChuyen { daNhan: number; trung: number; soBe: number }
export interface BaoCaoBe { gioHoc: number; soCau: number; soDung: number; baiVung: string[]; baiCanLuyen: string[] }
export interface DuLieuGiaDinh { gia_dinh?: unknown; be: unknown[]; luot_hoc: unknown[]; tra_loi: unknown[]; tien_do: unknown[]; dong_y: unknown[]; khu_vuon?: unknown[]; don_hang?: unknown[]; quyen_dung?: unknown[]; tai_khoan?: unknown[]; thuong_tham_gia?: unknown[]; thuong_thang?: unknown[]; bao_cau?: unknown[] }

export interface DichVuTaiKhoan {
  /** false: build không có cấu hình backend. Mọi phương thức khác trả lỗi LOI_MAY_CHU hoặc không làm gì. */
  readonly coBackend: boolean;

  // Phiên đăng nhập
  phien(): Promise<PhienPhuHuynh | null>;
  /** Gọi lại mỗi khi phiên đổi (đăng nhập, đăng xuất, hết hạn, mở link khôi phục). Trả hàm huỷ. */
  ngheDoiPhien(cb: (p: PhienPhuHuynh | null) => void): () => void;
  /** Tên đăng nhập: vào thẳng, không có mã. Email (chỉ khi web bật DANG_KY_EMAIL): phải nhập mã trong thư. lienHe: số Zalo, không bắt buộc. */
  dangKy(emailHoacTen: string, matKhau: string, lienHe?: string): Promise<KetQuaDangNhap<{ canXacMinh: boolean; maKhoiPhuc?: string }>>;
  /** Quên mật khẩu, tài khoản dùng tên: mã khôi phục dùng một lần, xong thì trả mã mới. Sai tên hay sai mã đều là SAI_THONG_TIN. */
  datLaiBangMa(ten: string, ma: string, matKhauMoi: string): Promise<KetQuaDangNhap<{ maKhoiPhuc: string }>>;
  /** Đang đăng nhập mà làm mất mã: gõ mật khẩu đang dùng để lấy mã mới, mã cũ hết dùng */
  xinMaKhoiPhuc(ten: string, matKhau: string): Promise<KetQuaDangNhap<{ maKhoiPhuc: string }>>;
  /** emailHoacTen: email, hoặc tên đăng nhập của tài khoản được cấp sẵn */
  dangNhap(emailHoacTen: string, matKhau: string): Promise<KetQuaDangNhap>;
  /** Gửi lại mã sau 60 giây. Luôn ok để không lộ email có tồn tại. */
  guiLaiMaXacMinh(email: string): Promise<KetQuaDangNhap>;
  /**
   * Nhập mã số gửi qua email. KHÔNG dùng link có token trong địa chỉ: mọi thư (xác minh, khôi phục, đổi email) đều gửi mã số.
   * "khoi-phuc" thành công thì có phiên với khoiPhucMatKhau = true, màn hình chuyển sang đặt mật khẩu mới.
   */
  xacMinhMa(email: string, ma: string, loai: "dang-ky" | "khoi-phuc" | "doi-email"): Promise<KetQuaDangNhap>;
  /** Luôn trả ok (cùng một câu dù email có tồn tại hay không), trừ khi mất mạng hoặc gọi quá nhanh */
  quenMatKhau(email: string): Promise<KetQuaDangNhap>;
  datMatKhauMoi(matKhauMoi: string, dangXuatMayKhac: boolean): Promise<KetQuaDangNhap>;
  /** Phải nhập lại mật khẩu hiện tại: máy gia đình đang đăng nhập có thể bị bé hoặc người khác cầm. Sai mật khẩu hiện tại thì SAI_THONG_TIN. */
  doiEmail(emailMoi: string, matKhauHienTai: string): Promise<KetQuaDangNhap>;
  doiMatKhau(matKhauMoi: string, matKhauHienTai: string): Promise<KetQuaDangNhap>;
  dangXuat(): Promise<void>;

  // Đồng ý lưu dữ liệu (C13: chỉ thêm dòng mới, không sửa; không đánh dấu sẵn)
  dongYHienTai(): Promise<KetQuaApi<DongY | null>>;
  ghiDongY(phienBan: string, dongY: boolean): Promise<KetQuaApi>;

  /**
   * Bé trong kho trên máy này thuộc về tài khoản KHÁC (đã lên máy chủ hoặc được kéo về dưới tài khoản khác): máy dùng chung, đổi tài khoản.
   * Bé chưa từng gắn với tài khoản nào là bé học thử thật. Quy tắc cứng, backend phải giữ:
   *  - chuyenTienDoThu và dongBoNgay CHỈ gửi bé học thử (không có chủ) hoặc bé của chính tài khoản đang đăng nhập; không bao giờ gửi bé của tài khoản khác;
   *  - bé nào lên được máy chủ (hoặc được kéo về) thì ghi nhớ chủ là phien().id;
   *  - xoaBe với bé của tài khoản khác chỉ xoá trên máy, không gọi máy chủ.
   * Màn hình dùng hàm này để hỏi phụ huynh có xoá dữ liệu của tài khoản khác khỏi máy này không, trước khi chuyển tiến độ.
   */
  beCuaTaiKhoanKhac(kho: KhoDuLieu): Promise<Be[]>;
  /** Bé trên máy đã thuộc tài khoản đang đăng nhập (không phải bé học thử, không phải của tài khoản khác) */
  beCuaTaiKhoanNay(kho: KhoDuLieu): Promise<Be[]>;

  // Hồ sơ bé trên máy chủ (bảng be, RLS theo gia đình).
  // luuBe và xoaBe do vuon.tsx gọi mỗi khi bé đổi trên máy. Chưa đăng nhập hoặc chưa đồng ý thì trả ok, không gọi mạng:
  // bé sẽ lên máy chủ lúc chuyenTienDoThu hoặc dongBoNgay.
  // Bé tạo ra lúc mất mạng PHẢI lên được sau đó (hàng đợi hồ sơ bé, hoặc luuBe trước khi gửi dữ liệu học). Một bé lỗi không được làm dừng các bé khác.
  // xoaBe: chưa xoá được trên máy chủ (mất mạng, hết phiên, chưa đồng ý, đã dừng đồng bộ) thì xếp hàng xoá, xoá khi đồng bộ được, và trong lúc chờ không được kéo bé đó về lại.
  dsBe(): Promise<KetQuaApi<Be[]>>;
  /** moi: bé vừa tạo. Chỉ bé vừa tạo sau khi đăng nhập (và đã đồng ý) mới nhận chủ là tài khoản; bé học thử có sẵn thì chỉ lên qua chuyenTienDoThu. */
  luuBe(be: Be, moi?: boolean): Promise<KetQuaApi>;
  xoaBe(beId: string): Promise<KetQuaApi>;
  /** Gọi trước khi xoá bé trên máy: ghi lệnh xoá chờ, không ghi được thì ném lỗi. Trả hàm huỷ. */
  xepXoaBe(kho: KhoDuLieu, beId: string): Promise<() => Promise<void>>;

  // Đồng bộ. Bé không bao giờ phải chờ các hàm này: gọi xong là bỏ đó.
  /** Báo có dữ liệu mới ở máy. Tự gom, tự chờ vài giây, tự thử lại giãn dần, tự dừng khi chưa đăng nhập hoặc chưa đồng ý. */
  baoDuLieuMoi(kho: KhoDuLieu, beId: string): void;
  /**
   * Gửi hết hàng đợi rồi kéo thay đổi từ các máy khác, gộp vào kho (dùng gopTienDo). Dùng khi vừa đăng nhập và khi phụ huynh bấm "Đồng bộ ngay".
   * Không có beId: kéo cả danh sách bé của gia đình về kho (máy mới) rồi đồng bộ từng bé. Gọi xong màn hình gọi useVuon().lamMoi().
   */
  dongBoNgay(kho: KhoDuLieu, beId?: string): Promise<KetQuaApi>;
  /** Số phần còn chờ gửi trên máy (câu, lượt, lệnh xoá bé, hồ sơ bé chờ), đếm từ kho thật. Dùng để cảnh báo trước khi xoá dữ liệu máy. */
  demChuaGui(kho: KhoDuLieu): Promise<number>;
  /** Chuyển toàn bộ tiến độ học thử trên máy (các bé đã có) vào tài khoản. Chạy lại không tạo bản ghi trùng. */
  chuyenTienDoThu(kho: KhoDuLieu): Promise<KetQuaApi<KetQuaChuyen>>;
  trangThaiDongBo(): TrangThaiDongBo;
  ngheDongBo(cb: (t: TrangThaiDongBo) => void): () => void;

  baoCao(beId: string, tuNgay: string, denNgay: string, muiGio: string): Promise<KetQuaApi<BaoCaoBe>>;
  /** Edge xuat-du-lieu */
  xuatDuLieu(): Promise<KetQuaApi<DuLieuGiaDinh>>;
  /** Edge xoa-gia-dinh. cauXacNhan phải đúng chữ "XOA" (hoặc câu do màn hình quy định, backend kiểm tra); phiên phải mới đăng nhập. */
  xoaGiaDinh(cauXacNhan: string): Promise<KetQuaApi>;
}

const chuaCauHinh: KetQuaApi<never> = { ok: false, loi: { ma: "LOI_MAY_CHU", thongBao: "Bản này chưa nối máy chủ.", thuLai: false } };
const chuaCauHinhDn: KetQuaDangNhap<never> = { ok: false, loi: "LOI_MAY_CHU" };

/** Dùng khi build không có VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY. Không gọi mạng. */
export function dichVuChuaCauHinh(): DichVuTaiKhoan {
  return {
    coBackend: false,
    async phien() { return null; },
    ngheDoiPhien() { return () => {}; },
    async dangKy() { return chuaCauHinhDn; }, async dangNhap() { return chuaCauHinhDn; }, async guiLaiMaXacMinh() { return chuaCauHinhDn; },
    async xacMinhMa() { return chuaCauHinhDn; }, async quenMatKhau() { return chuaCauHinhDn; }, async datLaiBangMa() { return chuaCauHinhDn; }, async xinMaKhoiPhuc() { return chuaCauHinhDn; }, async datMatKhauMoi() { return chuaCauHinhDn; },
    async doiEmail() { return chuaCauHinhDn; }, async doiMatKhau() { return chuaCauHinhDn; }, async beCuaTaiKhoanKhac() { return []; }, async beCuaTaiKhoanNay() { return []; }, async dangXuat() { /* không có gì để thoát */ },
    async dongYHienTai() { return chuaCauHinh; }, async ghiDongY() { return chuaCauHinh; },
    async dsBe() { return chuaCauHinh; }, async luuBe() { return chuaCauHinh; }, async xoaBe() { return chuaCauHinh; }, async xepXoaBe() { return async () => {}; },
    baoDuLieuMoi() { /* không đồng bộ */ }, async dongBoNgay() { return chuaCauHinh; }, async demChuaGui() { return 0; }, async chuyenTienDoThu() { return chuaCauHinh; },
    trangThaiDongBo() { return { loai: "chua-cau-hinh" }; }, ngheDongBo() { return () => {}; },
    async baoCao() { return chuaCauHinh; }, async xuatDuLieu() { return chuaCauHinh; }, async xoaGiaDinh() { return chuaCauHinh; },
  };
}

/**
 * Chọn dịch vụ theo cấu hình lúc build. Chỉ nạp mã Supabase khi có cấu hình, nên bản không cấu hình không kéo thêm gì.
 * Chưa đăng nhập thì dịch vụ thật cũng không được gọi mạng (quy tắc 7).
 */
export async function moDichVu(): Promise<DichVuTaiKhoan> {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined, khoa = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  if (!url || !khoa) {
    // Chỉ để xem giao diện phụ huynh: build đặt VITE_THANH_TOAN_GIA_LAP=1 mà không có Supabase, và trình duyệt đặt localStorage "gia-lap-tai-khoan"="1" (để các test cũ không bị đổi hành vi). Bản không có cờ giữ nguyên như cũ.
    if ((import.meta.env.VITE_THANH_TOAN_GIA_LAP as string | undefined) === "1" && localStorage.getItem("gia-lap-tai-khoan") === "1") return (await import("./tai-khoan-gia-lap")).dichVuTaiKhoanGiaLap();
    return dichVuChuaCauHinh();
  }
  try {
    const { taoDichVuSupabase } = await import("./tai-khoan-supabase");
    return taoDichVuSupabase(url, khoa);
  } catch { return dichVuChuaCauHinh(); }
}
