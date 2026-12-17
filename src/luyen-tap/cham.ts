import type { CauHoi, TraLoi } from "../kieu";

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

/** "12.000" là mười hai nghìn khi đáp án là số tự nhiên: nhiều người ngăn hàng nghìn bằng dấu chấm */
const boNganNghin = (cau: CauHoi, s: string) => (cau.dang === "dien-so" && cau.kieuSo === "nguyen" && /^\s*\d{1,3}(\.\d{3})+\s*$/.test(s) ? s.replace(/\./g, "") : s);

export function cham(cau: CauHoi, traLoi: TraLoi): boolean {
  switch (cau.dang) {
    case "chon":
    case "dung-sai":
      return traLoi === cau.dapAn;
    case "dien-so":
      return typeof traLoi === "string" && bangNhau(boNganNghin(cau, traLoi), cau.dapAn) && (!cau.toiGian || docSo(traLoi)!.toiGian);
    case "noi":
    case "sap-xep":
      return Array.isArray(traLoi) && traLoi.length === cau.dapAn.length && traLoi.every((x, i) => x === cau.dapAn[i]);
    case "dong-ho":
      return typeof traLoi === "object" && !Array.isArray(traLoi) && traLoi.gio % 12 === cau.dapAn.gio % 12 && traLoi.phut === cau.dapAn.phut;
  }
}

/** Gợi ý sau lần sai đầu: nói đúng lỗi bé vừa mắc nếu nhận ra, không thì bước nghĩ đầu tiên. */
export function goiY(cau: CauHoi, traLoi: TraLoi): string {
  if (typeof traLoi === "string") {
    const go = boNganNghin(cau, traLoi);
    if (cau.dang === "dien-so" && cau.toiGian && bangNhau(traLoi, cau.dapAn)) return "Gần đúng rồi. Phân số này còn rút gọn được nữa.";
    for (const [sai, lyDo] of Object.entries(cau.loiHayGap ?? {})) if (sai === go || bangNhau(sai, go)) return lyDo;
  }
  return cau.giaiThich[0];
}

export function vietDapAn(cau: CauHoi): string {
  switch (cau.dang) {
    case "chon": return cau.dapAn;
    case "dien-so": return cau.donVi ? `${cau.dapAn}${cau.donVi === "%" ? "" : " "}${cau.donVi}` : cau.dapAn;
    case "dung-sai": return cau.dapAn ? "Đúng" : "Sai";
    case "noi": return cau.veTrai.map((x, i) => `${x} → ${cau.dapAn[i]}`).join("\n");
    case "sap-xep": return cau.dapAn.join("; ");
    case "dong-ho": return cau.dapAn.phut ? `${cau.dapAn.gio} giờ ${cau.dapAn.phut} phút` : `${cau.dapAn.gio} giờ`;
  }
}
