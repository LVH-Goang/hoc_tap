// Mã PIN 4 số của Góc phụ huynh. Chỉ là khoá để bé nhỏ không vào nhầm, KHÔNG phải bảo mật chống người cố ý
// (4 số chỉ có 10 000 khả năng). Lưu băm PBKDF2 trong cài đặt của kho trên máy này, không đồng bộ lên mạng.
// Quên PIN: dùng mã khôi phục 8 ký tự (hiện một lần lúc đặt PIN). Mất cả hai (hoặc bé tự đặt PIN trước): xin bỏ PIN,
// chờ đủ CHO_BO_PIN rồi đặt PIN mới, không mất tiến độ. Trong lúc chờ mà ai nhập đúng PIN thì yêu cầu bị huỷ và được báo lại.
import { bam as bamNhanh } from "../noi-dung/xao";
import type { KhoDuLieu } from "./kho";

const KHOA = "pinPhuHuynh";
const KHOA_SAI = "pinSaiLien";
const KHOA_BO = "pinXinBo";
/** Chờ bao lâu từ lúc xin bỏ PIN (mili giây): đủ dài để phụ huynh kịp thấy nếu là bé bấm */
export const CHO_BO_PIN = 24 * 3600_000;
const VONG = 60_000;
export const SO_LAN_SAI_TOI_DA = 5;
/** Khoá bao lâu sau khi nhập sai đủ lần (mili giây) */
export const THOI_GIAN_KHOA = 60_000;
const KY_TU_MA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // bỏ O, 0, I, 1 cho khỏi nhầm

interface BanLuu { muoi: string; bam: string; muoiMa: string; bamMa: string }
interface TrangSai { lan: number; khoaDen: number }

const hex = (b: ArrayBuffer | Uint8Array) => [...new Uint8Array(b as ArrayBuffer)].map((x) => x.toString(16).padStart(2, "0")).join("");
const tuHex = (s: string) => new Uint8Array((s.match(/../g) ?? []).map((x) => parseInt(x, 16)));

async function bam(chuoi: string, muoi: string): Promise<string> {
  // Mở web qua http:// trong mạng nhà thì trình duyệt không có crypto.subtle. PIN chỉ chặn bấm nhầm nên băm đơn giản là đủ.
  if (!globalThis.crypto?.subtle) { let h = `${muoi}|${chuoi}`; for (let i = 0; i < 2000; i++) h = `${bamNhanh(`${i}|${h}`)}|${muoi}`; return `d${h}`; }
  const khoa = await crypto.subtle.importKey("raw", new TextEncoder().encode(chuoi), "PBKDF2", false, ["deriveBits"]);
  const kq = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: tuHex(muoi), iterations: VONG }, khoa, 256);
  return hex(kq);
}
const muoiMoi = () => hex(crypto.getRandomValues(new Uint8Array(16)));
const soSanh = (a: string, b: string) => { let d = a.length ^ b.length; for (let i = 0; i < Math.min(a.length, b.length); i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

export const laPinHopLe = (pin: string) => /^\d{4}$/.test(pin);
const chuanMa = (ma: string) => ma.toUpperCase().replace(/[^A-Z0-9]/g, "");
const taoMaKhoiPhuc = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (x) => KY_TU_MA[x % KY_TU_MA.length]).join("");
/** Hiện mã khôi phục dạng ABCD-EFGH cho dễ chép */
export const hienMaKhoiPhuc = (ma: string) => `${ma.slice(0, 4)}-${ma.slice(4)}`;

async function docBan(kho: KhoDuLieu): Promise<BanLuu | null> {
  const s = await kho.docCaiDat(KHOA);
  if (!s) return null;
  try { const b = JSON.parse(s) as BanLuu; return b.muoi && b.bam ? b : null; } catch { return null; }
}
async function docSai(kho: KhoDuLieu): Promise<TrangSai> {
  try { const t = JSON.parse((await kho.docCaiDat(KHOA_SAI)) ?? "") as TrangSai; return { lan: t.lan | 0, khoaDen: Number(t.khoaDen) || 0 }; } catch { return { lan: 0, khoaDen: 0 }; }
}
const ghiSai = (kho: KhoDuLieu, t: TrangSai) => kho.luuCaiDat(KHOA_SAI, JSON.stringify(t));

export async function daDatPin(kho: KhoDuLieu): Promise<boolean> { return (await docBan(kho)) !== null; }

const docXinBo = async (kho: KhoDuLieu) => Number(await kho.docCaiDat(KHOA_BO)) || 0;
/** Xin bỏ PIN khi mất cả PIN lẫn mã khôi phục. Đã xin rồi thì giữ mốc cũ. Trả giờ bỏ được PIN. */
export async function xinBoPin(kho: KhoDuLieu, bayGio = Date.now()): Promise<number> {
  const cu = await docXinBo(kho), luc = cu && cu <= bayGio ? cu : bayGio;
  if (luc !== cu) await kho.luuCaiDat(KHOA_BO, String(luc));
  return luc + CHO_BO_PIN;
}
/** Giờ bỏ được PIN của yêu cầu đang chờ; null là không có yêu cầu */
export async function lucBoDuocPin(kho: KhoDuLieu): Promise<number | null> { const t = await docXinBo(kho); return t ? t + CHO_BO_PIN : null; }
/** Đủ giờ chờ thì bỏ PIN để đặt lại. Trả true nếu vừa bỏ. */
export async function boPinDenHan(kho: KhoDuLieu, bayGio = Date.now()): Promise<boolean> {
  const t = await docXinBo(kho);
  if (!t || bayGio < t + CHO_BO_PIN) return false;
  await xoaPin(kho);
  return true;
}

/** Đặt (hoặc đổi) PIN. Trả mã khôi phục mới (chỉ hiện một lần). Đã có PIN thì phải đưa đúng PIN cũ. */
export async function datPin(kho: KhoDuLieu, pin: string, pinCu?: string): Promise<{ ok: true; maKhoiPhuc: string } | { ok: false; loi: "khong-hop-le" | "sai-pin-cu" | "bi-khoa" }> {
  if (!laPinHopLe(pin)) return { ok: false, loi: "khong-hop-le" };
  if ((await docBan(kho)) !== null) {
    const r = await kiemTraPin(kho, pinCu ?? "");
    if (r.trangThai === "bi-khoa") return { ok: false, loi: "bi-khoa" };
    if (r.trangThai !== "dung") return { ok: false, loi: "sai-pin-cu" };
  }
  return { ok: true, maKhoiPhuc: await luuPinMoi(kho, pin) };
}
async function luuPinMoi(kho: KhoDuLieu, pin: string): Promise<string> {
  const ma = taoMaKhoiPhuc(), muoi = muoiMoi(), muoiMa = muoiMoi();
  const b: BanLuu = { muoi, bam: await bam(pin, muoi), muoiMa, bamMa: await bam(ma, muoiMa) };
  await kho.luuCaiDat(KHOA, JSON.stringify(b));
  await kho.luuCaiDat(KHOA_BO, "");
  await ghiSai(kho, { lan: 0, khoaDen: 0 });
  return ma;
}

export type KetQuaPin =
  | { trangThai: "dung"; daHuyXinBo?: boolean }
  | { trangThai: "sai"; conLai: number }
  | { trangThai: "bi-khoa"; giayCho: number }
  | { trangThai: "chua-dat" };

/** Kiểm tra PIN. Sai đủ SO_LAN_SAI_TOI_DA lần liền thì khoá THOI_GIAN_KHOA mili giây (bây giờ truyền vào để test). */
export async function kiemTraPin(kho: KhoDuLieu, pin: string, bayGio = Date.now()): Promise<KetQuaPin> {
  const b = await docBan(kho);
  if (!b) return { trangThai: "chua-dat" };
  const t = await docSai(kho);
  if (t.khoaDen > bayGio) return { trangThai: "bi-khoa", giayCho: Math.ceil((t.khoaDen - bayGio) / 1000) };
  if (laPinHopLe(pin) && soSanh(await bam(pin, b.muoi), b.bam)) {
    await ghiSai(kho, { lan: 0, khoaDen: 0 });
    if (!(await docXinBo(kho))) return { trangThai: "dung" };
    await kho.luuCaiDat(KHOA_BO, "");
    return { trangThai: "dung", daHuyXinBo: true };
  }
  const lan = t.lan + 1;
  if (lan >= SO_LAN_SAI_TOI_DA) { await ghiSai(kho, { lan: 0, khoaDen: bayGio + THOI_GIAN_KHOA }); return { trangThai: "bi-khoa", giayCho: THOI_GIAN_KHOA / 1000 }; }
  await ghiSai(kho, { lan, khoaDen: 0 });
  return { trangThai: "sai", conLai: SO_LAN_SAI_TOI_DA - lan };
}

/** Quên PIN: đưa mã khôi phục và PIN mới. Mã dùng một lần, đặt xong có mã mới. */
export async function datLaiPinBangMa(kho: KhoDuLieu, ma: string, pinMoi: string, bayGio = Date.now()): Promise<{ ok: true; maKhoiPhuc: string } | { ok: false; loi: "khong-hop-le" | "sai-ma" | "bi-khoa" | "chua-dat" }> {
  const b = await docBan(kho);
  if (!b) return { ok: false, loi: "chua-dat" };
  if (!laPinHopLe(pinMoi)) return { ok: false, loi: "khong-hop-le" };
  const t = await docSai(kho);
  if (t.khoaDen > bayGio) return { ok: false, loi: "bi-khoa" };
  if (!soSanh(await bam(chuanMa(ma), b.muoiMa), b.bamMa)) {
    const lan = t.lan + 1;
    await ghiSai(kho, lan >= SO_LAN_SAI_TOI_DA ? { lan: 0, khoaDen: bayGio + THOI_GIAN_KHOA } : { lan, khoaDen: 0 });
    return { ok: false, loi: "sai-ma" };
  }
  return { ok: true, maKhoiPhuc: await luuPinMoi(kho, pinMoi) };
}

/** Bỏ PIN. Xoá dữ liệu trên máy (`xoaTatCa`) cũng xoá luôn PIN vì PIN nằm trong cài đặt của kho. */
export async function xoaPin(kho: KhoDuLieu): Promise<void> {
  await kho.luuCaiDat(KHOA, "");
  await kho.luuCaiDat(KHOA_BO, "");
  await ghiSai(kho, { lan: 0, khoaDen: 0 });
}
