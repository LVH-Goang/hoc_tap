import { useEffect, useState } from "react";

const DON_VI: [RegExp, string][] = [
  [/(\d)\s*cm²/g, "$1 xăng-ti-mét vuông"], [/(\d)\s*dm²/g, "$1 đề-xi-mét vuông"], [/(\d)\s*mm²/g, "$1 mi-li-mét vuông"], [/(\d)\s*km²/g, "$1 ki-lô-mét vuông"], [/(\d)\s*m²/g, "$1 mét vuông"],
  [/(\d)\s*cm³/g, "$1 xăng-ti-mét khối"], [/(\d)\s*dm³/g, "$1 đề-xi-mét khối"], [/(\d)\s*m³/g, "$1 mét khối"],
  [/km\/giờ/g, "ki-lô-mét trên giờ"], [/m\/giây/g, "mét trên giây"],
  [/(\d)\s*cm(?![\p{L}])/gu, "$1 xăng-ti-mét"], [/(\d)\s*dm(?![\p{L}])/gu, "$1 đề-xi-mét"], [/(\d)\s*mm(?![\p{L}])/gu, "$1 mi-li-mét"], [/(\d)\s*km(?![\p{L}])/gu, "$1 ki-lô-mét"],
  [/(\d)\s*kg(?![\p{L}])/gu, "$1 ki-lô-gam"], [/(\d)\s*ml(?![\p{L}])/gu, "$1 mi-li-lít"], [/(\d)\s*ha(?![\p{L}])/gu, "$1 héc-ta"], [/(\d)\s*m(?![\p{L}])/gu, "$1 mét"], [/(\d)\s*g(?![\p{L}])/gu, "$1 gam"],
];
/** Đổi kí hiệu toán thành lời để máy đọc đúng */
export function loiDoc(s: string): string {
  let k = s.replace(/(\d)\u00a0(?=\d{3})/g, "$1").replace(/(\d)\{(\d+)\/(\d+)\}/g, "$1 và $2 phần $3").replace(/\{(\d+)\/(\d+)\}/g, "$1 phần $2");
  for (const [a, b] of DON_VI) k = k.replace(a, b);
  return k.replace(/(\d),(\d)/g, "$1 phẩy $2").replace(/\s\+\s/g, " cộng ").replace(/\s−\s/g, " trừ ").replace(/\s×\s/g, " nhân ").replace(/\s:\s/g, " chia ")
    .replace(/\s=\s\?/g, " bằng mấy?").replace(/\s=\s/g, " bằng ").replace(/\s>\s/g, " lớn hơn ").replace(/\s<\s/g, " bé hơn ").replace(/\s→\s/g, " nối với ").replace(/°C/g, " độ xê").replace(/\n/g, ". ");
}

// Chỉ lấy giọng nằm trên máy: giọng trực tuyến gửi chữ cho máy chủ của hãng khác
const giongViet = () => (typeof speechSynthesis === "undefined" ? undefined : speechSynthesis.getVoices().find((v) => v.localService && /^vi([-_]|$)/i.test(v.lang)));

/** Trả hàm đọc, hoặc null khi máy không có giọng Việt (khi đó không hiện nút, không đọc bằng giọng khác) */
export function useDocTo(): ((s: string) => void) | null {
  const [giong, datGiong] = useState(giongViet);
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") return;
    const cap = () => datGiong(giongViet());
    cap();
    speechSynthesis.addEventListener?.("voiceschanged", cap);
    return () => { speechSynthesis.removeEventListener?.("voiceschanged", cap); speechSynthesis.cancel(); };
  }, []);
  if (!giong) return null;
  return (s) => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(loiDoc(s));
    u.voice = giong; u.lang = "vi-VN"; u.rate = 0.9;
    speechSynthesis.speak(u);
  };
}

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
