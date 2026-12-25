import type { ReactNode, Ref } from "react";
import type { Mon } from "../noi-dung";
import { MAU } from "./Ve";

const net = { stroke: MAU.muc, strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const GIAY = MAU.nen, DO = "#F97B4F", VANG = "#FBDF93", LA = "#2E8B69", XANH = "#5AA9DD", TIM = "#A893E0";

/** Hình của từng môn cho dải tiêu đề, khung 240×170, chân hình chạm mép dưới */
const HINH: Record<Mon, ReactNode> = {
  toan: <>
    <path d="M22 168l72-104 72 104z" fill={VANG} /><path d="M62 168l32-46 32 46z" fill="#A8D8FA" /><path d="M36 148l9 6M50 128l9 6M64 108l9 6" fill="none" />
    <circle cx="176" cy="60" r="40" fill={GIAY} /><path d="M176 20a40 40 0 0140 40h-40z" fill={DO} /><path d="M176 60v40" fill="none" />
    <rect x="160" y="122" width="62" height="46" rx="6" fill={LA} /><path d="M178 145h26M191 132v26" stroke={GIAY} strokeWidth="5" />
    <path d="M38 34h26M51 21v26" strokeWidth="5" />
  </>,
  "tieng-viet": <>
    <path d="M120 150c-26-18-60-20-98-12V46c38-8 72-6 98 12 26-18 60-20 98-12v92c-38-8-72-6-98 12z" fill={GIAY} /><path d="M120 58v92M42 70c20-3 40-2 58 6M42 92c20-3 40-2 58 6M42 114c14-2 28-1 40 2M140 76c18-8 38-9 58-6M140 98c18-8 38-9 58-6" fill="none" />
    <path d="M22 138v24c38-8 72-6 98 6 26-12 60-14 98-6v-24" fill={DO} />
    <path d="M150 122l44-88 16 8-44 88-18 12z" fill={VANG} /><path d="M194 34l5-10c2-4 14 2 12 6l-1 12M150 122l16 8" fill={LA} />
  </>,
  "tieng-anh": <>
    <path d="M24 24h120a14 14 0 0114 14v58a14 14 0 01-14 14H76l-26 24v-24H24a14 14 0 01-14-14V38a14 14 0 0114-14z" fill={GIAY} />
    <path d="M36 90l17-44 17 44M42 76h22M86 46v44M86 46h14c14 0 14 21 0 21H86M100 67c17 0 17 23 0 23H86" fill="none" strokeWidth="5" />
    <path d="M118 168v-34a14 14 0 0114-14h84a14 14 0 0114 14v34" fill={VANG} /><path d="M146 146h.1M174 146h.1M202 146h.1" strokeWidth="9" /><circle cx="196" cy="70" r="26" fill={TIM} /><path d="M170 70h52M196 44c-14 16-14 36 0 52 14-16 14-36 0-52z" fill="none" />
  </>,
  "tu-nhien-xa-hoi": <>
    <circle cx="198" cy="42" r="22" fill={VANG} /><path d="M6 168c30-46 84-52 118-20 24-30 76-34 110 20z" fill={LA} />
    <path d="M58 118V74l38-32 38 32v72" fill={GIAY} /><path d="M46 84l50-42 50 42" fill="none" strokeWidth="5" stroke={DO} /><path d="M84 142v-32h24v36" fill={DO} />
    <path d="M182 150V96" strokeWidth="6" /><circle cx="182" cy="84" r="24" fill="#8CCB84" />
  </>,
  "khoa-hoc": <>
    <path d="M96 20h48M106 20v48L58 146c-6 11 0 22 13 22h98c13 0 19-11 13-22l-48-78V20" fill={GIAY} /><path d="M80 112h80l22 36c5 10 0 20-13 20H71c-13 0-18-10-13-20z" fill={XANH} />
    <circle cx="104" cy="138" r="7" fill={GIAY} /><circle cx="136" cy="126" r="5" fill={GIAY} /><circle cx="140" cy="150" r="8" fill={GIAY} />
    <path d="M204 168V90M204 124c-2-20 10-28 26-28 0 18-10 28-26 28zM204 104c-16 0-24-8-24-24 16 0 24 8 24 24z" fill={LA} />
  </>,
  "tin-hoc": <>
    <rect x="34" y="28" width="150" height="104" rx="12" fill={GIAY} /><path d="M34 108h150v12a12 12 0 01-12 12H46a12 12 0 01-12-12z" fill={XANH} /><path d="M92 132l-6 36M126 132l6 36M68 168h82" fill="none" />
    <path d="M78 52L60 68l18 16M140 52l18 16-18 16M118 46l-18 44" fill="none" strokeWidth="5" /><rect x="198" y="106" width="32" height="50" rx="16" fill={DO} /><path d="M214 118v10" />
  </>,
};
export const HinhMon = ({ mon }: { mon: Mon }) => <svg viewBox="0 0 240 170" {...net} aria-hidden="true">{HINH[mon]}</svg>;

/**
 * Dải tiêu đề của mỗi màn chính: màu phẳng theo môn, chữ nhỏ ở trên, tên màn rất to, dòng phụ, hình bên phải.
 * `mon` đặt màu và hình; màn không thuộc môn nào thì bỏ `mon` và truyền `hinh` riêng (màu lấy từ biến --mon đang có).
 */
export function DaiTieuDe({ mon, nhan, tieuDe, moTa, hinh, lop = "", refTieuDe, children }: {
  mon?: Mon; nhan?: ReactNode; tieuDe: ReactNode; moTa?: ReactNode; hinh?: ReactNode; lop?: string; refTieuDe?: Ref<HTMLHeadingElement>; children?: ReactNode;
}) {
  const ve = hinh ?? (mon ? <HinhMon mon={mon} /> : null);
  return <header className={`dai-td ${lop}`} data-mon={mon}>
    <div>
      {nhan && <p className="nhan-hoa">{nhan}</p>}
      <h1 ref={refTieuDe} tabIndex={refTieuDe ? -1 : undefined}>{tieuDe}</h1>
      {moTa && <p className="dai-mo-ta">{moTa}</p>}
      {children}
    </div>
    {ve && <div className="dai-hinh" aria-hidden="true">{ve}</div>}
  </header>;
}
