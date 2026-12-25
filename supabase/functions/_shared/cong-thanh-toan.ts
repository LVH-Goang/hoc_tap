// Logic THUẦN của cổng thanh toán (C14): tính và kiểm chữ ký, quyết định kết quả thông báo, nội dung QR.
// Không dùng npm:, không dùng Deno API, chỉ WebCrypto và TextEncoder, để vitest (Node) import được và test độc lập.
// Quy tắc quyetDinhThongBao PHẢI khớp hàm xu_ly_thong_bao_cong trong migration 20261224010000_cho_tien_den_tre.sql.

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

/** Số tiền kiểu Việt Nam để người đọc: 60 000 (khớp hàm tien_viet trong cơ sở dữ liệu) */
export const tienViet = (n: number): string => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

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

/** Tiền chuyển đúng giờ nhưng ngân hàng báo chậm: nhận thêm 30 phút sau hạn hiển thị */
export const CHO_THEM_MS = 30 * 60_000;

/**
 * Quyết định theo thứ tự: chữ ký, trùng, không thấy đơn, đơn đã trả hoặc đang chờ, sai số tiền, đến sau hạn, còn lại mở gói.
 * Đến sau hạn đúng khi bayGio > hạn + CHO_THEM_MS. Trạng thái het-han chỉ để hiển thị nên không chặn trong khoảng chờ thêm.
 */
export function quyetDinhThongBao(v: DauVaoQuyetDinh): QuyetDinh {
  if (!v.chuKyDung) return { ketQua: "sai-chu-ky", moGoi: false };
  if (v.daCoGiaoDich) return { ketQua: "trung-lap", moGoi: false };
  if (!v.don) return { ketQua: "cho-kiem-tra", moGoi: false, lyDo: "Không tìm thấy mã đơn." };
  if (v.don.trangThai === "da-tra" || v.don.trangThai === "cho-kiem-tra") {
    return { ketQua: "cho-kiem-tra", moGoi: false, lyDo: "Đơn đã được trả hoặc đang chờ kiểm tra, nhận thêm một khoản." };
  }
  if (v.soTienNhan !== v.don.soTien) {
    return { ketQua: "cho-kiem-tra", moGoi: false, lyDo: `Số tiền nhận ${tienViet(v.soTienNhan)} khác số tiền đơn ${tienViet(v.don.soTien)}.` };
  }
  const han = new Date(v.don.hetHanThanhToanLuc).getTime();
  if (!(han + CHO_THEM_MS >= v.bayGio.getTime())) {
    return { ketQua: "cho-kiem-tra", moGoi: false, lyDo: "Tiền đến sau khi đơn hết hạn." };
  }
  return { ketQua: "da-mo-goi", moGoi: true };
}

/** Hạn gói mới: cộng từ hạn cũ nếu còn hạn, từ bây giờ nếu đã hết. Không tự gia hạn. */
export function hanGoiMoi(hanCu: Date | null, bayGio: Date, soNgay: number): Date {
  const goc = hanCu && hanCu.getTime() > bayGio.getTime() ? hanCu : bayGio;
  return new Date(goc.getTime() + soNgay * 86_400_000);
}

// ------------------------------------------------------------------ Tài khoản nhận tiền và mã VietQR

export interface TaiKhoanNhan { maNganHang: string; soTaiKhoan: string; tenNhan: string }

/** Tên ngân hàng theo mã BIN 6 số, chỉ để phụ huynh đọc. Mã không có ở đây vẫn dùng được, màn hình hiện mã số. */
const TEN_NGAN_HANG: Record<string, string> = {
  "970436": "Vietcombank", "970415": "VietinBank", "970418": "BIDV", "970405": "Agribank", "970422": "MB Bank", "970407": "Techcombank",
  "970416": "ACB", "970432": "VPBank", "970423": "TPBank", "970403": "Sacombank", "970441": "VIB", "970443": "SHB", "970437": "HDBank", "970426": "MSB", "970448": "OCB",
};
export const tenNganHang = (bin: string): string => TEN_NGAN_HANG[bin] ?? `Ngân hàng mã ${bin}`;

/** Đọc tài khoản nhận tiền từ cấu hình. Thiếu hoặc sai một ô thì trả null: không được tạo đơn, vì phụ huynh sẽ không biết chuyển vào đâu. */
export function docTaiKhoanNhan(doc: (ten: string) => string | undefined): TaiKhoanNhan | null {
  const maNganHang = (doc("MA_NGAN_HANG_NHAN") ?? "").trim(), soTaiKhoan = (doc("SO_TAI_KHOAN_NHAN") ?? "").replace(/\s+/g, ""), tenNhan = (doc("TEN_CHU_TAI_KHOAN_NHAN") ?? "").trim();
  if (!/^\d{6}$/.test(maNganHang) || !/^[A-Za-z0-9]{5,19}$/.test(soTaiKhoan) || !tenNhan) return null;
  return { maNganHang, soTaiKhoan, tenNhan: tenNhan.slice(0, 60) };
}

/** Nội dung chuyển khoản: mã đơn bỏ dấu gạch, vì nhiều ngân hàng xoá ký tự lạ. KV-0123456789 thành KV0123456789 */
export const noiDungChuyen = (maDon: string): string => maDon.replace("-", "");

/** CRC-16/CCITT-FALSE, 4 chữ số hex hoa (chuẩn EMVCo, trường 63) */
export function crc16(chu: string): string {
  let c = 0xffff;
  for (const b of new TextEncoder().encode(chu)) {
    c ^= b << 8;
    for (let i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xffff : (c << 1) & 0xffff;
  }
  return c.toString(16).toUpperCase().padStart(4, "0");
}

const truong = (ma: string, gt: string) => ma + String(gt.length).padStart(2, "0") + gt;

/**
 * Nội dung mã VietQR (chuẩn EMVCo, dịch vụ chuyển nhanh tới tài khoản QRIBFTTA). Ứng dụng ngân hàng quét là điền sẵn tài khoản, số tiền, nội dung.
 * Số tiền và mã đơn lấy từ đơn đã lưu ở máy chủ, không bao giờ từ trình duyệt.
 */
export function taoVietQR(tk: Pick<TaiKhoanNhan, "maNganHang" | "soTaiKhoan">, soTien: number, noiDung: string): string {
  const nhan = truong("00", tk.maNganHang) + truong("01", tk.soTaiKhoan);
  const than = truong("00", "01") + truong("01", "12") + truong("38", truong("00", "A000000727") + truong("01", nhan) + truong("02", "QRIBFTTA"))
    + truong("53", "704") + truong("54", String(soTien)) + truong("58", "VN") + truong("62", truong("08", noiDung)) + "6304";
  return than + crc16(than);
}

// ------------------------------------------------------------------ Thông báo có tiền từ SePay
// Tài liệu: developer.sepay.vn. SePay theo dõi tài khoản ngân hàng của chủ dự án và gọi tới mỗi khi có giao dịch.
// Xác thực: X-SePay-Signature = "sha256=" + HMAC-SHA256(`${X-SePay-Timestamp}.${thân gốc}`). Phải ký trên thân gốc, không phải JSON ghép lại.

/**
 * SePay khuyên 5 phút, nhưng gửi lại sau khi máy chủ lỗi kéo dài nhiều giờ, chưa rõ có ký giờ mới không: từ chối nhầm là mất tiền của phụ huynh.
 * Gửi lại thông báo cũ không gây hại, vì mỗi mã giao dịch chỉ được xử lý một lần (khoá duy nhất trong bảng giao_dich).
 */
const LECH_GIO_TOI_DA_GIAY = 86_400;

export async function kiemChuKySePay(khoaBiMat: string | undefined | null, chuKy: string | null, gio: string | null, thanGoc: string, bayGioMs: number): Promise<boolean> {
  if (!khoaBiMat || !chuKy || !gio || !/^\d{9,11}$/.test(gio)) return false;
  if (Math.abs(bayGioMs / 1000 - Number(gio)) > LECH_GIO_TOI_DA_GIAY) return false;
  const nhan = /^sha256=([0-9a-f]{64})$/i.exec(chuKy)?.[1].toLowerCase();
  if (!nhan) return false;
  const enc = new TextEncoder();
  const khoa = await crypto.subtle.importKey("raw", enc.encode(khoaBiMat), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return soSanhHang(sangHex(await crypto.subtle.sign("HMAC", khoa, enc.encode(`${gio}.${thanGoc}`))), nhan);
}

/** Ghi thay mã đơn khi nội dung chuyển khoản không có mã: khoản vào danh sách chờ người xử lý */
export const KHONG_CO_MA_DON = "KHONG-CO-MA";

/** Tìm mã đơn trong nội dung chuyển khoản. Mã luôn đúng 10 ký tự nên chữ ngân hàng dính trước hay sau (KV0123456789CK) không sao. Có hai mã khác nhau thì coi như không rõ, để người xử lý xem. */
export function timMaDon(...chu: (string | null | undefined)[]): string {
  const thay = new Set<string>();
  for (const c of chu) for (const m of (c ?? "").toUpperCase().matchAll(/KV[\s-]?([0-9A-F]{10})/g)) thay.add(`KV-${m[1]}`);
  return thay.size === 1 ? [...thay][0] : KHONG_CO_MA_DON;
}

/** "bo-qua": giao dịch tiền ra, không liên quan. null: sai hình dạng. Không giữ lại nội dung chuyển khoản hay tên người gửi. */
export function docThongBaoSePay(du: unknown): { maGiaoDich: string; maDon: string; soTien: number } | "bo-qua" | null {
  if (typeof du !== "object" || du === null) return null;
  const { id, transferType, transferAmount, code, content } = du as Record<string, unknown>;
  if (typeof id !== "number" || !Number.isSafeInteger(id) || id <= 0) return null;
  if (transferType === "out") return "bo-qua";
  if (transferType !== "in" || typeof transferAmount !== "number" || !Number.isSafeInteger(transferAmount) || transferAmount < 0) return null;
  const chu = (x: unknown) => (typeof x === "string" ? x : null);
  return { maGiaoDich: `SEPAY-${id}`, maDon: timMaDon(chu(code), chu(content)), soTien: transferAmount };
}

/** Che số tài khoản khi hiển thị: chỉ giữ 4 số cuối */
export function cheSoTaiKhoan(so: string | undefined | null): string {
  const s = (so ?? "").replace(/\s+/g, "");
  if (s.length < 5) return "Chưa cấu hình";
  return `${"•".repeat(Math.min(s.length - 4, 8))}${s.slice(-4)}`;
}
