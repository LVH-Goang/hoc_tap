import type { CauHoi, TraLoi } from "../kieu";
import { chamGiaiToan, chamVietCau } from "./cham-tu-luan";

type PhanSo = { t: bigint; m: bigint; toiGian: boolean };
const ucln = (a: bigint, b: bigint): bigint => (b ? ucln(b, a % b) : a);

/** Đọc số bé gõ: "3,5", "3.5", " 12 345 ", "3/4", "{3/4}", "1{1/2}". Không dùng số thực. */
export function docSo(s: string): PhanSo | null {
  const k = s.replace(/[\s ]/g, "");
  const p = /^(\d*)\{(\d+)\/(\d+)\}$/.exec(k) ?? /^()(\d+)\/(\d+)$/.exec(k);
  if (p) {
    const m = BigInt(p[3]);
    if (m === 0n) return null;
    const le = BigInt(p[2]);
    return { t: BigInt(p[1] || 0) * m + le, m, toiGian: ucln(le, m) === 1n };
  }
  const d = /^(\d+)(?:[.,](\d+))?$/.exec(k);
  if (!d) return null;
  return { t: BigInt(d[1] + (d[2] ?? "")), m: 10n ** BigInt(d[2]?.length ?? 0), toiGian: true };
}

export function bangNhau(a: string, b: string): boolean {
  const x = docSo(a), y = docSo(b);
  return !!x && !!y && x.t * y.m === y.t * x.m;
}

const RUT_GON: [RegExp, string][] = [
  [/\bcan't\b/g, "cannot"], [/\bcan not\b/g, "cannot"], [/\bwon't\b/g, "will not"], [/n't\b/g, " not"], [/\bi'm\b/g, "i am"],
  [/\b(you|we|they)'re\b/g, "$1 are"], [/\b(he|she|it|that|what|where|who|how|there|name|weather)'s\b/g, "$1 is"], [/\b(\w+)'ll\b/g, "$1 will"],
  [/\b(\w+)'d like\b/g, "$1 would like"], [/\b(i|you|we|they)'ve\b/g, "$1 have"], [/\blet's\b/g, "let us"],
];
const ANH_MY: [RegExp, string][] = [[/\bcolour/g, "color"], [/\bfavourite/g, "favorite"], [/\bneighbour/g, "neighbor"], [/\bmum\b/g, "mom"], [/\bgrey\b/g, "gray"]];
/** Chuẩn hoá câu trả lời Tiếng Anh: bỏ hoa thường, dấu cuối câu, khoảng trắng thừa; dạng rút gọn và Anh/Mỹ như nhau (C9c) */
export function chuanAnh(s: string): string {
  let k = s.normalize("NFC").replace(/[\u2018\u2019\u02BC\u00B4`]/g, "'").toLowerCase().replace(/[.,!?]+/g, " ").replace(/\s+/g, " ").trim();
  for (const [a, b] of [...RUT_GON, ...ANH_MY]) k = k.replace(a, b);
  return k;
}
/** "hoà" và "hòa" là một: dồn dấu thanh về cuối tiếng trước khi so */
const chuanDau = (s: string) => s.normalize("NFD").split(" ").map((t) => t.replace(/[\u0300\u0301\u0303\u0309\u0323]/g, "") + (t.match(/[\u0300\u0301\u0303\u0309\u0323]/g) ?? []).join("")).join(" ");
/** Đúng rồi nhưng viết hoa khác đáp án thì nhắc nhẹ, không trừ (C9c) */
export function nhacVietHoa(cau: CauHoi, traLoi: TraLoi): string | null {
  if (cau.dang !== "dien-tu" || typeof traLoi !== "string" || !cham(cau, traLoi)) return null;
  const go = traLoi.trim().replace(/[.!?]+$/, "");
  const mau = [cau.dapAn, ...(cau.chapNhan ?? [])].map((x) => x.replace(/[.!?]+$/, ""));
  const lech = mau.find((x) => x.toLowerCase() === go.toLowerCase() && x !== go);
  return lech && !mau.includes(go) ? `Nhớ viết hoa đúng chỗ nhé: ${lech}` : null;
}

/** "12.000" là mười hai nghìn khi đáp án là số tự nhiên: nhiều người ngăn hàng nghìn bằng dấu chấm */
const boNganNghin = (cau: CauHoi, s: string) => (cau.dang === "dien-so" && cau.kieuSo === "nguyen" && /^\s*\d{1,3}(\.\d{3})+\s*$/.test(s) ? s.replace(/\./g, "") : s);

export function cham(cau: CauHoi, traLoi: TraLoi): boolean {
  switch (cau.dang) {
    case "chon":
    case "dung-sai":
      return traLoi === cau.dapAn;
    case "dien-tu":
      // Đáp án chỉ là dấu câu thì chuẩn hoá ra rỗng, mọi dấu sẽ giống nhau: so nguyên chữ
      return typeof traLoi === "string" && [cau.dapAn, ...(cau.chapNhan ?? [])].some((x) => (chuanAnh(x) ? chuanDau(chuanAnh(x)) === chuanDau(chuanAnh(traLoi)) : x.trim() === traLoi.trim()));
    case "dien-so":
      return typeof traLoi === "string" && bangNhau(boNganNghin(cau, traLoi), cau.dapAn) && (!cau.toiGian || docSo(traLoi)!.toiGian);
    case "noi":
    case "sap-xep":
      return Array.isArray(traLoi) && traLoi.length === cau.dapAn.length && traLoi.every((x, i) => x === cau.dapAn[i]);
    case "dong-ho":
      return typeof traLoi === "object" && !Array.isArray(traLoi) && traLoi.gio % 12 === cau.dapAn.gio % 12 && traLoi.phut === cau.dapAn.phut;
    case "giai-toan":
      return Array.isArray(traLoi) && chamGiaiToan(cau, traLoi).dung;
    case "viet-cau":
      return typeof traLoi === "string" && chamVietCau(cau, traLoi).dung;
  }
}

/** Gợi ý sau lần sai đầu: nói đúng lỗi bé vừa mắc nếu nhận ra, không thì bước nghĩ đầu tiên. */
export function goiY(cau: CauHoi, traLoi: TraLoi): string {
  if (typeof traLoi === "string") {
    const go = boNganNghin(cau, traLoi);
    if (cau.dang === "dien-so" && cau.toiGian && bangNhau(traLoi, cau.dapAn)) return "Gần đúng rồi. Phân số này còn rút gọn được nữa.";
    for (const [sai, lyDo] of Object.entries(cau.loiHayGap ?? {})) if (sai === go || bangNhau(sai, go)) return lyDo;
  }
  // Tự luận: nói đúng chỗ chưa được đầu tiên
  if (cau.dang === "giai-toan" && Array.isArray(traLoi)) { const sai = chamGiaiToan(cau, traLoi).nhanXet.find((x) => !x.ok);
    // Tính đúng mà đáp số sai là chọn sai phép tính hoặc còn thiếu bước: nhắc lại cách nghĩ
    if (sai) return sai.chu.startsWith("Đáp số chưa đúng") ? `${sai.chu} ${cau.giaiThich[0]}` : sai.chu; }
  if (cau.dang === "viet-cau" && typeof traLoi === "string") { const sai = chamVietCau(cau, traLoi).nhanXet.find((x) => !x.ok); if (sai) return sai.chu; }
  return cau.giaiThich[0];
}

/** Câu trả lời để lưu lâu dài và đồng bộ. Bài viết là chữ tự do của trẻ, có thể có tên hay chuyện riêng, nên chỉ lưu số từ. */
export function traLoiDeLuu(cau: CauHoi, traLoi: TraLoi): string {
  if (cau.dang === "viet-cau") return `(bài viết ${String(traLoi).trim().split(/\s+/).filter(Boolean).length} từ)`;
  return typeof traLoi === "string" ? traLoi : JSON.stringify(traLoi);
}

export function vietDapAn(cau: CauHoi): string {
  switch (cau.dang) {
    case "chon":
    case "dien-tu": return cau.dapAn;
    case "dien-so": return cau.donVi ? `${cau.dapAn}${cau.donVi === "%" ? "" : " "}${cau.donVi}` : cau.dapAn;
    case "dung-sai": return cau.dapAn ? "Đúng" : "Sai";
    case "noi": return cau.veTrai.map((x, i) => `${x} → ${cau.dapAn[i]}`).join("\n");
    // Tiếng Việt xếp tiếng thành câu (mảnh cuối có dấu kết câu) thì viết liền như câu văn, không chen dấu chấm phẩy
    case "sap-xep": return cau.dapAn.join(/^[VA]/.test(cau.maBai) && /[.?!…]["”]?$/.test(cau.dapAn[cau.dapAn.length - 1]) ? " " : "; ");
    case "giai-toan": return cau.donVi ? `${cau.dapAn}${cau.donVi === "%" ? "" : " "}${cau.donVi}` : cau.dapAn;
    case "viet-cau": return `Ví dụ: ${cau.dapAn}`;
    case "dong-ho": return cau.dapAn.phut ? `${cau.dapAn.gio} giờ ${cau.dapAn.phut} phút` : `${cau.dapAn.gio} giờ`;
  }
}
