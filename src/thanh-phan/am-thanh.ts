import { useEffect, useState } from "react";

const DON_VI: [RegExp, string][] = [
  [/(\d)\s*cm²/g, "$1 xăng-ti-mét vuông"], [/(\d)\s*dm²/g, "$1 đề-xi-mét vuông"], [/(\d)\s*mm²/g, "$1 mi-li-mét vuông"], [/(\d)\s*km²/g, "$1 ki-lô-mét vuông"], [/(\d)\s*m²/g, "$1 mét vuông"],
  [/(\d)\s*cm³/g, "$1 xăng-ti-mét khối"], [/(\d)\s*dm³/g, "$1 đề-xi-mét khối"], [/(\d)\s*m³/g, "$1 mét khối"],
  [/km\/giờ/g, "ki-lô-mét trên giờ"], [/m\/giây/g, "mét trên giây"],
  [/(\d)\s*cm(?![\p{L}])/gu, "$1 xăng-ti-mét"], [/(\d)\s*dm(?![\p{L}])/gu, "$1 đề-xi-mét"], [/(\d)\s*mm(?![\p{L}])/gu, "$1 mi-li-mét"], [/(\d)\s*km(?![\p{L}])/gu, "$1 ki-lô-mét"],
  [/(\d)\s*kg(?![\p{L}])/gu, "$1 ki-lô-gam"], [/(\d)\s*ml(?![\p{L}])/gu, "$1 mi-li-lít"], [/(\d)\s*ha(?![\p{L}])/gu, "$1 héc-ta"], [/(\d)\s*m(?![\p{L}])/gu, "$1 mét"], [/(\d)\s*g(?![\p{L}])/gu, "$1 gam"],
];
/** Đổi kí hiệu toán thành lời để máy đọc đúng. Tiếng Việt giữ nguyên dấu "+", "=" ("b + a" không phải phép cộng). */
export function loiDoc(s: string, toan = true): string {
  s = s.replace(/_{2,}/g, " chỗ trống ");
  if (!toan) return s.replace(/\n/g, ". ");
  let k = s.replace(/(\d)\u00a0(?=\d{3})/g, "$1").replace(/(\d)\{(\d+)\/(\d+)\}/g, "$1 và $2 phần $3").replace(/\{(\d+)\/(\d+)\}/g, "$1 phần $2");
  for (const [a, b] of DON_VI) k = k.replace(a, b);
  return k.replace(/(\d),(\d)/g, "$1 phẩy $2").replace(/\s\+\s/g, " cộng ").replace(/\s−\s/g, " trừ ").replace(/\s×\s/g, " nhân ").replace(/\s:\s/g, " chia ")
    .replace(/\s=\s\?/g, " bằng mấy?").replace(/\s=\s/g, " bằng ").replace(/\s>\s/g, " lớn hơn ").replace(/\s<\s/g, " bé hơn ").replace(/\s→\s/g, " nối với ").replace(/°C/g, " độ xê").replace(/\n/g, ". ");
}

// Chỉ lấy giọng nằm trên máy: giọng trực tuyến gửi chữ cho máy chủ của hãng khác
const giongViet = () => (typeof speechSynthesis === "undefined" ? undefined : speechSynthesis.getVoices().find((v) => v.localService && /^vi([-_]|$)/i.test(v.lang)));

/**
 * Bài dạy âm, vần (C8): máy không được đọc. Chỗ để sẵn cho file thu giọng người (chưa có file nào):
 * khi có thì đặt ở public/am-thanh/<mã bài>/ và phát ở đây.
 */
const CAN_GIONG_NGUOI = ["V1-01", "V1-02", "V1-07", "V1-08"];

/**
 * Trả hàm đọc, hoặc null khi không được đọc: máy không có giọng Việt, hay bài cần giọng người
 * (khi đó không hiện nút, không đọc bằng giọng khác). maBai quyết định cả cách đọc kí hiệu.
 */
export function useDocTo(maBai = ""): ((s: string) => void) | null {
  const [giong, datGiong] = useState(giongViet);
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") return;
    const cap = () => datGiong(giongViet());
    cap();
    speechSynthesis.addEventListener?.("voiceschanged", cap);
    return () => { speechSynthesis.removeEventListener?.("voiceschanged", cap); speechSynthesis.cancel(); };
  }, []);
  // Tiếng Anh (C9c): không đọc bằng giọng Việt
  if (!giong || CAN_GIONG_NGUOI.includes(maBai) || maBai.startsWith("A")) return null;
  return (s) => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(loiDoc(s, maBai.startsWith("T")));
    u.voice = giong; u.lang = "vi-VN"; u.rate = 0.9;
    speechSynthesis.speak(u);
  };
}

/** "cho": danh sách giọng của trình duyệt chưa về; "khong": máy không có giọng Tiếng Anh nằm trên máy */
export type TrangThaiGiong = "cho" | "co" | "khong";
export type NgonNgu = "vi-VN" | "en-US" | "en-GB";
/** Đợi giọng nạp muộn tối đa từng này, quá thì coi như máy không có giọng */
const CHO_GIONG_MS = 2500;
let daChoXong = false;

function giongCua(ngonNgu: NgonNgu): SpeechSynthesisVoice | undefined {
  if (typeof speechSynthesis === "undefined") return;
  if (ngonNgu === "vi-VN") return giongViet();
  // Chỉ giọng Tiếng Anh nằm trên máy. Ưu tiên đúng giọng Anh hoặc Mỹ được yêu cầu.
  const ds = speechSynthesis.getVoices().filter((v) => v.localService && /^en([-_]|$)/i.test(v.lang));
  return ds.find((v) => v.lang.replace("_", "-").toLowerCase() === ngonNgu.toLowerCase()) ?? ds[0];
}
function trangThaiGiong(ngonNgu: NgonNgu): TrangThaiGiong {
  if (typeof speechSynthesis === "undefined") return "khong";
  if (giongCua(ngonNgu)) return "co";
  return speechSynthesis.getVoices().length || daChoXong ? "khong" : "cho";
}

/** Đọc lời của câu nghe và từ mới (C9c). Không bao giờ dùng giọng Việt đọc tiếng Anh. */
export function useGiong(ngonNgu: NgonNgu = "en-GB") {
  const [trangThai, dat] = useState(() => trangThaiGiong(ngonNgu));
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") return;
    const cap = () => dat(trangThaiGiong(ngonNgu));
    cap();
    speechSynthesis.addEventListener?.("voiceschanged", cap);
    const hen = setTimeout(() => { daChoXong = true; cap(); }, CHO_GIONG_MS);
    return () => { clearTimeout(hen); speechSynthesis.removeEventListener?.("voiceschanged", cap); speechSynthesis.cancel(); };
  }, [ngonNgu]);
  const noi = (s: string, cham = false) => {
    const giong = giongCua(ngonNgu);
    if (!giong) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(s);
    u.voice = giong; u.lang = giong.lang; u.rate = cham ? 0.55 : 0.9;
    speechSynthesis.speak(u);
  };
  return { trangThai, noi };
}

/**
 * Chữ tiếng Việt không dấu dùng trong đề bài Tiếng Anh. Chữ lạ (không có ở đây, không dấu) coi là tiếng Anh:
 * thà không đọc còn hơn để giọng Việt đọc tiếng Anh. Không thêm chữ trùng với từ tiếng Anh (to, ten, hat, an, in, on...).
 */
const KHONG_DAU = new Set("ai anh bao bin chia chim cho chung con em hai hoa kia khi lan mai mang mi mua na nam nghe nhanh nhau quanh ra sai sang sao sau su tay theo thanh trai tranh trong vui xanh xem".split(" "));
/** Cả câu chỉ có tiếng Việt thì giọng Việt mới được đọc */
export const chiTiengViet = (s: string) => (s.match(/\p{L}+(?:['’]\p{L}+)*/gu) ?? []).every((w) => /đ/i.test(w) || w.normalize("NFD") !== w || KHONG_DAU.has(w.toLowerCase()));

let bo: AudioContext | undefined;
/** Hai nốt ngắn khi trả lời đúng. Không có tiếng khi sai. */
export function tiengDung() {
  try {
    bo ??= new AudioContext();
    const t = bo.currentTime;
    [523, 784].forEach((f, i) => {
      const o = bo!.createOscillator(), g = bo!.createGain();
      o.type = "triangle"; o.frequency.value = f;
      g.gain.setValueAtTime(0.12, t + i * 0.12); g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.12 + 0.2);
      o.connect(g).connect(bo!.destination); o.start(t + i * 0.12); o.stop(t + i * 0.12 + 0.22);
    });
  } catch { /* máy không phát được thì thôi */ }
}
