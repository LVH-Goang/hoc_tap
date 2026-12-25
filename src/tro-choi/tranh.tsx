/** Tranh thẻ của bốn trò đầu, vẽ trong ô 240×130. Mặt đất kéo dài ra ngoài ô để khi phóng to không thấy mép. Trò khác tự giữ tranh trong file của mình. */
import type { ReactNode } from "react";
import { CON_VAT, VatG } from "../thanh-phan/Ve";
import { MAU } from "./mau";

const chu = { fontWeight: 800, textAnchor: "middle", fill: MAU.muc, stroke: "none" } as const;

export const TRANH: Record<string, ReactNode> = {
  "sieu-thi": <>
    <path d="M-400 116h1040v400H-400z" fill={MAU.sao} />
    <path d="M38 40h164v78H38z" fill={MAU.nen} />
    <path d="M32 18h176l8 26H24z" fill={MAU.nen} />
    {[0, 1, 2, 3].map((i) => <path key={i} d={`M${30 + i * 48} 18h22l0 26h-26z`} fill={MAU.qua} />)}
    {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <path key={i} d={`M${24 + i * 24} 44a12 11 0 0024 0z`} fill={i % 2 ? MAU.nen : MAU.qua} />)}
    <path d="M30 96h180v22H30z" fill={MAU.la} />
    <VatG ma="tao" x={52} y={60} co={36} /><VatG ma="ca-rot" x={102} y={58} co={38} /><VatG ma="bong" x={154} y={60} co={36} />
  </>,
  // Thỏ chạy trước, bóng mờ của lần trước đuổi theo
  "dua-bang-nhan": <>
    <path d="M-400 78h400q60-34 130-8t110-10h400v500H-400z" fill={MAU["la-non"]} />
    <path d="M-400 96h1040v400H-400z" fill="#F3D9B5" /><path d="M-394 113h1030" stroke={MAU.nen} strokeWidth="4" strokeDasharray="14 12" fill="none" />
    <path d="M204 100V22" fill="none" strokeWidth="5" /><path d="M204 24h34v24h-34z" fill={MAU.nen} /><path d="M204 24h8.5v8h-8.5zM221 24h8.500v8h-8.500zM212.500 32h8.500v8h-8.500zM229.500 32h8.500v8h-8.500zM204 40h8.500v8h-8.500zM221 40h8.500v8h-8.500z" fill={MAU.muc} stroke="none" />
    <g transform="translate(24 52) scale(.8)" opacity=".4">{CON_VAT.find((c) => c.ma === "tho")!.ve}</g>
    <g transform="translate(112 32) scale(1.12)">{CON_VAT.find((c) => c.ma === "tho")!.ve}</g>
    <path d="M84 62h24M78 78h28M88 92h18" fill="none" />
    <path d="M18 10h66a10 10 0 0110 10v14a10 10 0 01-10 10H18A10 10 0 018 34V20a10 10 0 0110-10z" fill={MAU.nen} /><text x="51" y="35" fontSize="23" {...chu}>3 × 4</text>
  </>,
  "ghep-phan-so": <>
    <circle cx="80" cy="66" r="48" fill={MAU.nen} />
    <path d="M80 66h48a48 48 0 01-48 48z" fill={MAU.tim} /><path d="M80 66v48a48 48 0 01-48-48z" fill={MAU.tim} /><path d="M80 66H32a48 48 0 0148-48z" fill={MAU.tim} />
    <path d="M92 54V8a46 46 0 0146 46z" fill={MAU.sao} />
    <rect x="160" y="26" width="60" height="80" rx="14" fill={MAU.nen} transform="rotate(6 190 66)" />
    <g transform="rotate(6 190 66)"><text x="190" y="58" fontSize="28" {...chu}>3</text><path d="M175 67h30" fill="none" /><text x="190" y="97" fontSize="28" {...chu}>4</text></g>
  </>,
  "san-chinh-ta": <>
    <path d="M22 34h86l16 18-16 18H22z" fill={MAU.nen} transform="rotate(-6 70 52)" />
    <text x="66" y="59" fontSize="21" transform="rotate(-6 70 52)" {...chu}>cây tre</text>
    <path d="M38 80h86l16 18-16 18H38z" fill={MAU.la} transform="rotate(4 88 98)" />
    <text x="82" y="105" fontSize="21" fontWeight="800" textAnchor="middle" fill={MAU.nen} stroke="none" transform="rotate(4 88 98)">quả na</text>
    <path d="M196 84l24 28" fill="none" strokeWidth="13" /><circle cx="172" cy="56" r="37" fill={MAU.nen} /><circle cx="172" cy="56" r="27" fill={MAU.troi} /><path d="M159 57l9 10 18-20" fill="none" stroke={MAU.la} strokeWidth="7" />
  </>,
};

/** Hình ở dải tiêu đề của màn danh sách, khung 240×170, chân hình chạm mép dưới */
export const HinhTroChoi = () => (
  <svg viewBox="0 0 240 170" stroke={MAU.muc} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M16 168V96h26c-8-18 28-18 20 0h26v26c18-8 18 28 0 20v26z" fill={MAU.qua} />
    <path d="M150 40l44-16 40 26-4 48-46 14-36-26z" fill={MAU.nen} /><path d="M150 40l38 26 46-16M188 66l-4 46" fill="none" /><path d="M192 43h.1M164 62h.1M174 90h.1M168 76h.1M204 78h.1M216 92h.1" strokeWidth="9" />
    <path d="M94 116h110c22 0 34 52 14 52-12 0-16-16-26-16h-86c-10 0-14 16-26 16-20 0-8-52 14-52z" fill={MAU.xanh} />
    <path d="M112 126v18M103 135h18" strokeWidth="6" fill="none" /><circle cx="184" cy="142" r="6" fill={MAU.sao} /><circle cx="198" cy="130" r="6" fill={MAU.nen} />
    <path d="M52 30l7 15 16 2-12 11 3 16-14-8-15 8 3-16-12-11 17-2z" fill={MAU.nen} />
  </svg>
);
