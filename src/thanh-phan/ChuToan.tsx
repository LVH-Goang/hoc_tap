import { Fragment } from "react";

/** Giữ số đi liền với chữ ngay sau ("12 cm", "5 quả") để không bị tách dòng xấu */
const TU_GHEP = /(chữ số|chu vi|diện tích|thể tích|xung quanh|toàn phần|bao nhiêu|chiều dài|chiều rộng|chiều cao|hình vuông|chữ nhật|hình tròn|hình thang|tam giác|phân số|thập phân|phần trăm|phần mười|phần nghìn|còn lại|tất cả|bán kính|đường kính|vận tốc|quãng đường|thời gian|trung bình|đơn vị|học sinh|lập phương|bình hành|nở hoa|cà rốt|quả bóng|thử thách|phạm vi)/giu;
const dinh = (s: string) => s.replace(TU_GHEP, (t) => t.replaceAll(" ", "\u00a0")).replace(/(\p{L}) (?=(mươi|trăm)(?!\p{L}))/gu, "$1\u00a0").replace(/(\d) (?=[\p{L}])/gu, "$1 ").replace(/ ([+−×:=<>?]) /g, " $1\u00a0");

const nghin = (s: string) => (s.length > 3 ? s.replace(/\B(?=(\d{3})+$)/g, "\u00a0") : s);
export function PhanSo({ t, m }: { t: string; m: string }) {
  return <span className="phan-so" role="img" aria-label={`${t} phần ${m}`}><span>{nghin(t)}</span><span>{nghin(m)}</span></span>;
}

/** Hiện chữ có phân số viết dạng {3/4} */
export function ChuToan({ children }: { children: string }) {
  return <>{children.split(/(\{[\d?]+\/[\d?]+\})/).map((p, i) => {
    const k = /^\{([\d?]+)\/([\d?]+)\}$/.exec(p);
    return <Fragment key={i}>{k ? <PhanSo t={k[1]} m={k[2]} /> : dinh(p)}</Fragment>;
  })}</>;
}

/** Đề bài Toán: dòng đầu là lời, dòng cuối (nếu có) là phép tính viết to. Đề chữ (Tiếng Việt): mọi dòng đều là lời. */
export function DeBai({ de, chu }: { de: string; chu?: boolean }) {
  if (chu) return <>{de.split("\n").map((d, i) => <span key={i} className="loi-de"><ChuToan>{d}</ChuToan></span>)}</>;
  const [loi, ...phep] = de.split("\n");
  return <>
    <span className="loi-de"><ChuToan>{loi}</ChuToan></span>
    {phep.map((p, i) => <span key={i} className={`phep-tinh${p.length > 22 ? " dai" : ""}`}><ChuToan>{p}</ChuToan></span>)}
  </>;
}
