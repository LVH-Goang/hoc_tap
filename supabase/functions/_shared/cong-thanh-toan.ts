// Logic THUẦN của cổng thanh toán (C14): tính và kiểm chữ ký, quyết định kết quả thông báo, nội dung QR.
// Không dùng npm:, không dùng Deno API, chỉ WebCrypto và TextEncoder, để vitest (Node) import được và test độc lập.
// Quy tắc quyetDinhThongBao PHẢI khớp hàm xu_ly_thong_bao_cong trong migration 20261222000000_chang_6.sql.

export type KetQuaThongBao = "da-mo-goi" | "trung-lap" | "cho-kiem-tra" | "sai-chu-ky";

export interface ThongBaoTho {
  maGiaoDich: string;
  maDon: string;
  soTien: number;
  chuKy: string;
}

const MA_GIAO_DICH = /^[A-Za-z0-9_.:-]{1,64}$/;
const MA_DON = /^KV-[0-9A-F]{10}$/;
const CHU_KY_HEX = /^[0-9a-f]{64}$/;

/** Chuỗi được ký: `${maGiaoDich}|${maDon}|${soTien}` */
export function thongDiepKy(tb: Pick<ThongBaoTho, "maGiaoDich" | "maDon" | "soTien">): string {
  return `${tb.maGiaoDich}|${tb.maDon}|${tb.soTien}`;
}

const sangHex = (b: ArrayBuffer) => Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join("");

/** HMAC-SHA256 dạng hex thường (64 ký tự) */
export async function tinhChuKy(khoaBiMat: string, tb: Pick<ThongBaoTho, "maGiaoDich" | "maDon" | "soTien">): Promise<string> {
  const enc = new TextEncoder();
  const khoa = await crypto.subtle.importKey("raw", enc.encode(khoaBiMat), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return sangHex(await crypto.subtle.sign("HMAC", khoa, enc.encode(thongDiepKy(tb))));
}

/** So hai chuỗi hex cùng độ dài trong thời gian không phụ thuộc vị trí khác nhau */
export function soSanhHang(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let khac = 0;
  for (let i = 0; i < a.length; i++) khac |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return khac === 0;
}

/** Khoá bí mật rỗng thì luôn sai: không bao giờ chấp nhận chữ ký khi chưa cấu hình khoá */
export async function kiemChuKy(khoaBiMat: string | undefined | null, tb: ThongBaoTho): Promise<boolean> {
  if (!khoaBiMat) return false;
  const chuKy = typeof tb.chuKy === "string" ? tb.chuKy.toLowerCase() : "";
  if (!CHU_KY_HEX.test(chuKy)) return false;
  return soSanhHang(await tinhChuKy(khoaBiMat, tb), chuKy);
}

/** Kiểm hình dạng thân yêu cầu. Trả null nếu sai (số tiền phải là số nguyên không âm, đủ nhỏ để tính chính xác). */
export function docThongBao(du: unknown): ThongBaoTho | null {
  if (typeof du !== "object" || du === null) return null;
  const o = du as Record<string, unknown>;
  const { maGiaoDich, maDon, soTien, chuKy } = o;
  if (typeof maGiaoDich !== "string" || !MA_GIAO_DICH.test(maGiaoDich)) return null;
  if (typeof maDon !== "string" || !MA_DON.test(maDon)) return null;
  if (typeof soTien !== "number" || !Number.isSafeInteger(soTien) || soTien < 0) return null;
  if (typeof chuKy !== "string" || chuKy.length > 128) return null;
  return { maGiaoDich, maDon, soTien, chuKy };
}

export interface DonXet {
  trangThai: "cho-tra" | "da-tra" | "het-han" | "cho-kiem-tra";
  soTien: number;
  /** ISO hoặc Date */
  hetHanThanhToanLuc: string | Date;
}

export interface DauVaoQuyetDinh {
  chuKyDung: boolean;
  /** maGiaoDich đã được xử lý trước đó */
  daCoGiaoDich: boolean;
  /** null: không thấy mã đơn */
  don: DonXet | null;
  soTienNhan: number;
  bayGio: Date;
}

export interface QuyetDinh {
  ketQua: KetQuaThongBao;
  /** true chỉ khi được mở gói */
  moGoi: boolean;
  lyDo?: string;
}

/**
 * Quyết định theo thứ tự: chữ ký, trùng, không thấy đơn, đơn đã trả hoặc đang chờ, sai số tiền, đến sau hạn, còn lại mở gói.
 * Đến sau hạn đúng khi bayGio > hạn (đúng hạn đến hết giây cuối cùng vẫn được).
 */
export function quyetDinhThongBao(v: DauVaoQuyetDinh): QuyetDinh {
  if (!v.chuKyDung) return { ketQua: "sai-chu-ky", moGoi: false };
  if (v.daCoGiaoDich) return { ketQua: "trung-lap", moGoi: false };
  if (!v.don) return { ketQua: "cho-kiem-tra", moGoi: false, lyDo: "Không tìm thấy mã đơn." };
  if (v.don.trangThai === "da-tra" || v.don.trangThai === "cho-kiem-tra") {
    return { ketQua: "cho-kiem-tra", moGoi: false, lyDo: "Đơn đã được trả hoặc đang chờ kiểm tra, nhận thêm một khoản." };
  }
  if (v.soTienNhan !== v.don.soTien) {
    return { ketQua: "cho-kiem-tra", moGoi: false, lyDo: `Số tiền nhận ${v.soTienNhan} khác số tiền đơn ${v.don.soTien}.` };
  }
  const han = new Date(v.don.hetHanThanhToanLuc).getTime();
  if (v.don.trangThai === "het-han" || !(han >= v.bayGio.getTime())) {
    return { ketQua: "cho-kiem-tra", moGoi: false, lyDo: "Tiền đến sau khi đơn hết hạn." };
  }
  return { ketQua: "da-mo-goi", moGoi: true };
}

/** Hạn gói mới: cộng từ hạn cũ nếu còn hạn, từ bây giờ nếu đã hết. Không tự gia hạn. */
export function hanGoiMoi(hanCu: Date | null, bayGio: Date, soNgay: number): Date {
  const goc = hanCu && hanCu.getTime() > bayGio.getTime() ? hanCu : bayGio;
  return new Date(goc.getTime() + soNgay * 86_400_000);
}

/**
 * Nội dung QR do máy chủ ghép. Số tiền và mã đơn lấy từ đơn đã lưu, không bao giờ từ trình duyệt.
 * Bản này là dạng thử cho cổng giả lập; khi chủ dự án chọn cổng thật thì thay bằng định dạng của cổng.
 */
export function taoNoiDungQR(maDon: string, soTien: number, soTaiKhoanHienThi: string): string {
  return `KHUVUON|${maDon}|${soTien}|${soTaiKhoanHienThi}`;
}

/** Che số tài khoản khi hiển thị: chỉ giữ 4 số cuối */
export function cheSoTaiKhoan(so: string | undefined | null): string {
  const s = (so ?? "").replace(/\s+/g, "");
  if (s.length < 5) return "Chưa cấu hình";
  return `${"•".repeat(Math.min(s.length - 4, 8))}${s.slice(-4)}`;
}
