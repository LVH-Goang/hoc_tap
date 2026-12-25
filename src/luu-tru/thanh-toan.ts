/**
 * HỢP ĐỒNG CHẶNG 6 (C14, C15): màn hình chỉ nói chuyện với DichVuThanhToan, không gọi Supabase trực tiếp (quy tắc 6).
 * Số tiền, hạn gói, trạng thái đơn luôn do máy chủ quyết. Trình duyệt chỉ hiển thị.
 * Bản thật: thanh-toan-supabase.ts (agent backend). Bản giả lập trên máy: thanh-toan-gia-lap.ts (dùng cho giao diện và test, không mạng).
 * Tiền viết theo kiểu Việt Nam khi hiển thị: 12 000 đ. Trong dữ liệu là số nguyên đồng.
 */
import type { GoiNoiDung } from "./noi-dung-tra-phi";
import type { KetQuaApi, LoiApi } from "./tai-khoan";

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
  /** Mã KV-... để phụ huynh gửi người hỗ trợ, trùng mã ở trang quản trị. Không lấy được thì không có. */
  maDon?: string;
  /** Quản trị đã đánh dấu trả lại tiền: những ngày chưa dùng của đơn bị trừ khỏi gói. trangThai vẫn là da-tra. */
  hoanLuc?: string;
}

/** Tin của ban quản trị cho phụ huynh, chỉ hiện ở góc phụ huynh, không hiện cho bé */
export interface ThongBaoPh { id: string; tieuDe: string; noiDung: string; dangLuc: string }

/** Thông tin để vẽ mã QR. noiDungQR do máy chủ tạo; web không tự ghép số tiền. */
export interface DonVuaTao {
  don: DonHang;
  maDon: string;
  noiDungQR: string;
  soTaiKhoanHienThi: string;
  /** Để phụ huynh tự chuyển khi không quét được mã. noiDung phải ghi đúng thì máy chủ mới nhận ra đơn. */
  chuyenKhoan?: { nganHang: string; soTaiKhoan: string; tenNhan: string; noiDung: string };
}

export interface QuyenDung {
  /** Còn gói trả phí không. Máy chủ xác nhận, không tin trình duyệt. */
  conGoi: boolean;
  /** Quản trị tích VIP: học hết, không có ngày hết hạn. hetHanLuc (nếu có) là hạn của gói đã mua. */
  vip?: boolean;
  hetHanLuc?: string;
  /** Sắp hết (còn ≤ 7 ngày): nhắc phụ huynh */
  sapHet: boolean;
}

/** Thưởng tháng: học đủ 12 ngày (mỗi ngày từ 10 câu) thì đủ điều kiện, mỗi khối quản trị chọn một bé, quà là 30 ngày học hết mọi bài. thang dạng "2026-12". */
export interface BeThuong { beId: string; ten: string; conVat: string; lop: number; ma?: number; soNgay: number; soNgayTruoc: number }
export interface BeDaThuong { thang: string; lop: number; ten: string; ma: number; cuaToi: boolean; /** Trao trong 30 ngày qua */ moi: boolean }
export interface ThuongCuaToi { thang: string; be: BeThuong[]; daTrao: BeDaThuong[] }
/** Bé đủ điều kiện, ở trang quản trị. daThuong: số lần đã được thưởng. */
export interface UngVien { beId: string; ten: string; lop: number; ma: number; soNgay: number; taiKhoan: string; lienHe: string; daThuong: number }
export interface DsThuong { daHet: boolean; ungVien: UngVien[]; daTrao: { lop: number; beId: string; ten: string; ma: number; soNgay: number }[] }

/** Báo cáo của trang quản trị: chỉ số tổng, không có tên bé hay tên nhà. Ngày theo giờ Việt Nam. */
export interface SoBai { ma: string; luot: number; dung: number; cau: number }
export interface BaoCaoQuanTri {
  soNha: number; /** 30 ngày qua */ nhaMoi: number;
  /** dangHoc: có làm bài trong 7 ngày qua */
  beTheoLop: { lop: number; so: number; dangHoc: number }[];
  /** 30 ngày, ngày cuối là hôm nay */
  theoNgay: { ngay: string; be: number; luot: number }[];
  baiNhieu: SoBai[]; /** Từ 5 lượt trở lên và đúng dưới 80% */ baiKho: SoBai[];
  vip: number; conGoi: number; /** Hết hạn trong 7 ngày tới */ sapHet: number; choXuLy: number;
  /** 6 tháng, tháng cuối là tháng này. Chỉ tiền đã nhận và đã mở gói. */
  thu: { thang: string; tien: number; don: number }[];
}

/** Phụ huynh báo một câu sai. Chữ của câu gửi kèm vì câu có thể được sửa sau đó. Không gửi tên hay mã của bé. */
export type LyDoBao = "dap-an-sai" | "de-kho-hieu" | "hinh-sai" | "khac";
export interface CauBao { maBai: string; mau: string; mucDo: 1 | 2 | 3; hat: number; lyDo: LyDoBao; /** Tối đa 300 chữ; bắt buộc từ 3 chữ khi lyDo là khac */ ghiChu: string; de: string; dapAn: string; /** Rỗng: không có hoặc không gửi */ traLoi: string }
/** Câu bị báo ở trang quản trị, gom theo mã bài và mẫu câu. Chữ của câu lấy từ lần báo mới nhất. Không nói nhà nào báo. */
export interface CauBiBao {
  maBai: string; mau: string; mucDo: 1 | 2 | 3; hat: number; de: string; dapAn: string; traLoi: string; soNha: number; luc: string;
  /** Các dòng của nhóm, gửi lại khi đánh dấu xong */ ids: string[];
  /** Tối đa 10 ý, có ghi chú xếp trước */ y: { lyDo: LyDoBao; ghiChu: string }[];
  ketQua?: KetQuaBao; xuLyLuc?: string;
}
export type KetQuaBao = "da-sua" | "khong-sai";

export interface DichVuThanhToan {
  readonly coBackend: boolean;
  dsGoi(): Promise<KetQuaApi<Goi[]>>;
  quyenDung(): Promise<KetQuaApi<QuyenDung>>;
  /** Bài giảng và câu hỏi của bài cần gói. null: máy đã có đúng bản này. Không còn gói thì máy chủ trả HET_GOI. */
  noiDungTraPhi(phienBan?: string): Promise<KetQuaApi<GoiNoiDung | null>>;
  /** khoaChongLap: cùng khoá thì trả lại đúng đơn cũ, không tạo đơn thứ hai */
  taoDon(goiId: string, khoaChongLap: string): Promise<KetQuaApi<DonVuaTao>>;
  trangThaiDon(donId: string): Promise<KetQuaApi<DonHang>>;
  lichSuDon(): Promise<KetQuaApi<DonHang[]>>;
  /** Tin còn hạn, mới nhất trước, tối đa 3 */
  thongBao(): Promise<KetQuaApi<ThongBaoPh[]>>;
  thuongCuaToi(): Promise<KetQuaApi<ThuongCuaToi>>;
  /** Mặc định bé không tham gia. Tham gia thì có mã ngắn; rút thì không còn hiện cho nhà khác. */
  datThamGiaThuong(beId: string, co: boolean): Promise<KetQuaApi<{ ma?: number }>>;
  /** Báo lại đúng câu đó thì thay lần trước. Mỗi nhà tối đa 30 câu đang chờ xem. */
  guiBaoCau(cau: CauBao): Promise<KetQuaApi>;
}

/** Quản trị: trang riêng, bắt buộc xác thực hai lớp, ghi nhật ký (C14). Giáo viên chỉ duyệt nội dung. */
export type VaiTroQuanTri = "quan-tri" | "giao-vien";
export interface BaiChoDuyet { maBai: string; phienBan: number; tieuDe: string; trangThai: "cho-duyet" | "da-duyet" | "tra-lai"; ghiChu?: string }
export interface DonQuanTri extends DonHang {
  giaDinhId: string;
  lyDoChoKiemTra?: string;
  /** Mã (KV-...) phụ huynh ghi khi chuyển khoản, để đối chiếu sao kê. Khoản không gắn đơn: mã cổng báo về, không khớp đơn nào. */
  maDon?: string;
  /** Mã giao dịch của cổng cho khoản đang chờ xử lý (nếu có) */
  maGiaoDich?: string;
  /**
   * true: tiền đã nhận nhưng không khớp đơn nào (C14, sai nội dung). Khi đó soTien là số tiền NHẬN, taoLuc là giờ nhận,
   * goiId và giaDinhId là chuỗi rỗng, trangThai là cho-kiem-tra: chưa biết của nhà nào nên không cấp gói thẳng từ dòng này được.
   */
  khongGanDon?: true;
  /** Khoản không gắn đơn đã được đánh dấu xử lý (xuLyKhoan). Chỉ gặp khi xem tất cả; khi đó đừng hiện nhãn "chờ kiểm tra". */
  daXuLy?: true;
}
/** xuLyKhoan không thành công thì ném lỗi này; loi đúng dạng C15 như các phương thức khác */
export class LoiXuLyKhoan extends Error {
  constructor(public readonly loi: LoiApi) { super(loi.thongBao); this.name = "LoiXuLyKhoan"; }
}
/** Dạng chung của một khoản không gắn đơn, dùng cho cả bản thật và bản giả lập */
export const khoanKhongGanDon = (k: { id: string; maGiaoDich: string; maDon: string; soTien: number; lyDoChoKiemTra: string; nhanLuc: string; daXuLy: boolean }): DonQuanTri => ({
  id: k.id, goiId: "", tenGoi: "Khoản tiền không khớp đơn nào", soTien: k.soTien, trangThai: "cho-kiem-tra",
  taoLuc: k.nhanLuc, hetHanThanhToanLuc: k.nhanLuc, giaDinhId: "", lyDoChoKiemTra: k.lyDoChoKiemTra,
  maDon: k.maDon, maGiaoDich: k.maGiaoDich, khongGanDon: true, ...(k.daXuLy ? { daXuLy: true as const } : {}),
});

/** Một tài khoản phụ huynh ở trang quản trị. coTen: đăng nhập bằng tên nên quản trị đặt lại được mật khẩu; ngược lại ten là email. lienHe: phụ huynh tự ghi lúc đăng ký. */
export interface TaiKhoanPh { id: string; coTen: boolean; tuDangKy: boolean; vip: boolean; ten: string; ghiChu: string; lienHe: string; giaDinhId: string; taoLuc: string; goiHetHanLuc?: string; /** Đang bị khoá: không đăng nhập được, dữ liệu còn nguyên */ khoa: boolean }
/** con-goi: gói còn hạn. sap-het: còn hạn dưới 7 ngày. het-goi: từng có gói, nay hết. chua-mua: chưa từng có gói và không VIP. */
export type LocTaiKhoan = "tat-ca" | "con-goi" | "sap-het" | "het-goi" | "chua-mua" | "vip" | "khoa";
/**
 * Một nhà ở trang quản trị. Bé chỉ có lớp và số lượt, KHÔNG có biệt danh: quản trị không cần biết tên bé để hỗ trợ.
 * hocLuc: lần học gần nhất đã lên máy chủ.
 */
export interface ChiTietNha {
  taiKhoan: TaiKhoanPh;
  /** Lần đăng nhập gần nhất */ dangNhapLuc?: string;
  be: { lop: number; luot30: number; hocLuc?: string }[];
  don: DonQuanTri[];
  /** Việc quản trị đã làm với nhà này, mới nhất trước, tối đa 20 */ nhatKy: DongNhatKy[];
}
/** ten: tên đăng nhập hoặc email của người làm. ve: tên tài khoản, mã bài, mã đơn... (chuỗi để đọc, rỗng nếu không còn). lyDo: phần chữ quản trị ghi. */
export interface DongNhatKy { id: string; luc: string; ten: string; hanhDong: string; ve: string; lyDo?: string }
export type NhomNhatKy = "tat-ca" | "tai-khoan" | "tien" | "noi-dung" | "thong-bao";

/** Số việc đang chờ ở trang Tổng quan. Tháng thưởng xét là tháng vừa hết. */
export interface TongQuanQuanTri {
  /** Khoản không khớp đơn và đơn chờ kiểm tra */ tienCho: number;
  /** Câu phụ huynh báo sai, chưa xem */ cauBao: number;
  baiCho: number; sapHet: number;
  thuong: { thang: string; /** Khối có bé đủ ngày mà chưa trao */ khoiCho: number[] };
  nhaMoi7: number; beHocHomNay: number; luotHomNay: number; thuThangNay: number; taiKhoanKhoa: number;
  moiNhat: { ten: string; taoLuc: string }[];
}
/** Gói ở trang quản trị: thêm trạng thái bán. */
export interface GoiQuanTri extends Goi { dangBan: boolean; /** Số đơn đã trả của gói này, không tính đơn đã hoàn */ daBan: number }
export interface SuaGoi { gia: number; soNgay: number; hoanTien: string; moTa: string[]; dangBan: boolean }
export interface ThongBaoQuanTri extends ThongBaoPh { hetHanLuc: string; /** Đã gỡ hoặc quá hạn */ daNgung: boolean }

/** Mật khẩu máy tạo, máy chủ chỉ trả đúng một lần. Chỉ giữ trong bộ nhớ của màn hình, không ghi đâu cả. */
export interface MatKhauMoi { id: string; ten: string; matKhau: string; maKhoiPhuc: string }

/** Một điện thoại có ứng dụng xác thực của người đang đăng nhập */
export interface MayXacThuc { id: string; ten: string; themLuc: string }
/** Điện thoại đang thêm, chưa xác nhận. maQR và khoa chỉ có lúc này: giữ trong bộ nhớ của màn hình, không ghi đâu cả. */
export interface MayMoi { id: string; ten: string; maQR: string; khoa: string }

export interface DichVuQuanTri {
  readonly coBackend: boolean;
  /** null: chưa đăng nhập quản trị hoặc chưa qua lớp xác thực thứ hai */
  vaiTro(): Promise<VaiTroQuanTri | null>;
  dangNhap(email: string, matKhau: string, maHaiLop: string): Promise<KetQuaApi<VaiTroQuanTri>>;
  dangXuat(): Promise<void>;
  /**
   * Cài mã lần đầu: đúng mật khẩu, có vai trò quản trị hoặc giáo viên và CHƯA có điện thoại nào. Ngoài ra đều trả KHONG_CO_QUYEN, không nói vì sao.
   * Xong bước này chưa được vào: phải xacNhanMay. Bỏ dở thì gọi dangXuat.
   */
  batDauCaiMa(email: string, matKhau: string): Promise<KetQuaApi<MayMoi>>;
  /** Gõ đúng mã đang hiện trên điện thoại mới thì điện thoại đó mới được dùng, và phiên này đủ hai lớp */
  xacNhanMay(may: MayMoi, ma: string): Promise<KetQuaApi<VaiTroQuanTri>>;
  /** Các việc dưới cần đã đăng nhập đủ hai lớp. Tên điện thoại 1 đến 30 chữ, không trùng. */
  dsMayXacThuc(): Promise<KetQuaApi<MayXacThuc[]>>;
  themMay(ten: string): Promise<KetQuaApi<MayMoi>>;
  /** maConLai: mã trên một điện thoại KHÁC còn giữ, để không ai tự khoá mình ở ngoài. Điện thoại cuối cùng thì không gỡ được. */
  goMay(id: string, maConLai: string): Promise<KetQuaApi>;
  /** Gói đang bán, đọc bằng phiên quản trị (không phụ thuộc phiên phụ huynh) */
  dsGoi(): Promise<KetQuaApi<Goi[]>>;
  dsBai(tuKhoa: string): Promise<KetQuaApi<BaiChoDuyet[]>>;
  duyetBai(maBai: string, phienBan: number, quyetDinh: "duyet" | "tra-lai", ghiChu: string): Promise<KetQuaApi<BaiChoDuyet>>;
  /** Quản trị và giáo viên đều dùng được. daXong: các câu đã xử lý, mới nhất trước. */
  dsBaoCau(daXong: boolean): Promise<KetQuaApi<CauBiBao[]>>;
  /** Chỉ đánh dấu, web không tự sửa câu. ghiChu tối đa 500 chữ, vào nhật ký. */
  xuLyBaoCau(ids: string[], ketQua: KetQuaBao, ghiChu: string): Promise<KetQuaApi>;
  dsDon(chiChoXuLy: boolean): Promise<KetQuaApi<DonQuanTri[]>>;
  /** lyDo bắt buộc; giáo viên gọi thì KHONG_CO_QUYEN */
  capGoi(giaDinhId: string, goiId: string, lyDo: string): Promise<KetQuaApi<{ hetHanLuc: string }>>;
  /**
   * Đánh dấu đã xử lý một khoản không gắn đơn (khongGanDon). Chỉ quản trị; lyDo bắt buộc, 5 đến 500 ký tự như capGoi. Không mở gói.
   * Gọi lặp vẫn xong, không ghi nhật ký lần hai. Hỏng thì ném LoiXuLyKhoan.
   */
  xuLyKhoan(maGiaoDich: string, lyDo: string): Promise<void>;
  /** Các việc dưới chỉ dành cho quản trị; giáo viên gọi thì KHONG_CO_QUYEN */
  dsTaiKhoan(tuKhoa: string, loc?: LocTaiKhoan): Promise<KetQuaApi<TaiKhoanPh[]>>;
  /** ten đúng DANG_TEN; ghiChu tối đa 120 chữ. Tên đã dùng thì DU_LIEU_SAI. */
  taoTaiKhoan(ten: string, ghiChu: string, vip: boolean): Promise<KetQuaApi<MatKhauMoi>>;
  /** Đổi mật khẩu của tài khoản đã cấp và đăng xuất mọi máy đang dùng nó */
  datLaiMatKhau(id: string): Promise<KetQuaApi<MatKhauMoi>>;
  /** VIP: nhà đó học hết không cần mua gói, tới khi bỏ tích */
  datVip(giaDinhId: string, vip: boolean): Promise<KetQuaApi>;
  tongQuan(): Promise<KetQuaApi<TongQuanQuanTri>>;
  chiTietNha(giaDinhId: string): Promise<KetQuaApi<ChiTietNha>>;
  /** Chỉ tài khoản coTen. Mỗi mục tối đa 120 chữ. */
  suaGhiChu(id: string, ghiChu: string, lienHe: string): Promise<KetQuaApi>;
  /** Khoá: đăng xuất mọi máy và không đăng nhập lại được. Không khoá được tài khoản quản trị. lyDo bắt buộc khi khoá, 5 đến 500 ký tự. */
  datKhoa(id: string, khoa: boolean, lyDo: string): Promise<KetQuaApi>;
  /** Xoá hẳn tài khoản cùng mọi dữ liệu của nhà đó, không lấy lại được. tenXacNhan phải đúng TaiKhoanPh.ten. Không xoá được tài khoản quản trị. lyDo 5 đến 500 ký tự. */
  xoaTaiKhoan(id: string, tenXacNhan: string, lyDo: string): Promise<KetQuaApi>;
  /** Đánh dấu đã trả lại tiền cho đơn da-tra: trừ những ngày chưa dùng của đơn khỏi gói. Hệ thống không tự chuyển tiền. Gọi lặp không trừ hai lần. lyDo 5 đến 500 ký tự. */
  hoanTien(donId: string, lyDo: string): Promise<KetQuaApi<{ hetHanLuc?: string }>>;
  /** Mọi gói có thu tiền, kể cả đang ngừng bán */
  dsGoiQuanTri(): Promise<KetQuaApi<GoiQuanTri[]>>;
  /** gia 1 000 đến 10 000 000 đồng, soNgay 1 đến 3650, hoanTien 1 đến 500 chữ, moTa 1 đến 6 dòng, mỗi dòng 1 đến 120 chữ. Đơn đã tạo giữ giá và số ngày cũ. */
  suaGoi(goiId: string, sua: SuaGoi): Promise<KetQuaApi<GoiQuanTri>>;
  /** 20 tin gần nhất */
  dsThongBao(): Promise<KetQuaApi<ThongBaoQuanTri[]>>;
  /** tieuDe 3 đến 80 chữ, noiDung 3 đến 500 chữ, soNgay hiện 1 đến 90. Không quá 3 tin đang hiện. */
  dangThongBao(tieuDe: string, noiDung: string, soNgay: number): Promise<KetQuaApi<ThongBaoQuanTri>>;
  goThongBao(id: string): Promise<KetQuaApi>;
  /** 50 dòng một lần, mới nhất trước. truocId: id dòng cuối đã có, để xem tiếp. Bỏ các dòng chỉ xem. */
  nhatKy(nhom: NhomNhatKy, truocId?: string): Promise<KetQuaApi<{ dong: DongNhatKy[]; con: boolean }>>;
  baoCao(): Promise<KetQuaApi<BaoCaoQuanTri>>;
  dsThuong(thang: string): Promise<KetQuaApi<DsThuong>>;
  /** Chỉ khi tháng đã hết, mỗi khối một lần. Cộng 30 ngày cho nhà của bé. */
  traoThuong(thang: string, beId: string): Promise<KetQuaApi<{ hetHanLuc: string }>>;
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
