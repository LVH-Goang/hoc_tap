import type { ReactNode } from "react";
import { MAU } from "../Ve";

/** Tranh Tự nhiên và Xã hội, vẽ trong khung 0 0 100 100. Mã ở TEN_TRANH_TU_NHIEN trong noi-dung/tranh-anh.ts */

/** Màu thêm: đèn và biển báo phải đúng màu thật */
const M = {
  ...MAU,
  trang: "#FFFFFF", den: "#22252B", tat: "#454C55", mo: "#69727D", doSang: "#FF3B30", xanhSang: "#2EE06F",
  doBien: "#D8232A", xanhBien: "#1666B8", vangBien: "#FFD21F", xanhLa: "#3AA655", cam: "#F28C28", camSam: "#C96A14", hong: "#F5A3B5", re: "#F8E3BC",
};

/** Cùng kiểu nét với nhom-1: viền mực, đầu nét tròn, mặc định không tô */
const G = (con: ReactNode) => <g fill="none" stroke={M.muc} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{con}</g>;

/** Hình người trên đèn và biển báo, một màu, cao chừng 34. Gốc ở giữa người */
const nguoiDi = (x: number, y: number, mau: string, co = 1) => (
  <g transform={`translate(${x} ${y}) scale(${co})`} stroke={mau} strokeWidth="4.4">
    <circle cx="1" cy="-13" r="4.4" fill={mau} stroke="none" />
    <path d="M0 -4L-1 4" strokeWidth="7" />
    <path d="M-1 -5l-7 4-1 6M1 -5l5 6 6 1M-1 5l-2 6-7 5M0 5l5 5 1 7" />
  </g>
);
const nguoiDung = (x: number, y: number, mau: string) => (
  <g transform={`translate(${x} ${y})`} stroke={mau} strokeWidth="4.4">
    <circle cx="0" cy="-13" r="4.4" fill={mau} stroke="none" />
    <path d="M-3 -4h6v8h-6z" fill={mau} />
    <path d="M-7.5 -4v9M7.5 -4v9M-3 4v13M3 4v13M-7 -5h14" />
  </g>
);

/** Đèn đi bộ: ô trên người đứng, ô dưới người đi; chỉ một ô sáng */
const den = (sang: "do" | "xanh") => G(<>
  <path d="M50 91v7" strokeWidth="9" />
  <rect x="24" y="3" width="52" height="90" rx="11" fill={M.den} />
  <circle cx="50" cy="26" r="20" fill={sang === "do" ? "#5A1512" : M.tat} stroke={sang === "do" ? M.doSang : M.mo} strokeWidth="2.5" />
  <circle cx="50" cy="70" r="20" fill={sang === "xanh" ? "#0E4A26" : M.tat} stroke={sang === "xanh" ? M.xanhSang : M.mo} strokeWidth="2.5" />
  {nguoiDung(50, 25, sang === "do" ? M.doSang : M.mo)}
  {nguoiDi(50, 69, sang === "xanh" ? M.xanhSang : M.mo)}
</>);

/** Trẻ em đang chạy trên biển báo, gốc ở giữa người */
const treEm = (x: number, y: number, co: number, gai: boolean) => (
  <g transform={`translate(${x} ${y}) scale(${co})`} stroke={M.den} strokeWidth="4">
    <circle cx="0" cy="-13" r="5" fill={M.den} stroke="none" />
    {gai && <path d="M-4 -14l-5 3" strokeWidth="3.5" />}
    {gai ? <path d="M-1 -5h3l5 11h-13z" fill={M.den} strokeWidth="3" /> : <path d="M0 -4v8" strokeWidth="7" />}
    <path d="M-1 -4l-6 5M1 -4l7 4M-2 6l-2 5-5 3M2 6l4 5 0 6" />
  </g>
);

const la = (x: number, y: number, goc: number) => (
  <g transform={`translate(${x} ${y}) rotate(${goc})`}>
    <path d="M0 0C5 -12 19 -12 27 0C19 9 6 9 0 0z" fill={M.xanhLa} />
    <path d="M4 0h13" strokeWidth="2" />
  </g>
);

export const TRANH_3: Record<string, ReactNode> = {
  "cay-cac-phan": G(<>
    <path d="M4 66h92v23a8 8 0 01-8 8H12a8 8 0 01-8-8z" fill={M.dat} />
    <path d="M50 66v25M50 69c-5 8-16 6-22 16M50 69c5 8 16 6 22 16M39 78l-15-3M61 78l15-3" strokeWidth="7" />
    <path d="M50 64v27M50 69c-5 8-16 6-22 16M50 69c5 8 16 6 22 16M39 78l-15-3M61 78l15-3" stroke={M.re} strokeWidth="3.5" />
    <path d="M50 40c10-3 20-3 25 3M50 50c-9-4-17-4-23 1" strokeWidth="3" />
    <path d="M46.5 66L48 27h4l1.5 39z" fill={M.xanhLa} />
    {la(48, 40, 205)}{la(52, 32, -18)}{la(52, 57, -4)}
    <circle cx="77" cy="49" r="8" fill={M.qua} /><circle cx="25" cy="56" r="7.5" fill={M.qua} />
    {[0, 72, 144, 216, 288].map((g) => <ellipse key={g} cx="50" cy="8.5" rx="6" ry="7" fill={M.hong} strokeWidth="2.5" transform={`rotate(${g} 50 17)`} />)}
    <circle cx="50" cy="17" r="5" fill={M.sao} strokeWidth="2.5" />
  </>),
  "meo-dung": G(<>
    <path d="M82 50c14-4 14-20 6-32" strokeWidth="12" />
    <path d="M82 50c14-4 14-20 6-32" stroke={M.cam} strokeWidth="6.5" />
    <path d="M46 58v33h9V58zM63 58v33h9V58z" fill={M.camSam} />
    <path d="M30 46c14-5 34-5 48-2 9 3 11 10 10 18l-1 29h-10l-2-22c-10 3-22 3-31 0l-1 22h-10l-1-24c-4-6-4-14-2-21z" fill={M.cam} />
    <path d="M56 44v8M64 43v9M72 44v8" />
    <path d="M9 30L10 8l12 9h12l12-9 1 22z" fill={M.cam} />
    <ellipse cx="28" cy="34" rx="21" ry="17" fill={M.cam} />
    <path d="M28 17v6M22 18l1 4M34 18l-1 4" strokeWidth="2.5" />
    <circle cx="20" cy="33" r="3" fill={M.muc} stroke="none" /><circle cx="35" cy="33" r="3" fill={M.muc} stroke="none" />
    <path d="M25 38h5l-2.5 3z" fill={M.hong} strokeWidth="2" />
    <path d="M27.5 41c0 4-5 4-6 1M27.5 41c0 4 5 4 6 1M12 38l-9-1M12 42l-8 3M43 38l9-1M43 42l8 3" strokeWidth="2" />
  </>),
  "den-nguoi-do": den("do"),
  "den-nguoi-xanh": den("xanh"),
  "bien-cam-di-bo": G(<>
    <circle cx="50" cy="50" r="46" fill={M.doBien} strokeWidth="2" />
    <circle cx="50" cy="50" r="35" fill={M.trang} stroke="none" />
    {nguoiDi(50, 49, M.den, 1.6)}
    <path d="M25 25L75 75" stroke={M.doBien} strokeWidth="7" strokeLinecap="butt" />
  </>),
  "bien-sang-duong": G(<>
    <rect x="4" y="4" width="92" height="92" rx="9" fill={M.xanhBien} strokeWidth="2" />
    <path d="M50 13L89 85H11z" fill={M.trang} stroke={M.trang} />
    {nguoiDi(50, 50, M.den, 1.1)}
    <path d="M27 72l-6 11M39 72l-3 11M50 72v11M61 72l3 11M73 72l6 11" stroke={M.den} strokeWidth="5" strokeLinecap="butt" />
  </>),
  "bien-tre-em": G(<>
    <path d="M50 9L94 87H6z" fill={M.doBien} strokeWidth="9" />
    <path d="M50 9L94 87H6z" fill={M.doBien} stroke={M.doBien} strokeWidth="6" />
    <path d="M50 22L83 81H17z" fill={M.vangBien} stroke="none" />
    {treEm(39, 66, 0.72, true)}
    {treEm(58, 61, 0.92, false)}
  </>),
};
