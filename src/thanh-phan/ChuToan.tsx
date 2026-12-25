import { Fragment } from "react";

/** Giữ số đi liền với chữ ngay sau ("12 cm", "5 quả") để không bị tách dòng xấu */
const TU_GHEP = /(chữ số|chu vi|diện tích|thể tích|xung quanh|toàn phần|bao nhiêu|chiều dài|chiều rộng|chiều cao|hình vuông|chữ nhật|hình tròn|hình thang|tam giác|phân số|thập phân|phần trăm|phần mười|phần nghìn|còn lại|tất cả|bán kính|đường kính|vận tốc|quãng đường|thời gian|trung bình|đơn vị|học sinh|lập phương|bình hành|nở hoa|cà rốt|quả bóng|thử thách|phạm vi)/giu;
/** Phép tính ngắn trong câu văn ("8 × 3 = 24") nằm trọn một dòng; dài hơn thì được xuống dòng trước dấu */
const PHEP_NGAN = /\d[\d,.\u00a0]*(?: [+−×:=] \d[\d,.\u00a0]*)+/g;
const lienPhep = (s: string) => s.replace(PHEP_NGAN, (t) => (t.length <= 16 ? t.replaceAll(" ", "\u00a0") : t));
const dinh = (s: string) => lienPhep(s).replace(TU_GHEP, (t) => t.replaceAll(" ", "\u00a0")).replace(/(\p{L}) (?=(mươi|trăm)(?!\p{L}))/gu, "$1\u00a0").replace(/(\d) (?=[\p{L}])/gu, "$1 ").replace(/ ([+−×:=<>?]) /g, " $1\u00a0");

const nghin = (s: string) => (s.length > 3 ? s.replace(/\B(?=(\d{3})+$)/g, "\u00a0") : s);
export function PhanSo({ t, m }: { t: string; m: string }) {
  return <span className="phan-so" role="img" aria-label={`${t} phần ${m}`}><span>{nghin(t)}</span><span>{nghin(m)}</span></span>;
}

/** Từ có dấu nối ("ki-lô-gam", "xăng-ti-mét") không gãy ở dấu nối. Chữ giữ nguyên, chỉ bọc lại. */
const giuNoi = (s: string) => s.split(/((?:\p{L}+-)+\p{L}+)/u).map((x, i) => (i % 2 ? <span key={i} className="tu-noi">{x}</span> : x));

/** Hiện chữ có phân số viết dạng {3/4} */
export function ChuToan({ children }: { children: string }) {
  return <>{children.split(/(\{[\d?]+\/[\d?]+\})/).map((p, i) => {
    const k = /^\{([\d?]+)\/([\d?]+)\}$/.exec(p);
    return <Fragment key={i}>{k ? <PhanSo t={k[1]} m={k[2]} /> : giuNoi(dinh(p))}</Fragment>;
  })}</>;
}

/** Đề bài Toán: dòng đầu là lời, dòng cuối (nếu có) là phép tính viết to. Đề chữ (Tiếng Việt): mọi dòng đều là lời. */
export function DeBai({ de, chu }: { de: string; chu?: boolean }) {
  if (chu) return <>{de.split("\n").map((d, i) => <span key={i} className="loi-de"><ChuToan>{d}</ChuToan></span>)}</>;
  const [loi, ...phep] = de.split("\n");
  return <>
    <span className="loi-de"><ChuToan>{loi}</ChuToan></span>
    {/* Dòng dặn việc của câu tự luận là lời, không phải phép tính: để nhỏ hơn đề */}
    {phep.map((p, i) => /^Con [^\d?]+\.$/.test(p) ? <span key={i} className="dan-viec"><ChuToan>{p}</ChuToan></span> : <span key={i} className={`phep-tinh${p.length > 22 ? " dai" : ""}`}><ChuToan>{p}</ChuToan></span>)}
  </>;
}
