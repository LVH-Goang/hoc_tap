/** Bộ hình tự vẽ: đồ vật, con vật, cây trong vườn. Cùng một kiểu nét: viền mực 2, đầu nét tròn, tô phẳng. */
import type { ReactNode } from "react";
import type { TrangThaiBai } from "../luyen-tap/luot";

export const MAU = { troi: "#DDF0F7", nen: "#FFFEFA", muc: "#16211D", la: "#125C45", sao: "#F6B73C", qua: "#D9482F", dat: "#8A5A3C" } as const;
const net = { stroke: MAU.muc, strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const VAT_VE: Record<string, ReactNode> = {
  tao: <><path d="M24 15c-5-5-17-2-17 11 0 10 7 17 12 17 2 0 3-1 5-1s3 1 5 1c5 0 12-7 12-17 0-13-12-16-17-11z" fill={MAU.qua} /><path d="M24 15c0-4 1-7 3-9" fill="none" /><path d="M27 9c4-5 9-4 10-3-1 4-6 6-10 3z" fill={MAU.la} /></>,
  hoa: <>{[0, 72, 144, 216, 288].map((g) => <ellipse key={g} cx="24" cy="12.5" rx="6.5" ry="8" fill={MAU.sao} transform={`rotate(${g} 24 24)`} />)}<circle cx="24" cy="24" r="6" fill={MAU.dat} /></>,
  ca: <><path d="M33 24l11-9v18z" fill={MAU.sao} /><ellipse cx="21" cy="24" rx="16" ry="11" fill={MAU.sao} /><path d="M18 14c4 6 4 14 0 20" fill="none" /><circle cx="12" cy="21" r="1.6" fill={MAU.muc} stroke="none" /></>,
  bong: <><circle cx="24" cy="24" r="17" fill={MAU.nen} /><path d="M24 7c-7 9-7 25 0 34M24 7c7 9 7 25 0 34" fill={MAU.qua} /></>,
  la: <><path d="M9 39C5 19 21 6 41 8c2 20-12 35-32 31z" fill={MAU.la} /><path d="M9 39L31 18M18 30v-9M18 30h9" fill="none" stroke={MAU.nen} strokeWidth="2" /></>,
  "ca-rot": <><path d="M14 18c-3 2-4 6-2 10l-6 14 14-6c4 2 8 1 10-2 3-5 1-11-3-15s-9-4-13-1z" fill={MAU.sao} /><path d="M27 17c-1-6 1-10 4-12 1 4 1 7-1 11M30 20c4-5 8-6 12-5-2 4-6 7-10 7" fill={MAU.la} /><path d="M14 27l4 3M20 22l4 4" fill="none" /></>,
};
/** Vẽ trong ô 48×48, đặt được bên trong SVG khác */
export function VatG({ ma, x = 0, y = 0, co = 48, gach }: { ma: string; x?: number; y?: number; co?: number; gach?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${co / 48})`} {...net} data-vat={ma} data-gach={gach || undefined}>
      <g opacity={gach ? 0.4 : 1}>{VAT_VE[ma]}</g>
      {gach && <path d="M6 42L42 6" stroke={MAU.muc} strokeWidth="4" />}
    </g>
  );
}

const matCuoi = (x1: number, x2: number, y: number) => <><circle cx={x1} cy={y} r="2.6" fill={MAU.muc} stroke="none" /><circle cx={x2} cy={y} r="2.6" fill={MAU.muc} stroke="none" /></>;
export const CON_VAT: { ma: string; ten: string; bietDanh: string; ve: ReactNode }[] = [
  { ma: "meo", ten: "Mèo", bietDanh: "Mèo Con", ve: <><path d="M12 28L13 8l13 9h12l13-9 1 20z" fill={MAU.sao} /><ellipse cx="32" cy="35" rx="22" ry="19" fill={MAU.sao} /><path d="M32 17v7M25 18v4M39 18v4" fill="none" />{matCuoi(23, 41, 33)}<path d="M29.5 39h5L32 42z" fill={MAU.qua} /><path d="M32 42c0 4-6 4-7 1M32 42c0 4 6 4 7 1M4 35l9 2M4 43l9-2M60 35l-9 2M60 43l-9-2" fill="none" /></> },
  { ma: "tho", ten: "Thỏ", bietDanh: "Thỏ Bông", ve: <><path d="M20 26C11 10 14 1 19 2c6 1 9 12 9 20zM44 26c9-16 6-25 1-24-6 1-9 12-9 20z" fill={MAU.nen} /><ellipse cx="32" cy="39" rx="20" ry="18" fill={MAU.nen} />{matCuoi(24, 40, 36)}<ellipse cx="32" cy="42" rx="3" ry="2.2" fill={MAU.qua} /><path d="M32 44v4M29 48h6v5h-6zM32 48v5" fill={MAU.nen} /></> },
  { ma: "gau", ten: "Gấu", bietDanh: "Gấu Nâu", ve: <><circle cx="14" cy="17" r="8" fill={MAU.dat} /><circle cx="50" cy="17" r="8" fill={MAU.dat} /><ellipse cx="32" cy="35" rx="23" ry="21" fill={MAU.dat} /><ellipse cx="32" cy="43" rx="11" ry="9" fill={MAU.nen} />{matCuoi(22, 42, 31)}<ellipse cx="32" cy="39" rx="4" ry="2.8" fill={MAU.muc} /><path d="M32 42v3M27 46c2 3 8 3 10 0" fill="none" /></> },
  { ma: "ech", ten: "Ếch", bietDanh: "Ếch Xanh", ve: <><circle cx="18" cy="17" r="10" fill={MAU.la} /><circle cx="46" cy="17" r="10" fill={MAU.la} /><ellipse cx="32" cy="37" rx="25" ry="18" fill={MAU.la} /><circle cx="18" cy="16" r="5.5" fill={MAU.nen} /><circle cx="46" cy="16" r="5.5" fill={MAU.nen} />{matCuoi(18, 46, 17)}<path d="M17 39c5 9 25 9 30 0" fill="none" stroke={MAU.nen} strokeWidth="3" /></> },
  { ma: "chim", ten: "Chim", bietDanh: "Chim Sẻ", ve: <><path d="M30 13c-2-6 2-9 4-9 0 3 1 5 0 9" fill={MAU.qua} /><circle cx="32" cy="35" r="22" fill={MAU.qua} /><path d="M14 46c8-10 28-10 36 0-8 14-28 14-36 0z" fill={MAU.nen} />{matCuoi(22, 42, 30)}<path d="M26 35h12l-6 8z" fill={MAU.sao} /></> },
  { ma: "rua", ten: "Rùa", bietDanh: "Rùa Vàng", ve: <><path d="M6 46c0-16 11-27 26-27s26 11 26 27z" fill={MAU.dat} /><path d="M22 46l-5-13 11-8 8 0 11 8-5 13M28 25l4-6M17 33l-7-2M47 33l7-2" fill="none" /><circle cx="32" cy="43" r="14" fill={MAU.sao} />{matCuoi(27, 37, 41)}<path d="M27 48c2 3 8 3 10 0" fill="none" /></> },
];
export function ConVat({ ma, co = 64 }: { ma: string; co?: number }) {
  const c = CON_VAT.find((x) => x.ma === ma) ?? CON_VAT[0];
  return <svg className="con-vat" width={co} height={co} viewBox="0 0 64 64" {...net} aria-hidden="true">{c.ve}</svg>;
}

const HOA: ReactNode[] = [
  <>{[0, 45, 90, 135, 180, 225, 270, 315].map((g) => <ellipse key={g} cx="32" cy="10" rx="4.6" ry="8" fill={MAU.nen} transform={`rotate(${g} 32 20)`} />)}<circle cx="32" cy="20" r="6.5" fill={MAU.sao} /></>,
  <path d="M20 10l6 6 6-10 6 10 6-6v12c0 8-5 12-12 12s-12-4-12-12z" fill={MAU.qua} />,
  <>{[0, 60, 120, 180, 240, 300].map((g) => <ellipse key={g} cx="32" cy="9.5" rx="6" ry="8" fill={MAU.sao} transform={`rotate(${g} 32 20)`} />)}<circle cx="32" cy="20" r="7" fill={MAU.dat} /></>,
  <><circle cx="22" cy="24" r="9" fill={MAU.qua} /><circle cx="42" cy="18" r="9" fill={MAU.qua} /><path d="M18 16l4 3 4-3M38 10l4 3 4-3" fill={MAU.la} /></>,
];
/** Cây của một bài: Mới là hạt, Đang luyện là cây con, Vững là cây nở hoa */
export function Cay({ trangThai, giong = 0, co = 56, lop = "" }: { trangThai: TrangThaiBai; giong?: number; co?: number; lop?: string }) {
  return (
    <svg className={`cay cay-${trangThai} ${lop}`} width={co} height={co * 1.25} viewBox="0 0 64 80" {...net} aria-hidden="true">
      {trangThai === "moi" && <path d="M32 46c6 4 8 10 6 17H26c-2-7 0-13 6-17z" fill={MAU.sao} />}
      {trangThai === "dang-luyen" && <g className="than"><path d="M32 70V42" stroke={MAU.la} strokeWidth="5" /><path d="M32 46C30 32 18 27 8 30c1 11 13 18 24 16z" fill={MAU.la} /><path d="M32 43c1-13 12-19 23-17 0 11-11 19-23 17z" fill={MAU.la} /></g>}
      {trangThai === "vung" && <g className="than"><path d="M32 70V24" stroke={MAU.la} strokeWidth="5" /><path d="M32 60C28 48 18 46 9 49c2 9 12 14 23 11zM32 54c2-11 12-15 22-12-1 9-11 14-22 12z" fill={MAU.la} />{HOA[giong % HOA.length]}</g>}
      <path d="M12 77c2-9 10-14 20-14s18 5 20 14z" fill={MAU.dat} />
    </svg>
  );
}

const BIEU_TUONG = {
  "tro-choi": <><path d="M7 8h10a5 5 0 015 5v1a3 3 0 01-5.5 1.6L15 14H9l-1.500 1.600A3 3 0 012 14v-1a5 5 0 015-5z" /><path d="M7 10v4M5 12h4M16 11h.010M18 13h.010" /></>,
  loa: <><path d="M4 9v6h4l6 5V4L8 9z" fill="currentColor" /><path d="M17 8.5c2 2 2 5 0 7M19.5 6c3.5 3.5 3.5 8.5 0 12" /></>,
  "loa-tat": <><path d="M4 9v6h4l6 5V4L8 9z" fill="currentColor" /><path d="M17 9l5 6M22 9l-5 6" /></>,
  dong: <path d="M6 6l12 12M18 6L6 18" />,
  lui: <path d="M15 5l-7 7 7 7" />,
  toi: <path d="M9 5l7 7-7 7" />,
  xoa: <path d="M9 5h12v14H9l-6-7zM12 9.5l5 5M17 9.5l-5 5" />,
  dung: <path d="M5 13l4.5 4.5L19 7" strokeWidth="2.6" />,
  sai: <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" strokeWidth="2.6" />,
  len: <path d="M5 15l7-7 7 7" />,
  khoa: <><rect x="5" y="11" width="14" height="9.500" rx="2.500" /><path d="M8 11V8a4 4 0 018 0v3" /></>,
  xuong: <path d="M5 9l7 7 7-7" />,
  sach: <path d="M12 6c-2-1.600-5-2-9-2v14c4 0 7 .4 9 2 2-1.600 5-2 9-2V4c-4 0-7 .4-9 2zM12 6v14" />,
  "dia-cau": <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3.500 3 3.500 15 0 18M12 3c-3.500 3-3.500 15 0 18" /></>,
  vuon: <><path d="M12 20v-8M12 13c0-4-3-6-8-6 0 4 3 6 8 6zM12 11c0-4 3-6 8-6 0 4-3 6-8 6z" /><path d="M4 20h16" /></>,
  tim: <><circle cx="10.500" cy="10.500" r="6.500" /><path d="M15.500 15.500L21 21" /></>,
  cong: <path d="M12 5v14M5 12h14" strokeWidth="2.2" />,
  "chu-abc": <path d="M2 19L7.5 5 13 19M4 14.5h7M21.5 12v7M21.5 15.5a3.5 3.5 0 10-7 0 3.5 3.5 0 007 0z" />,
  binh: <><path d="M9 3h6M10 3v6l-5.5 9.5c-.6 1.2.2 2.500 1.500 2.500h12c1.300 0 2.100-1.300 1.500-2.500L14 9V3" /><path d="M7.500 15h9" /></>,
  "may-tinh": <path d="M4 4h16v12H4zM9 20h6M12 16v4" />,
  /** Ôn tập: hai mũi tên vòng tròn */
  "on-tap": <><path d="M20 11a8 8 0 00-14.500-4.500M4 13a8 8 0 0014.500 4.500" /><path d="M5.500 3v4h4M18.500 21v-4h-4" /></>,
  /** Công cụ: thước kẻ và bút chì bắt chéo */
  "thuoc-but": <><path d="M3.500 16.500l9-9 4 4-9 9z" /><path d="M7 13l1.500 1.500M9.500 10.500L11 12M12 8l1.500 1.500" /><path d="M16 4.500l3-1 1.500 1.500-1 3-2 2-3.500-3.500z" /><path d="M15.500 12.500L20 8" /></>,
} as const;
export function BieuTuong({ ten, co = 24 }: { ten: keyof typeof BIEU_TUONG; co?: number }) {
  return <svg width={co} height={co} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{BIEU_TUONG[ten]}</svg>;
}
export const Sao = ({ co = 28 }: { co?: number }) => <svg width={co} height={co} viewBox="0 0 32 32" {...net} aria-hidden="true"><path d="M16 3l4 8.500 9.200 1.200-6.800 6.300 1.800 9.200L16 23.600 7.800 28.200 9.600 19 2.800 12.700 12 11.500z" fill={MAU.sao} /></svg>;
/** Bóng đèn gợi ý, dùng khi bé chưa đúng thay cho dấu chéo đỏ */
export const DenGoiY = ({ co = 44 }: { co?: number }) => <svg width={co} height={co} viewBox="0 0 48 48" {...net} aria-hidden="true"><path d="M17 33c0-5-7-8-7-17a14 14 0 0128 0c0 9-7 12-7 17z" fill={MAU.sao} /><path d="M17 33h14v5c0 3-3 5-7 5s-7-2-7-5z" fill={MAU.nen} /><path d="M20 20l4 4 4-4M24 24v9" fill="none" /></svg>;
export const BinhTuoi = ({ co = 52 }: { co?: number }) => <svg width={co} height={co} viewBox="0 0 56 56" {...net} aria-hidden="true"><path d="M20 22h24v24H20zM20 34L8 22M4 25l8-8M44 26c9-1 9 14 0 14M24 22c0-9 16-9 16 0" fill={MAU.sao} /><path d="M5 31v3M9 35v3M4 40v3" stroke={MAU.la} /></svg>;
