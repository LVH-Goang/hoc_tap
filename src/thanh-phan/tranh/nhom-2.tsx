import type { ReactNode } from "react";
import { MAU } from "../Ve";

/** Tranh từ vựng, vẽ trong khung 0 0 100 100. Mã ở noi-dung/tranh-anh.ts */

const M = MAU.muc;
const DA = "#FDEBC8"; // --sao-nhat: màu da, nền nhạt
const NHAT = "#CFE3DA"; // --la-nhat
const VUA = "#8DBBA8"; // --dong-co

/** Một tranh: cùng kiểu nét mực đậm, đầu nét tròn */
const g = (con: ReactNode) => <g stroke={M} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">{con}</g>;
/** Đường nét không tô */
const net = (d: string, rong = 3.5, mau: string = M) => <path d={d} fill="none" stroke={mau} strokeWidth={rong} />;
/** Tay, chân, dây: nét to có viền mực */
const chi = (d: string, mau: string = DA, rong = 6) => <>{net(d, rong + 6)}{net(d, rong, mau)}</>;
/** Chấm mực (mắt) */
const cham = (x: number, y: number, r = 2.6) => <circle cx={x} cy={y} r={r} fill={M} stroke="none" />;
/** Đầu trẻ em nhìn thẳng, có tóc và miệng cười */
const dau = (x: number, y: number, r = 13, toc: string = MAU.dat) => (
  <>
    <circle cx={x} cy={y} r={r} fill={DA} />
    <path d={`M${x - r} ${y}C${x - r} ${y - r * 1.35} ${x + r} ${y - r * 1.35} ${x + r} ${y}C${x + r * 0.4} ${y - r * 0.2} ${x - r * 0.2} ${y - r * 0.8} ${x - r * 0.2} ${y - r * 0.55}C${x - r * 0.4} ${y - r * 0.3} ${x - r * 0.7} ${y - r * 0.1} ${x - r} ${y}z`} fill={toc} />
    {cham(x - r * 0.38, y + r * 0.15, r * 0.14)}
    {cham(x + r * 0.38, y + r * 0.15, r * 0.14)}
    {net(`M${x - r * 0.35} ${y + r * 0.52}q${r * 0.35} ${r * 0.3} ${r * 0.7} 0`, 2.5)}
  </>
);
/** Vòng đỏ đứt nét khoanh bộ phận đang hỏi */
const khoanh = (x: number, y: number, r: number) => (
  <circle cx={x} cy={y} r={r} fill="none" stroke={MAU.qua} strokeWidth="5" strokeDasharray="9 6.5" />
);
/** Khuôn mặt to dùng cho mắt, mũi, miệng, tai */
const mat = (con: ReactNode) => (
  <>
    <circle cx="50" cy="54" r="38" fill={DA} />
    <path d="M13 46C13 3 87 3 87 46C72 40 62 30 56 22C46 36 30 44 13 46z" fill={MAU.dat} />
    {con}
  </>
);
/** Nền một căn phòng: tường và sàn. Chỉ các tranh "phòng" mới có khung này */
const phong = (tuong: string, con: ReactNode) => (
  <>
    <rect x="4" y="8" width="92" height="84" rx="8" fill={tuong} />
    <path d="M4 74h92v10a8 8 0 01-8 8H12a8 8 0 01-8-8z" fill={MAU.sao} />
    {con}
  </>
);
const may = (d: string, mau: string) => <path d={d} fill={mau} />;
const giot = (x: number, y: number) => <path d={`M${x} ${y}c5 8 7 11 7 14a7 7 0 01-14 0c0-3 2-6 7-14z`} fill={VUA} />;
const not = (x: number, y: number) => (
  <>
    <ellipse cx={x} cy={y} rx="5" ry="4" fill={M} />
    {net(`M${x + 5} ${y}v-17l8 4`, 3)}
  </>
);
const bong = (x: number, y: number, r: number) => (
  <>
    <circle cx={x} cy={y} r={r} fill={MAU.nen} />
    <path d={`M${x} ${y - r * 0.45}l${r * 0.45} ${r * 0.33}-${r * 0.17} ${r * 0.52}h-${r * 0.56}l-${r * 0.17}-${r * 0.52}z`} fill={M} />
    {net(`M${x} ${y - r * 0.45}v-${r * 0.5}M${x + r * 0.45} ${y - r * 0.12}l${r * 0.5}-${r * 0.18}M${x + r * 0.28} ${y + r * 0.4}l${r * 0.3} ${r * 0.42}M${x - r * 0.28} ${y + r * 0.4}l-${r * 0.3} ${r * 0.42}M${x - r * 0.45} ${y - r * 0.12}l-${r * 0.5}-${r * 0.18}`, 2.5)}
  </>
);
/** Vợt cầu lông, xoay quanh giữa tranh */
const vot = (goc: number) => (
  <g transform={`rotate(${goc} 50 62)`}>
    {chi("M50 56v34", MAU.dat, 4)}
    <ellipse cx="50" cy="32" rx="17" ry="23" fill={MAU.nen} strokeWidth="5" />
    {net("M42 14v36M50 10v44M58 14v36M35 24h30M34 33h32M35 42h30", 1.5)}
  </g>
);

export const TRANH_2: Record<string, ReactNode> = {
  /* ── Bộ phận cơ thể ── */
  head: g(<>
    <path d="M28 96V76c0-12 10-18 22-18s22 6 22 18v20z" fill={VUA} />
    {dau(50, 34, 21)}
    {khoanh(50, 33, 31)}
  </>),
  eye: g(mat(<>
    <ellipse cx="34" cy="55" rx="10" ry="8" fill={MAU.nen} />{cham(34, 55, 5)}
    <ellipse cx="68" cy="55" rx="10" ry="8" fill={MAU.nen} />{cham(68, 55, 5)}
    {net("M24 47q10-8 20 0")}
    {net("M50 62v8h4M40 79q10 6 20 0", 2.5)}
    {khoanh(68, 54, 17)}
  </>)),
  ear: g(<>
    <path d="M4 50C4 0 72 2 72 46c0 26-10 46-34 46S4 76 4 50z" fill={DA} />
    <path d="M4 52C2 2 70-4 73 38C58 34 50 26 46 20C36 34 20 40 4 52z" fill={MAU.dat} />
    {cham(22, 54, 3.5)}
    {net("M14 74q8 6 16 2", 3)}
    <path d="M62 48c3-14 27-14 27 3 0 12-9 14-11 22-2 9-16 9-16-1z" fill={DA} />
    {net("M69 52c3-7 13-6 13 2 0 6-7 7-8 13", 3)}
    {khoanh(75, 60, 22)}
  </>),
  nose: g(mat(<>
    {cham(30, 49, 3.5)}{cham(70, 49, 3.5)}
    <path d="M45 44c0 10-9 14-9 21 0 6 7 7 10 4 2 4 6 4 8 0 3 3 10 2 10-4 0-7-9-11-9-21" fill={MAU.sao} />
    {net("M39 81q11 6 22 0", 2.5)}
    {khoanh(50, 64, 17)}
  </>)),
  mouth: g(mat(<>
    {cham(34, 48, 3.5)}{cham(66, 48, 3.5)}
    {net("M50 52v7h3", 2.5)}
    <path d="M33 66q17-5 34 0c-2 22-32 22-34 0z" fill={MAU.qua} />
    <path d="M36 67q14-3 28 0l-2 5q-12-2-24 0z" fill={MAU.nen} strokeWidth="2" />
    {khoanh(50, 74, 23)}
  </>)),
  hand: g(<>
    <path d="M32 96V74L14 54c-5-7 3-14 9-8l9 9V19c0-9 12-9 12 0v27-33c0-9 13-9 13 0v33-28c0-9 12-9 12 0v31-19c0-8 12-8 12 0v33c0 14-5 20-9 26v8z" fill={DA} />
    {net("M40 72q10-8 24-4", 2.5)}
  </>),
  foot: g(<>
    <path d="M30 6h30v40c0 10 8 14 18 18 14 6 18 12 16 20-2 9-12 9-24 9H36c-13 0-18-8-15-20 3-13 9-18 9-30z" fill={DA} />
    {net("M80 80c-4 3-4 8-1 13M69 82c-3 3-3 7-1 11M58 83c-2 3-2 6-1 10", 3)}
    <circle cx="40" cy="66" r="4" fill={MAU.nen} strokeWidth="2.5" />
    {net("M6 96h88", 3)}
  </>),
  hair: g(<>
    <path d="M10 90C-4 62 6 6 50 6s54 56 40 84c-10 6-22 2-22-8H32c0 10-12 14-22 8z" fill={MAU.dat} />
    <ellipse cx="50" cy="58" rx="22" ry="26" fill={DA} />
    <path d="M27 52C26 30 40 22 54 22c2 14 10 22 20 26 2-22-10-34-24-34S24 30 27 52z" fill={MAU.dat} stroke="none" />
    {net("M28 50C46 48 56 36 54 22c2 14 10 22 19 26")}
    {cham(41, 58)}{cham(59, 58)}
    {net("M42 72q8 6 16 0", 2.5)}
    {net("M17 72q-6-22 4-44M83 72q6-22-4-44M37 13q12-5 24-1", 3.5, DA)}
  </>),

  /* ── Quần áo ── */
  hat: g(<>
    <path d="M22 66C22 8 78 8 78 66z" fill={MAU.sao} />
    <path d="M22 52h56v14H22z" fill={MAU.qua} />
    <ellipse cx="50" cy="70" rx="46" ry="13" fill={MAU.sao} />
    <path d="M22 66q28 10 56 0V54H22z" fill={MAU.qua} />
  </>),
  shirt: g(<>
    <path d="M32 12L6 28l10 24 12-6v44h44V46l12 6 10-24-26-16q-18 10-36 0z" fill={MAU.nen} />
    <path d="M32 12l18 14-12 10-12-19zM68 12L50 26l12 10 12-19z" fill={VUA} />
    {net("M50 27v63", 3)}
    {cham(56, 46, 3)}{cham(56, 60, 3)}{cham(56, 74, 3)}
  </>),
  dress: g(<>
    <path d="M36 6v18l5 20-26 46q35 10 70 0L59 44l5-20V6h-8q-6 12-12 0z" fill={MAU.qua} />
    <path d="M40 40h20v9H40z" fill={MAU.sao} />
    {[[34, 66], [62, 62], [48, 78], [72, 82], [27, 83]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.5" fill={MAU.nen} stroke="none" />)}
  </>),
  shoes: g(<>
    {[[2, 4], [26, 46]].map(([x, y]) => (
      <g key={x} transform={`translate(${x} ${y})`}>
        <path d="M4 6h20q4 12 14 8l3-6c8 12 20 10 27 18 3 4 3 9 2 12H4q-4-16 0-32z" fill={MAU.qua} />
        <path d="M3 36h68v4q0 6-8 6H10q-7 0-7-6z" fill={MAU.nen} />
        {net("M34 19l-5 8M44 21l-5 8", 3.5, MAU.nen)}
      </g>
    ))}
  </>),
  socks: g(<>
    <path d="M46 8h26v46l14 14c10 10-4 28-18 18L46 66z" fill={VUA} />
    <path d="M14 14h28v46L30 82C20 98-4 84 8 68l6-8z" fill={MAU.nen} />
    <path d="M14 14h28v12H14zM46 8h26v12H46z" fill={MAU.qua} />
    {net("M15 37h26M15 49h26M47 33h24M47 45h24", 5, MAU.qua)}
    {net("M8 69q14 2 18 18", 3)}
  </>),
  coat: g(<>
    <path d="M32 10L16 20 4 72l16 4 6-30v48h48V46l6 30 16-4-12-52-16-10z" fill={MAU.dat} />
    <path d="M32 10l18 30 18-30-9-4H41z" fill={DA} />
    {net("M50 40v54M32 10l-4 18 22 12 22-12-4-18", 3.5)}
    {net("M30 70h12M58 70h12", 3.5)}
    {[52, 66, 80].map((y) => <circle key={y} cx="56" cy={y} r="3.5" fill={MAU.sao} strokeWidth="2" />)}
  </>),
  shorts: g(<>
    <path d="M20 22h60l12 56-32 6-10-34-10 34-32-6z" fill={VUA} />
    <path d="M20 22h60l3 13H17z" fill={MAU.sao} />
    {net("M50 35v15M46 29l-5 14M54 29l5 14", 3)}
    {net("M11 68l31 6M89 68l-31 6", 3, MAU.nen)}
  </>),

  /* ── Đồ vật và phòng trong nhà ── */
  bed: g(<>
    {net("M8 24v68M92 56v36", 8)}
    <path d="M10 56h82v22H10z" fill={MAU.dat} />
    <path d="M12 46h28a6 6 0 016 6v6H12z" fill={MAU.nen} />
    <path d="M38 58q4-12 16-10l38 8v14H38z" fill={MAU.qua} />
  </>),
  door: g(<>
    <path d="M22 92V8h56v84" fill={MAU.sao} />
    <path d="M30 92V16h40v76z" fill={MAU.dat} />
    <path d="M37 24h26v24H37zM37 56h26v26H37z" fill="none" />
    <circle cx="62" cy="52" r="4.5" fill={MAU.sao} />
    {net("M8 92h84", 5)}
  </>),
  window: g(<>
    <rect x="16" y="12" width="68" height="68" rx="3" fill={MAU.dat} />
    <path d="M24 20h52v52H24z" fill="#DDF0F7" />
    <path d="M24 72V62q14-14 28 0 12-10 24 0v10z" fill={MAU.la} />
    <circle cx="63" cy="33" r="7" fill={MAU.sao} />
    {net("M50 20v52M24 46h52", 5)}
    <path d="M10 80h80v10H10z" fill={MAU.sao} />
  </>),
  table: g(<>
    {chi("M24 46l-6 44M76 46l6 44", MAU.dat, 6)}
    {chi("M36 46v30M64 46v30", MAU.dat, 4)}
    <path d="M14 26h72l10 18H4z" fill={MAU.sao} />
    <path d="M4 44h92v10H4z" fill={MAU.dat} />
  </>),
  lamp: g(<>
    <path d="M32 10h36l18 38H14z" fill={MAU.sao} />
    {net("M50 48v36", 7)}
    <path d="M28 92c0-14 44-14 44 0z" fill={MAU.dat} />
    {net("M18 58l-8 10M82 58l8 10M32 60l-3 8M68 60l3 8", 4, MAU.sao)}
  </>),
  sofa: g(<>
    <path d="M18 56V34c0-8 6-12 12-12h40c6 0 12 4 12 12v22z" fill={MAU.qua} />
    {net("M50 24v32", 3)}
    <path d="M6 50c0-10 18-10 18 0v10h52V50c0-10 18-10 18 0v28H6z" fill={MAU.qua} />
    {net("M24 60h52M50 60v18", 3)}
    {net("M14 80v8M86 80v8", 6)}
  </>),
  kitchen: g(phong(NHAT, <>
    {net("M58 18h32", 3)}
    <path d="M64 18v12a5 5 0 01-4 0zM78 18v10" fill="none" />
    <circle cx="78" cy="32" r="5" fill={MAU.nen} />
    <path d="M12 56h50v30H12z" fill={MAU.nen} />
    <path d="M20 65h34v14H20z" fill={M} />
    <path d="M16 36h34v14a6 6 0 01-6 6H22a6 6 0 01-6-6z" fill={MAU.qua} />
    {net("M16 42H9M50 42h7M14 36h38", 4)}
    {net("M26 28q-5-5 0-10M40 28q-5-5 0-10", 3)}
    <path d="M66 56h24v30H66z" fill={VUA} />
    {net("M72 65h12", 3)}
  </>)),
  bedroom: g(phong(VUA, <>
    <rect x="50" y="16" width="34" height="30" rx="3" fill={M} />
    <path d="M70 20a11 11 0 109 18 13 13 0 01-9-18z" fill={MAU.sao} stroke="none" />
    <circle cx="58" cy="25" r="2" fill={MAU.nen} stroke="none" />
    {net("M12 42v44", 6)}
    <path d="M14 60h72v18H14z" fill={MAU.dat} />
    <path d="M16 50h22v12H16z" fill={MAU.nen} />
    <path d="M36 62q3-11 14-9l36 6v12H36z" fill={MAU.qua} />
    {net("M84 78v8", 6)}
  </>)),
  bathroom: g(phong("#DDF0F7", <>
    {net("M80 56V20H66", 5)}
    <path d="M56 27q10-14 20 0z" fill={VUA} />
    {net("M58 34l-3 7M66 35v8M74 34l3 7", 3, VUA)}
    {[[20, 52], [32, 46], [44, 53], [58, 54]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="8" fill={MAU.nen} strokeWidth="2.5" />)}
    <path d="M10 56h80v8c0 16-10 20-22 20H32c-12 0-22-4-22-20z" fill={MAU.nen} />
    {net("M7 56h86", 6)}
    {net("M26 83l-4 6M74 83l4 6", 5)}
  </>)),
  "living-room": g(phong(DA, <>
    <rect x="12" y="16" width="24" height="18" fill={MAU.nen} />
    <path d="M15 31l7-9 5 6 3-3 4 6z" fill={MAU.la} strokeWidth="2" />
    <rect x="55" y="32" width="36" height="26" rx="3" fill={M} />
    <path d="M61 38h24v14H61z" fill="#DDF0F7" strokeWidth="2" />
    <path d="M59 62h28v16H59z" fill={MAU.dat} />
    <path d="M10 66V52c0-8 8-8 10-8h18c2 0 10 0 10 8v14z" fill={MAU.qua} />
    <path d="M8 62c0-7 10-7 10 0v4h22v-4c0-7 10-7 10 0v18H8z" fill={MAU.qua} />
  </>)),
  house: g(<>
    <path d="M68 16h12v26H68z" fill={MAU.dat} />
    <path d="M16 46h68v44H16z" fill={MAU.sao} />
    <path d="M6 50L50 10l44 40z" fill={MAU.qua} />
    <path d="M42 90V62h18v28z" fill={MAU.dat} />
    <path d="M23 58h13v13H23zM66 58h12v13H66z" fill={MAU.nen} />
    {net("M4 91h92", 4)}
  </>),
  garden: g(<>
    <circle cx="72" cy="30" r="22" fill={MAU.la} />
    {chi("M72 46v28", MAU.dat, 6)}
    <path d="M6 52l6-8 6 8v30H6zM22 52l6-8 6 8v30H22zM38 52l6-8 6 8v30H38z" fill={MAU.nen} />
    {net("M4 62h54", 5)}
    <path d="M2 80q48-10 96 0v14H2z" fill={VUA} />
    {[[20, 72, MAU.qua], [48, 76, MAU.sao], [80, 72, MAU.qua]].map(([x, y, m]) => (
      <g key={x}>
        {net(`M${x} ${y}v16`, 3.5, MAU.la)}
        {[[0, -7], [7, 0], [0, 7], [-7, 0]].map(([a, b]) => <circle key={`${a},${b}`} cx={Number(x) + a} cy={Number(y) + b} r="5.5" fill={String(m)} strokeWidth="2.5" />)}
        <circle cx={x} cy={y} r="4" fill={MAU.nen} strokeWidth="2.5" />
      </g>
    ))}
  </>),

  /* ── Trái cây ── */
  apple: g(<>
    <path d="M50 30c-10-10-40-6-40 24 0 20 14 38 25 38 6 0 9-3 15-3s9 3 15 3c11 0 25-18 25-38 0-30-30-34-40-24z" fill={MAU.qua} />
    {net("M50 30q-1-14 7-22", 5)}
    <path d="M55 18c6-13 22-12 26-9-3 13-16 18-26 9z" fill={MAU.la} />
    {net("M22 48q2-9 10-11", 5, DA)}
  </>),
  banana: g(<>
    <path d="M74 14l12-4 1 12c10 30-4 62-36 70-18 5-34-1-42-10-2-4 1-8 6-7 30 4 54-14 59-49z" fill={MAU.sao} />
    {net("M80 24c2 30-20 56-58 57", 3)}
    <path d="M74 14l12-4 1 12-13 4z" fill={MAU.dat} />
    {net("M11 79l5 6", 5)}
  </>),
  orange: g(<>
    <circle cx="38" cy="54" r="33" fill={MAU.sao} />
    {[[22, 46], [30, 36], [24, 62], [40, 74], [34, 56]].map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r="1.6" fill={MAU.dat} stroke="none" />)}
    <path d="M38 22c4-14 18-16 26-12-5 11-16 16-26 12z" fill={MAU.la} />
    <circle cx="71" cy="71" r="23" fill={MAU.sao} />
    <circle cx="71" cy="71" r="17" fill={DA} strokeWidth="2" />
    {net("M71 54v34M54 71h34M59 59l24 24M83 59L59 83", 2.5, MAU.sao)}
  </>),
  mango: g(<>
    <path d="M66 20c22 8 30 32 18 50C70 92 34 96 16 84 4 74 12 58 26 52c16-6 16-36 40-32z" fill={MAU.sao} />
    <path d="M70 24c17 9 21 29 10 44-6 8-12 10-18 8 12-12 16-32 8-52z" fill={MAU.qua} stroke="none" />
    {net("M66 20l4-12", 6, MAU.dat)}
    <path d="M68 14C54 0 36 6 32 14c10 10 26 10 36 0z" fill={MAU.la} />
  </>),
  grapes: g(<>
    {net("M50 24V8", 6, MAU.dat)}
    <path d="M52 16c8-14 28-12 34-4-8 12-24 14-34 4z" fill={MAU.la} />
    {[[26, 34], [46, 32], [66, 34], [36, 50], [57, 49], [76, 48], [28, 62], [47, 65], [67, 63], [38, 78], [57, 79], [48, 91]].map(([x, y]) => (
      <circle key={`${x},${y}`} cx={x} cy={y} r={y > 85 ? 8 : 11} fill={VUA} />
    ))}
  </>),
  watermelon: g(<>
    <path d="M4 36h92C96 68 76 90 50 90S4 68 4 36z" fill={MAU.la} />
    <path d="M12 36h76c0 26-16 44-38 44S12 62 12 36z" fill={MAU.nen} strokeWidth="2.5" />
    <path d="M18 36h64c0 22-14 37-32 37S18 58 18 36z" fill={MAU.qua} stroke="none" />
    {[[32, 46], [50, 44], [68, 46], [40, 59], [60, 59]].map(([x, y]) => <ellipse key={`${x},${y}`} cx={x} cy={y} rx="2.6" ry="4" fill={M} stroke="none" />)}
  </>),

  /* ── Hành động ── */
  run: g(<>
    {chi("M50 62L36 74 18 72", VUA)}
    {chi("M54 62l18 10-4 20", VUA)}
    {chi("M57 42L42 40l-6 14")}
    {chi("M60 38L52 64", MAU.qua, 12)}
    {chi("M62 42l12 12 14-6")}
    {dau(68, 21, 14)}
    {net("M6 30h22M4 44h18M10 56h14", 4)}
  </>),
  jump: g(<>
    {chi("M42 52L24 56l6 16", VUA)}
    {chi("M58 52l18 4-6 16", VUA)}
    {chi("M40 36L22 30 18 12")}
    {chi("M60 36l18-6 4-18")}
    {chi("M50 36v18", MAU.qua, 14)}
    {dau(50, 21, 14)}
    {net("M38 86V76M50 88V76M62 86V76", 4, MAU.qua)}
    <ellipse cx="50" cy="94" rx="28" ry="4" fill={VUA} stroke="none" />
  </>),
  swim: g(<>
    {chi("M44 56C40 20 66 10 82 32")}
    <circle cx="84" cy="36" r="5.5" fill={DA} />
    {dau(34, 50, 17)}
    <path d="M2 64q12-10 24 0t24 0 24 0 24 0v28H2z" fill={VUA} />
    {net("M10 78q10-8 20 0t20 0M52 86q10-8 20 0t20 0", 4, MAU.nen)}
    {net("M88 52l6-8M78 54v-4", 3.5)}
  </>),
  sing: g(<>
    <path d="M8 96V82c0-12 10-18 26-18s26 6 26 18v14z" fill={MAU.qua} />
    <circle cx="34" cy="40" r="26" fill={DA} />
    <path d="M8 40C8-2 60-2 60 40 48 36 40 28 36 22 30 32 20 38 8 40z" fill={MAU.dat} />
    {net("M20 41q4-6 9 0M40 41q4-6 9 0", 3)}
    <ellipse cx="35" cy="54" rx="7" ry="9" fill={M} />
    {chi("M58 92L52 74", M, 4)}
    <circle cx="49" cy="66" r="9" fill={VUA} />
    {not(70, 34)}{not(84, 66)}
  </>),
  dance: g(<>
    {chi("M45 64l-4 28", DA)}
    {chi("M56 64l12 16 18-2")}
    {chi("M42 42C24 40 18 28 26 12")}
    {chi("M58 42c14 6 22 4 32-8")}
    <path d="M42 36h16l2 14 18 20q-28 12-56 0l18-20z" fill={MAU.qua} />
    {dau(50, 22, 14)}
    <circle cx="65" cy="12" r="7" fill={MAU.sao} />
    {net("M8 58q-6 14 6 26M20 60q-4 8 1 15", 3.5)}
  </>),
  read: g(<>
    <path d="M24 64c0-22 52-22 52 0z" fill={VUA} />
    {dau(50, 28, 22)}
    <path d="M6 54q24-8 44 6 20-14 44-6v36q-24-8-44 4-20-12-44-4z" fill={MAU.nen} />
    {net("M50 60v34", 4)}
    {net("M15 65q12-3 25 3M15 76q12-3 25 3M85 65q-12-3-25 3M85 76q-12-3-25 3", 2.5)}
    <circle cx="8" cy="76" r="6" fill={DA} /><circle cx="92" cy="76" r="6" fill={DA} />
  </>),
  draw: g(<>
    <path d="M6 12h66v72H6z" fill={MAU.nen} />
    <circle cx="23" cy="30" r="8" fill={MAU.sao} />
    <path d="M20 68V52l15-13 15 13v16z" fill={MAU.qua} />
    {net("M12 68h50", 4, MAU.la)}
    <path d="M55 68l5-16 27-30 11 10-27 30z" fill={MAU.sao} />
    <path d="M55 68l5-16 11 10z" fill={DA} />
    <path d="M87 22l11 10-6 7-11-10z" fill={MAU.qua} />
    <path d="M72 58c14-4 20 6 18 16v20H72V80c-10-2-12-16 0-22z" fill={DA} />
  </>),

  /* ── Thời tiết ── */
  sunny: g(<>
    {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} d="M44 17L50 3l6 14z" fill={MAU.sao} transform={`rotate(${a} 50 50)`} />)}
    <circle cx="50" cy="50" r="28" fill={MAU.sao} />
    {net("M36 45q5-7 10 0M54 45q5-7 10 0M37 58q13 13 26 0", 3.5)}
  </>),
  rainy: g(<>
    {may("M22 52C4 52 2 28 22 28 22 6 54 0 62 20c14-10 34 2 28 18 14 4 8 16-4 14z", VUA)}
    {giot(22, 56)}{giot(48, 61)}{giot(74, 56)}{giot(34, 74)}{giot(62, 75)}
  </>),
  cloudy: g(<>
    {may("M46 46C32 46 32 26 48 26 50 6 80 8 80 28c18-2 20 18 6 18z", VUA)}
    {may("M20 82C0 82 0 56 20 56 20 30 54 28 60 50c18-10 36 8 26 22-4 8-10 10-16 10z", MAU.nen)}
    {net("M24 70h14M50 72h22", 3, NHAT)}
  </>),
  windy: g(<>
    {net("M4 30h40c14 0 14-18 2-18-6 0-9 4-8 8M4 48h70c18 0 18-24 3-24-7 0-10 5-9 10M4 66h48c16 0 16 22 2 22-7 0-9-5-8-9", 5.5)}
    <path d="M70 66c8-14 22-12 26-8-6 12-16 16-26 8z" fill={MAU.la} />
    <path d="M10 84c2-12 14-16 22-12-2 10-12 18-22 12z" fill={MAU.sao} />
    <path d="M62 8c8-8 18-6 22-2-6 10-16 10-22 2z" fill={MAU.qua} />
  </>),
  hot: g(<>
    <circle cx="80" cy="20" r="13" fill={MAU.sao} />
    {net("M80 2v2M60 20h2M66 6l2 2M94 6l-2 2M96 34l-2-2M80 36v4", 4, MAU.qua)}
    <circle cx="42" cy="56" r="34" fill={MAU.qua} />
    <path d="M9 50C10 26 30 16 46 22 40 34 24 44 9 50z" fill={MAU.dat} />
    {net("M24 50l10 5-10 5M62 50l-10 5 10 5", 4, MAU.nen)}
    <path d="M28 70h30c-2 14-28 14-30 0z" fill={M} />
    <path d="M36 74h14v10c0 10-14 10-14 0z" fill={DA} />
    {giot(84, 46)}{giot(88, 70)}
  </>),
  cold: g(<>
    <circle cx="50" cy="52" r="30" fill="#DDF0F7" />
    <path d="M20 42C20 2 80 2 80 42z" fill={MAU.la} />
    <path d="M17 34h66v12H17z" fill={MAU.nen} />
    <circle cx="50" cy="10" r="7" fill={MAU.nen} />
    {cham(39, 56, 3)}{cham(61, 56, 3)}
    {net("M38 68l6-4 6 4 6-4 6 4", 3)}
    <path d="M22 76q28 12 56 0l4 12q-32 14-64 0z" fill={MAU.qua} />
    <path d="M60 85l16-4 4 17H66z" fill={MAU.qua} />
    {net("M10 56l-6 6 6 6-6 6M90 56l6 6-6 6 6 6", 3.5)}
    {net("M10 10v16M3 14l14 8M17 14L3 22M90 10v16M83 14l14 8M97 14l-14 8", 3)}
  </>),

  /* ── Nơi trong trường ── */
  classroom: g(<>
    <rect x="8" y="6" width="84" height="44" rx="3" fill={MAU.dat} />
    <path d="M14 12h72v32H14z" fill={MAU.la} />
    {net("M22 36l8-18 8 18M25 30h10M46 18v18M46 18c10 0 10 9 0 9 12 0 12 9 0 9M76 21c-8-7-17 0-15 8s9 10 15 5", 3, MAU.nen)}
    {[24, 50, 76].map((x) => (
      <g key={x}>
        <circle cx={x} cy="66" r="9" fill={MAU.dat} />
        <path d={`M${x - 11} 90v-6c0-12 22-12 22 0v6z`} fill={x === 50 ? MAU.qua : MAU.sao} />
      </g>
    ))}
    <path d="M6 84h88v10H6z" fill={DA} />
  </>),
  library: g(<>
    <rect x="6" y="4" width="88" height="92" rx="3" fill={MAU.dat} />
    {[10, 39, 68].map((y, hang) => (
      <g key={y}>
        <path d={`M12 ${y}h76v23H12z`} fill={DA} stroke="none" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <path key={i} d={`M${13 + i * 10.6} ${y + 23}v-${[20, 16, 19, 14, 21, 17, 19][(i + hang * 2) % 7]}h9v${[20, 16, 19, 14, 21, 17, 19][(i + hang * 2) % 7]}z`}
            fill={[MAU.qua, MAU.la, MAU.sao, VUA][(i + hang) % 4]} strokeWidth="2.5" />
        ))}
      </g>
    ))}
  </>),
  "computer-room": g(<>
    {[4, 52].map((x) => (
      <g key={x}>
        <rect x={x} y="16" width="44" height="34" rx="4" fill={M} />
        <path d={`M${x + 6} 22h32v22H${x + 6}z`} fill="#DDF0F7" strokeWidth="2" />
        <path d={`M${x + 12} 28l12 9-6 1-3 5z`} fill={MAU.qua} strokeWidth="2" />
        {net(`M${x + 22} 50v10M${x + 13} 60h18`, 5)}
        <path d={`M${x + 6} 63h32l4 9H${x + 2}z`} fill={NHAT} strokeWidth="3" />
      </g>
    ))}
    <path d="M2 74h96v8H2z" fill={MAU.dat} />
    {net("M10 82v12M90 82v12M50 82v12", 6)}
  </>),
  playground: g(<>
    <path d="M2 86h96v10H2z" fill={MAU.sao} />
    {net("M14 88V28M32 88V28M14 42h18M14 56h18M14 70h18", 5)}
    <path d="M32 26c24 4 28 52 52 52h12v12H84C52 90 52 42 32 42z" fill={MAU.qua} />
    <path d="M10 26h24v16H10z" fill={MAU.la} />
    {net("M12 26V14h20", 4)}
    <circle cx="74" cy="22" r="12" fill={MAU.la} />
    {chi("M74 32v18", MAU.dat, 4)}
  </>),
  school: g(<>
    {net("M50 24V4", 4)}
    <path d="M52 4h22l-6 7 6 7H52z" fill={MAU.qua} />
    <path d="M6 48h88v44H6z" fill={MAU.sao} />
    <path d="M2 50l8-14h80l8 14z" fill={MAU.dat} />
    <path d="M30 92V42l20-20 20 20v50z" fill={MAU.nen} />
    <circle cx="50" cy="44" r="10" fill={MAU.nen} />
    {net("M50 38v6h5", 3)}
    <path d="M40 92V66h20v26zM50 66v26" fill={MAU.la} />
    <path d="M12 58h11v12H12zM12 76h11v10H12zM77 58h11v12H77zM77 76h11v10H77z" fill="#DDF0F7" strokeWidth="3" />
    {net("M2 93h96", 4)}
  </>),

  /* ── Trò chơi giờ ra chơi ── */
  chess: g(<>
    <path d="M20 62h60l18 32H2z" fill={MAU.nen} />
    <path d="M20 62h15l-3 10H14zM50 62h15l3 10H50zM32 72h18v10H28zM68 72h18l6 10H72zM8 82h20l-4 12H2zM50 82h22l4 12H50z" fill={MAU.dat} stroke="none" />
    <path d="M20 62h60l18 32H2z" fill="none" />
    <path d="M18 76c0-10 6-18 7-24h-4v-6c-8-12 0-22 9-22s17 10 9 22v6h-4c1 6 7 14 7 24z" fill={M} />
    <path d="M56 78c0-16 8-22 10-30l-14 4-4-10 16-18 2-12 8 8c20 4 16 34 6 58z" fill={MAU.sao} />
    {cham(68, 26, 3)}
  </>),
  football: g(<>
    <path d="M40 8h56v60H40z" fill={MAU.nen} />
    {net("M54 8v60M68 8v60M82 8v60M40 23h56M40 38h56M40 53h56", 1.8)}
    {net("M38 70V8h60v62", 6)}
    <path d="M2 82h96v14H2z" fill={MAU.la} />
    {bong(58, 64, 22)}
    {net("M6 46h18M2 60h20M8 74h16", 4)}
  </>),
  badminton: g(<>
    {vot(-32)}
    <path d="M62 62L52 34q22-14 44 0L86 62z" fill={MAU.nen} />
    {net("M62 34l8 26M76 30v30M88 34l-8 26M57 46q17-6 34 0", 2.5)}
    <path d="M62 62h24c2 22-26 22-24 0z" fill={MAU.sao} />
    {net("M62 62h24", 6, MAU.qua)}
  </>),
  skipping: g(<>
    {net("M16 58C-8-18 108-18 84 58", 5, MAU.qua)}
    {chi("M44 62l-6 20", DA)}{chi("M56 62l6 20", DA)}
    {chi("M42 46L18 58")}{chi("M58 46l24 12")}
    <path d="M40 40h20l8 28H32z" fill={MAU.la} />
    {dau(50, 28, 15)}
    {net("M16 56v8M84 56v8", 8, MAU.sao)}
    {net("M14 92q36 8 72 0", 5, MAU.qua)}
  </>),
  "hide-and-seek": g(<>
    <path d="M10 94c6-12 6-30 4-52h28c-2 22-2 40 4 52z" fill={MAU.dat} />
    <circle cx="28" cy="26" r="24" fill={MAU.la} />
    {dau(44, 60, 14)}
    <path d="M26 46h12c-2 18-1 34 4 46H26z" fill={MAU.dat} stroke="none" />
    {net("M38 46c-2 18-1 36 6 48")}
    <circle cx="40" cy="70" r="4.5" fill={DA} />
    <g transform="translate(15 14) scale(0.85)">
      <path d="M54 96V84c0-18 42-18 42 0v12z" fill={MAU.qua} />
      <circle cx="75" cy="52" r="22" fill={DA} />
      <path d="M53 52c0-32 44-32 44 0-12-2-20-8-24-15-4 8-10 13-20 15z" fill={M} />
      <path d="M54 80V56c0-6 6-6 6 0 0-8 6-8 6 0 0-7 7-7 7 0v14q-2 12-19 10z" fill={DA} />
      <path d="M96 80V56c0-6-6-6-6 0 0-8-6-8-6 0 0-7-7-7-7 0v14q2 12 19 10z" fill={DA} />
      {net("M70 80q5 3 10 0", 2.5)}
    </g>
    {net("M2 95h96", 4)}
  </>),
};
