/** Phần dùng chung của các công cụ: kiểu nét SVG, dòng phản hồi, hình đại diện từng công cụ. */
import { useEffect, useRef, type ReactNode } from "react";
import type { Lop } from "../kieu";
import type { Mon } from "../noi-dung";
import { BieuTuong, DenGoiY, MAU, VatG } from "../thanh-phan/Ve";
import type { MaCongCu } from "./tinh";

export interface ThuocTinhCongCu { lop: Lop; conVat: string; doc: ((s: string) => void) | null }

export const net = { stroke: MAU.muc, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/**
 * Cho hình kéo được mà trang vẫn cuộn được: CSS để `pan-y`, chỉ khi ngón tay đặt đúng chỗ cầm
 * (`data-cam`) mới chặn cuộn. React không cho chặn `touchstart` nên phải gắn tay.
 */
export function useGiuTay() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    const el = ref.current;
    const chan = (e: TouchEvent) => { if ((e.target as Element).hasAttribute("data-cam")) e.preventDefault(); };
    el?.addEventListener("touchstart", chan, { passive: false });
    return () => el?.removeEventListener("touchstart", chan);
  }, []);
  return ref;
}

/** Đúng, sai bằng cả chữ, hình và màu; chưa đúng thì gợi ý, không chê */
export function PhanHoi({ dung, children }: { dung: boolean; children: ReactNode }) {
  return <p className="cc-phan-hoi" data-dung={dung} role="status">
    {dung ? <span className="cc-dau"><BieuTuong ten="dung" co={28} /></span> : <DenGoiY co={44} />}
    <span>{children}</span>
  </p>;
}

/** Mặt đồng hồ hình hoa hướng dương, dùng cho cả công cụ lẫn thẻ ở Góc học */
export const CanhHoa = ({ cx, cy, r, so = 16 }: { cx: number; cy: number; r: number; so?: number }) => <>
  {Array.from({ length: so }, (_, i) => <ellipse key={i} cx={cx} cy={cy - r} rx={r * 0.17} ry={r * 0.24} fill={MAU.sao} transform={`rotate(${(360 * i) / so} ${cx} ${cy})`} />)}
</>;

const HINH: Record<MaCongCu, ReactNode> = {
  "dong-ho": <><CanhHoa cx={48} cy={40} r={29} so={12} /><circle cx="48" cy="40" r="28" fill={MAU.nen} /><path d="M48 40V21" stroke={MAU.la} strokeWidth="4" /><path d="M48 40h13" stroke={MAU.qua} strokeWidth="5" /><circle cx="48" cy="40" r="3.500" fill={MAU.muc} /></>,
  "tia-so": <><path d="M8 62h80M80 55l9 7-9 7" fill="none" />{[16, 32, 48, 64].map((x) => <path key={x} d={`M${x} 56v12`} />)}<path d="M16 50C18 30 30 30 32 50M32 50c2-20 14-20 16 0" fill="none" stroke={MAU.qua} strokeDasharray="4 6" /><VatG ma="ca-rot" x={48} y={16} co={36} /></>,
  "bang-nhan": <>{[0, 1].map((h) => [0, 1, 2].map((c) => <VatG key={`${h}${c}`} ma="hoa" x={9 + c * 26} y={14 + h * 27} co={26} />))}</>,
  "hinh-hoc": <><path d="M8 68l22-42 22 42z" fill={MAU.la} /><circle cx="66" cy="28" r="17" fill={MAU.sao} /><path d="M54 48h32v24H54z" fill={MAU.qua} /></>,
  "so-tay": <><path d="M48 24c-9-8-22-9-36-6v46c14-3 27-2 36 6 9-8 22-9 36-6V18c-14-3-27-2-36 6z" fill={MAU.nen} /><path d="M48 24v46" fill="none" /><path d="M21 31l18 2M21 42l18 2M21 53l12 1" fill="none" stroke={MAU.la} /><path d="M62 16h12v28l-6-6-6 6z" fill={MAU.qua} /></>,
  "tap-viet": <><rect x="8" y="10" width="62" height="60" rx="8" fill={MAU.nen} /><path d="M14 30h50M14 54h50" fill="none" stroke={MAU.la} strokeDasharray="3 5" /><path d="M40 34c-18-8-24 20-8 20 6 0 10-6 10-20v14c0 8 8 8 12 0" fill="none" strokeWidth="4" /><path d="M60 52l20-40 10 5-20 40-11 8z" fill={MAU.sao} /><path d="M60 52l10 5" /></>,
};
export const HinhCongCu = ({ ma, co = 96 }: { ma: MaCongCu; co?: number }) =>
  <svg width={co} height={(co * 5) / 6} viewBox="0 0 96 80" {...net} strokeWidth="2" aria-hidden="true">{HINH[ma]}</svg>;

/** `mau`: mượn bảng màu môn (data-mon) để tô thẻ và dải tiêu đề của công cụ */
export const TEN_CONG_CU: Record<MaCongCu, { ten: string; moTa: string; mau: Mon }> = {
  "dong-ho": { ten: "Đồng hồ", moTa: "Xoay kim, xem giờ", mau: "toan" },
  "tia-so": { ten: "Tia số", moTa: "Nhảy trên các số", mau: "tu-nhien-xa-hoi" },
  "bang-nhan": { ten: "Bảng nhân", moTa: "Đếm từng hàng hoa", mau: "tieng-viet" },
  "hinh-hoc": { ten: "Bảng hình", moTa: "Hình, góc, diện tích", mau: "tieng-anh" },
  "so-tay": { ten: "Sổ tay", moTa: "Từ và công thức", mau: "khoa-hoc" },
  "tap-viet": { ten: "Tập viết", moTa: "Tô chữ và số", mau: "tieng-viet" },
};
