import type { ReactNode } from "react";
import { MAU } from "../Ve";

/** Tranh từ vựng, vẽ trong khung 0 0 100 100. Mã ở noi-dung/tranh-anh.ts */

/** Màu thêm ngoài bảng Ve: tên màu, da, lông vật cần đúng màu thật */
const M = {
  ...MAU,
  trang: "#FFFFFF", den: "#22252B", xam: "#AEB9C4", xamNhat: "#D9E0E6", xanh: "#3FA9E0", xanhLa: "#3AA655",
  vang: "#FFD93D", hong: "#F5A3B5", hongNhat: "#FBD0D9", da: "#F7CBA0", nau: "#B9793F", kem: "#F8E3BC", tim: "#8E6CC0", cam: "#F28C28",
};

/** Cùng một kiểu nét: viền mực, đầu nét tròn. Mặc định không tô. */
const G = (con: ReactNode) => <g fill="none" stroke={M.muc} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">{con}</g>;
const cham = (x: number, y: number, r = 2.8, mau: string = M.muc) => <circle cx={x} cy={y} r={r} fill={mau} stroke="none" />;
const mat = (x1: number, x2: number, y: number, r = 3) => <>{cham(x1, y, r)}{cham(x2, y, r)}</>;
const ma2 = (x1: number, x2: number, y: number) => <>{cham(x1, y, 4, M.hong)}{cham(x2, y, 4, M.hong)}</>;

/* ---------- Màu: mảng sơn ---------- */
const son = (mau: string, nenSau?: boolean) => G(<>
  {nenSau && <rect x="3" y="3" width="94" height="94" rx="16" fill="#BDBDBD" stroke="none" />}
  <path d="M28 18C38 6 52 20 62 13s27-1 22 16c-4 12 11 16 8 30s-18 8-22 17-4 18-14 17-6-14-16-13-27 6-30-7 9-16 6-26-6-23 12-29z" fill={mau} />
  <circle cx="88" cy="86" r="6" fill={mau} />
  <circle cx="11" cy="88" r="4" fill={mau} />
  <path d="M27 40c1-8 6-13 13-15" stroke={mau === M.trang ? M.xamNhat : M.trang} strokeWidth="5" />
</>);

/* ---------- Số: chữ số to và đúng số chấm (hàng 5 chấm, mỗi chục một màu) ---------- */
function so(n: number) {
  const nhieu = n > 10;
  const hang = Math.ceil(n / 5);
  const r = nhieu ? 4.6 : 6.5;
  const buocX = nhieu ? 13 : 17;
  const chamDem = Array.from({ length: n }, (_, i) => {
    const h = Math.floor(i / 5);
    const trongHang = Math.min(5, n - h * 5);
    const x = 50 + (i % 5 - (trongHang - 1) / 2) * buocX;
    const y = nhieu ? 57 + h * 11 + (h >= 2 ? 2 : 0) - (hang === 3 ? -4 : 0) : (hang === 1 ? 79 : 70 + h * 17);
    return <circle key={i} cx={x} cy={y} r={r} fill={i < 10 ? M.qua : M.xanh} stroke={M.muc} strokeWidth="1.6" />;
  });
  return <>
    <text x="50" y={nhieu ? 43 : 52} textAnchor="middle" fontSize={nhieu ? 50 : 62} fontWeight="800" fontFamily="Arial, sans-serif" fill={M.muc}>{n}</text>
    {chamDem}
  </>;
}

/* ---------- Người ---------- */
const vai = (mau: string) => <path d="M16 97c2-20 14-27 34-27s32 7 34 27z" fill={mau} />;
const mieng = (y: number) => <path d={`M42 ${y}c4 6 12 6 16 0`} />;
const tai = (x1: number, x2: number, y: number) => <><circle cx={x1} cy={y} r="6" fill={M.da} /><circle cx={x2} cy={y} r="6" fill={M.da} /></>;
const kinh = (y: number) => <><circle cx="39" cy={y} r="8.5" fill={M.trang} fillOpacity="0.55" /><circle cx="61" cy={y} r="8.5" fill={M.trang} fillOpacity="0.55" /><path d={`M47.5 ${y}h5`} /></>;

/** Bạn nhỏ cả người, dùng cho chào, tạm biệt, hai người bạn. Gốc toạ độ ở giữa đỉnh đầu. */
const ban = (x: number, y: number, ao: string, gai: boolean, tay: "trai" | "phai" | "khong") => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-6 56v14M6 56v14" strokeWidth="6" />
    {tay !== "trai" && <path d="M-9 37l-9 13" />}
    {tay !== "phai" && <path d="M9 37l9 13" />}
    {tay === "trai" && <><path d="M-9 37L-20 22" /><circle cx="-21" cy="19" r="5" fill={M.da} /></>}
    {tay === "phai" && <><path d="M9 37L20 22" /><circle cx="21" cy="19" r="5" fill={M.da} /></>}
    <path d="M-12 59l4-27h16l4 27z" fill={ao} />
    {gai && <><circle cx="-16" cy="18" r="7" fill={M.dat} /><circle cx="16" cy="18" r="7" fill={M.dat} /></>}
    <circle cx="0" cy="17" r="16" fill={M.da} />
    <path d="M-16 16C-17-6 17-6 16 16C8 14 3 10 1 6C-3 12-9 15-16 16z" fill={gai ? M.dat : M.den} />
    {mat(-6, 6, 19, 2.4)}
    <path d="M-6 25c3 5 9 5 12 0" />
  </g>
);

const NGUOI: Record<string, ReactNode> = {
  hello: G(<>
    <path d="M4 92h92" />
    {ban(27, 22, M.qua, true, "phai")}
    {ban(73, 22, M.xanh, false, "trai")}
    <path d="M42 15l-3-9M50 14V4M58 15l3-9" stroke={M.cam} strokeWidth="4" />
  </>),
  goodbye: G(<>
    <path d="M4 92h92" />
    <path d="M6 92V24h28v68" fill={M.nau} />
    <circle cx="28" cy="59" r="2.6" fill={M.vang} />
    <rect x="47" y="51" width="18" height="28" rx="8" fill={M.xanhLa} />
    {ban(68, 22, M.vang, false, "phai")}
    <path d="M62 56l6 19" stroke={M.xanhLa} strokeWidth="5" />
    <path d="M94 33c4 5 4 11 0 16M84 29l-2-7" stroke={M.cam} />
  </>),
  mum: G(<>
    <path d="M20 76C8 56 14 8 50 8s42 48 30 68c-8 4-16 2-18-4H38c-2 6-10 8-18 4z" fill={M.dat} />
    {vai(M.qua)}
    <ellipse cx="50" cy="44" rx="23" ry="27" fill={M.da} />
    <path d="M27 40C27 16 42 16 50 17c14 0 24 8 23 25C62 39 54 31 52 24C47 34 38 39 27 40z" fill={M.dat} />
    {mat(40, 60, 45)}
    <path d="M35 40l8-2M65 40l-8-2" strokeWidth="2" />
    <path d="M40 57c5 7 15 7 20 0z" fill={M.qua} />
    {ma2(34, 66, 54)}
    <circle cx="26" cy="57" r="4" fill={M.vang} /><circle cx="74" cy="57" r="4" fill={M.vang} />
    <path d="M36 74c6 12 22 12 28 0" stroke={M.vang} strokeWidth="4" />
  </>),
  dad: G(<>
    {vai(M.xanh)}
    <path d="M39 71l11 8 11-8" fill={M.trang} />
    <path d="M46 79h8l4 18H42z" fill={M.qua} />
    {tai(26, 74, 45)}
    <path d="M27 40c0-20 7-27 23-27s23 7 23 27v8c0 17-10 25-23 25s-23-8-23-25z" fill={M.da} />
    <path d="M26 44C20 18 34 7 52 9c18-1 27 13 22 35l-6-16c-12 3-26 1-32-4l-5 7z" fill={M.den} />
    {mat(40, 60, 43)}
    <path d="M34 36h11M55 36h11" strokeWidth="4" />
    <path d="M50 54c-4-5-13-3-15 4 7 1 12 0 15-4 3 4 8 5 15 4-2-7-11-9-15-4z" fill={M.den} />
    <path d="M42 64c4 4 12 4 16 0" />
  </>),
  brother: G(<>
    {vai(M.xanhLa)}
    <path d="M50 71v26" stroke={M.vang} strokeWidth="6" />
    {tai(23, 77, 48)}
    <circle cx="50" cy="45" r="27" fill={M.da} />
    <path d="M23 42C20 26 24 20 30 19l-2-9 12 6 6-12 8 11 12-7v12l11 1-4 8c5 5 5 9 4 13-10-2-18-8-22-15-8 9-20 14-32 15z" fill={M.cam} />
    {mat(40, 60, 49, 3.4)}
    {ma2(33, 67, 58)}
    <path d="M39 59c4 10 18 10 22 0z" fill={M.trang} />
  </>),
  sister: G(<>
    <circle cx="16" cy="55" r="12" fill={M.den} /><circle cx="84" cy="55" r="12" fill={M.den} />
    {vai(M.vang)}
    <circle cx="50" cy="45" r="27" fill={M.da} />
    <path d="M22 48C18 4 82 4 78 48L72 30H28z" fill={M.den} />
    <path d="M21 46L9 36v18zM21 46l11-9v17zM79 46l12-10v18zM79 46l-11-9v17z" fill={M.qua} />
    <circle cx="21" cy="46" r="4" fill={M.qua} /><circle cx="79" cy="46" r="4" fill={M.qua} />
    {mat(40, 60, 47, 3.4)}
    {ma2(33, 67, 56)}
    {mieng(58)}
  </>),
  baby: G(<>
    <path d="M22 92c0-22 12-28 28-28s28 6 28 28c-14 8-42 8-56 0z" fill={M.xanh} />
    {tai(18, 82, 42)}
    <circle cx="50" cy="40" r="31" fill={M.da} />
    <path d="M49 10c-9-9 8-12 9-4 1 5-6 5-6 1" />
    <path d="M32 38c3-4 8-4 11 0M57 38c3-4 8-4 11 0" />
    {ma2(30, 70, 49)}
    <ellipse cx="50" cy="57" rx="13" ry="9" fill={M.vang} />
    <circle cx="50" cy="60" r="7" fill={M.trang} />
    <circle cx="33" cy="80" r="7" fill={M.da} /><circle cx="67" cy="80" r="7" fill={M.da} />
  </>),
  grandma: G(<>
    <circle cx="50" cy="13" r="11" fill={M.xamNhat} />
    <path d="M22 62C14 32 26 14 50 14s36 18 28 48z" fill={M.xamNhat} />
    {vai(M.tim)}
    <path d="M32 72l18 20 18-20" fill={M.hongNhat} />
    <circle cx="50" cy="47" r="24" fill={M.da} />
    <path d="M26 45C25 26 40 22 50 30c10-8 25-4 24 15C64 43 55 38 50 30c-5 8-14 13-24 15z" fill={M.xamNhat} />
    {mat(39, 61, 49, 2.6)}
    {kinh(49)}
    {mat(39, 61, 49, 2.6)}
    <path d="M41 63c4 5 14 5 18 0" />
    <path d="M32 60l4 3M68 60l-4 3" strokeWidth="2" />
  </>),
  grandpa: G(<>
    {vai(M.dat)}
    <path d="M36 72l14 14 14-14" fill={M.trang} />
    {tai(24, 76, 48)}
    <ellipse cx="50" cy="43" rx="25" ry="31" fill={M.da} />
    <path d="M27 54c-12-2-13-26 0-30-1 8 2 12 5 14zM73 54c12-2 13-26 0-30 1 8-2 12-5 14z" fill={M.xamNhat} />
    <path d="M40 21c6-3 14-3 20 0M43 28h14" strokeWidth="2" />
    {kinh(44)}
    {mat(39, 61, 44, 2.6)}
    <path d="M50 54c-5-6-17-2-19 8 8 3 15 0 19-4 4 4 11 7 19 4-2-10-14-14-19-8z" fill={M.xamNhat} />
    <path d="M44 67c3 3 9 3 12 0" />
  </>),
  friend: G(<>
    <path d="M4 92h92" />
    <path d="M50 17c-6-12-24-4-14 6l14 11 14-11c10-10-8-18-14-6z" fill={M.qua} />
    {ban(31, 22, M.xanhLa, false, "khong")}
    {ban(69, 22, M.tim, true, "khong")}
    <path d="M40 60c6 7 14 7 20 0" strokeWidth="5" />
    <circle cx="50" cy="65" r="5" fill={M.da} />
  </>),
};

/* ---------- Con vật ---------- */
const CON_VAT: Record<string, ReactNode> = {
  cat: G(<>
    <path d="M72 88c20 2 24-22 14-30" stroke={M.muc} strokeWidth="13" />
    <path d="M72 88c20 2 24-22 14-30" stroke={M.cam} strokeWidth="7" />
    <path d="M28 93c-4-26 6-36 22-36s28 10 24 36z" fill={M.cam} />
    <path d="M43 93V78M57 93V78" />
    <path d="M20 36L18 5l23 15h18L82 5l-2 31z" fill={M.cam} />
    <ellipse cx="50" cy="40" rx="31" ry="25" fill={M.cam} />
    <path d="M50 16v10M40 18l2 8M60 18l-2 8" strokeWidth="4" />
    <ellipse cx="38" cy="38" rx="5" ry="6.5" fill={M.vang} /><ellipse cx="62" cy="38" rx="5" ry="6.5" fill={M.vang} />
    <path d="M38 34v8M62 34v8" />
    <path d="M46 47h8l-4 5z" fill={M.hong} />
    <path d="M50 52c0 5-7 6-9 2M50 52c0 5 7 6 9 2M30 48L6 44M30 54L8 60M70 48l24-4M70 54l22 6" strokeWidth="2.4" />
  </>),
  dog: G(<>
    <ellipse cx="50" cy="48" rx="29" ry="34" fill={M.kem} />
    <path d="M28 20C10 18 3 42 10 62c6 11 17 4 18-8zM72 20c18-2 25 22 18 42-6 11-17 4-18-8z" fill={M.nau} />
    <ellipse cx="63" cy="39" rx="11" ry="12" fill={M.nau} stroke="none" />
    {mat(38, 62, 41, 4)}
    <path d="M43 70c0 24 16 24 14 0z" fill={M.hong} />
    <path d="M50 72v12" strokeWidth="2" />
    <ellipse cx="50" cy="56" rx="9" ry="6.5" fill={M.den} />
    <path d="M50 62v6M36 66c5 7 12 6 14 2 2 4 9 5 14-2" />
  </>),
  bird: G(<>
    <path d="M24 56L4 70l24 2z" fill={M.xanh} />
    <path d="M42 74v12M58 74v12" />
    <path d="M20 58c0-16 14-22 26-22 0-14 10-22 22-22s18 10 18 22c0 26-16 40-36 40S20 70 20 58z" fill={M.xanh} />
    <path d="M58 72c14-4 22-14 24-24-10 4-24 10-24 24z" fill={M.kem} />
    <path d="M30 52c10-8 30-6 34 4-10 14-28 12-34-4z" fill="#2477B5" />
    <path d="M84 30l13 6-13 7z" fill={M.cam} />
    <circle cx="71" cy="30" r="5.5" fill={M.trang} />{cham(72, 30, 3)}
    <path d="M4 87h92" stroke={M.dat} strokeWidth="6" />
    <path d="M14 87c0-10 8-12 14-10-1 8-6 11-14 10z" fill={M.xanhLa} />
  </>),
  fish: G(<>
    <path d="M70 52l25-22c-6 14-6 30 0 44z" fill={M.qua} />
    <path d="M30 32c8-20 30-18 34-2zM36 72c4 16 18 16 24 0z" fill={M.qua} />
    <ellipse cx="42" cy="52" rx="34" ry="24" fill={M.cam} />
    <path d="M38 30c9 13 9 31 0 44" />
    <path d="M52 42c5 3 5 7 0 10M62 50c5 3 5 7 0 10M52 58c5 3 5 7 0 10" strokeWidth="2.2" />
    <circle cx="24" cy="46" r="7" fill={M.trang} />{cham(23, 46, 4)}
    <path d="M9 57c4 3 8 3 11 1" />
    <circle cx="12" cy="24" r="5" fill={M.troi} /><circle cx="21" cy="11" r="3.5" fill={M.troi} />
  </>),
  rabbit: G(<>
    <path d="M32 46C18 22 20 4 30 4s16 22 14 40zM68 46c14-24 12-42 2-42S54 26 56 44z" fill={M.trang} />
    <path d="M34 36c-6-12-8-24-4-25s9 13 8 24zM66 36c6-12 8-24 4-25s-9 13-8 24z" fill={M.hong} stroke="none" />
    <ellipse cx="50" cy="64" rx="31" ry="29" fill={M.trang} />
    {mat(38, 62, 58, 4)}
    {ma2(29, 71, 69)}
    <path d="M45 68h10l-5 6z" fill={M.hong} />
    <path d="M50 74v5M42 76c2 4 6 4 8 3 2 1 6 1 8-3" />
    <path d="M45 80h10v10H45zM50 80v10" fill={M.trang} />
    <path d="M34 72L12 68M34 77l-20 6M66 72l22-4M66 77l20 6" strokeWidth="2" />
  </>),
  duck: G(<>
    <path d="M12 62c-4-10-2-18 0-22 8 8 16 12 28 10 4-6 6-8 8-12-10-20 4-30 18-28s18 18 8 30c12 8 14 22 6 34-12 12-54 10-68-12z" fill={M.vang} />
    <path d="M78 23c10-2 18 2 17 7s-11 6-19 4z" fill={M.cam} />
    {cham(65, 22, 3.6)}
    <path d="M32 60c8 12 26 12 34-2-12-4-24-4-34 2z" fill={M.cam} />
    <path d="M3 76c8-6 15-6 23 0s15 6 24 0 15-6 24 0 15 6 23 0v18H3z" fill={M.xanh} />
  </>),
  cow: G(<>
    <path d="M32 22C22 18 20 10 24 4c2 8 8 10 16 11zM68 22c10-4 12-12 8-18-2 8-8 10-16 11z" fill={M.kem} />
    <path d="M27 33C14 24 4 28 3 36c6 9 17 10 25 6zM73 33c13-9 23-5 24 3-6 9-17 10-25 6z" fill={M.den} />
    <path d="M25 32c0-24 50-24 50 0l-4 38H29z" fill={M.trang} />
    <path d="M27 24c5-8 14-10 19-8 3 12-3 30-19 32z" fill={M.den} />
    <circle cx="38" cy="39" r="6" fill={M.trang} stroke="none" />
    {mat(38, 62, 40, 3.8)}
    <ellipse cx="50" cy="74" rx="31" ry="21" fill={M.hong} />
    <ellipse cx="38" cy="70" rx="4" ry="6" fill={M.muc} stroke="none" /><ellipse cx="62" cy="70" rx="4" ry="6" fill={M.muc} stroke="none" />
    <path d="M40 85c6 4 14 4 20 0" />
  </>),
  pig: G(<>
    <path d="M22 38L14 8c14 1 24 8 29 18zM78 38l8-30c-14 1-24 8-29 18z" fill={M.hong} />
    <circle cx="50" cy="55" r="38" fill={M.hong} />
    {mat(34, 66, 44, 4)}
    <ellipse cx="50" cy="64" rx="19" ry="14" fill={M.hongNhat} />
    <ellipse cx="43" cy="64" rx="3.6" ry="6" fill={M.muc} stroke="none" /><ellipse cx="57" cy="64" rx="3.6" ry="6" fill={M.muc} stroke="none" />
    <path d="M38 82c7 6 17 6 24 0" />
  </>),
  chicken: G(<>
    <path d="M40 76v16l-8 3M40 92l8 3M60 76v16l-8 3M60 92l8 3" stroke={M.cam} strokeWidth="4" />
    <path d="M62 17c-4-13 6-16 9-9 2-9 13-7 11 2 9-2 10 9 1 12z" fill={M.qua} />
    <path d="M14 26c12 4 18 14 30 18 6 0 12-6 16-14 6-16 28-14 28 6 0 10-4 14-4 22 0 16-14 24-34 24-24 0-36-16-36-56z" fill={M.trang} />
    <path d="M30 56c6 16 28 16 34 0-10-4-24-4-34 0z" fill={M.kem} />
    <path d="M87 30l12 6-12 6z" fill={M.cam} />
    <path d="M83 45c6 8 4 14-2 13s-4-9 2-13z" fill={M.qua} />
    {cham(76, 32, 3.6)}
  </>),
  horse: G(<>
    <path d="M42 15C24 14 10 34 14 62c2 14-4 24-8 30h30z" fill={M.den} />
    <path d="M28 96c-2-28 2-60 18-72l2-20 14 16c14 6 24 30 33 44 4 10-4 18-14 16L60 68c-4 8-2 20 4 28z" fill={M.nau} />
    <path d="M59 19L68 6l2 19" fill={M.nau} />
    <path d="M45 23c6-8 14-6 18 2-6 2-8 8-8 14-6-4-10-8-10-16z" fill={M.den} />
    {cham(63, 40, 4)}
    <path d="M76 62c4 8 8 14 16 14" />
    {cham(87, 66, 3)}
  </>),
  sheep: G(<>
    <path d="M30 72v20M42 76v17M60 76v17M70 70v22" stroke={M.den} strokeWidth="6" />
    <path d="M16 56c-12-6-7-24 6-22-2-14 16-20 24-10 6-12 26-10 28 3 14-2 22 14 12 23 9 9 0 25-14 21-3 12-22 14-28 4-8 10-25 7-25-5-12 2-16-10-3-14z" fill={M.trang} />
    <path d="M64 40c-10-4-14 4-8 10zM88 40c9-4 13 3 7 10z" fill={M.den} />
    <ellipse cx="76" cy="52" rx="15" ry="19" fill="#4A4F5A" />
    <circle cx="70" cy="48" r="3.6" fill={M.trang} stroke="none" /><circle cx="82" cy="48" r="3.6" fill={M.trang} stroke="none" />
    {mat(70, 82, 48.5, 2)}
    <path d="M71 62c3 3 7 3 10 0" stroke={M.trang} strokeWidth="2.4" />
    <path d="M64 36c0-10 8-10 12-6 4-6 14-2 12 7-6-3-18-4-24-1z" fill={M.trang} />
  </>),
  goat: G(<>
    <path d="M22 70v24M34 72v22M52 72v22M63 68v26" stroke={M.muc} strokeWidth="8" />
    <path d="M22 70v22M34 72v20M52 72v20M63 68v24" stroke={M.xam} strokeWidth="3" />
    <path d="M16 54L6 40l18 6z" fill={M.xam} />
    <path d="M14 58c0-12 10-14 24-14h16l8-18h20l-4 30c-4 16-14 20-30 20H30c-10 0-16-6-16-18z" fill={M.xam} />
    <path d="M71 26C68 8 54 2 40 8c14 2 20 8 22 20zM79 25c0-16-8-23-18-23 8 7 10 12 10 23z" fill={M.dat} />
    <path d="M62 25h18c10 6 18 14 17 22-2 7-12 7-19 2L62 40z" fill={M.xam} />
    <path d="M65 30c-10-2-16 2-18 9 8 2 14 0 20-4z" fill={M.xamNhat} />
    <path d="M78 50c-1 12 1 18 5 24 4-8 8-14 8-22z" fill={M.trang} />
    {cham(77, 34, 3.6)}{cham(92, 45, 2)}
  </>),
  elephant: G(<>
    <path d="M32 24C6 8-1 42 8 60c8 12 22 8 27-4zM68 24c26-16 33 18 24 36-8 12-22 8-27-4z" fill={M.xam} />
    <path d="M13 34c2-10 12-8 16 0v18c-8 8-18-4-16-18zM87 34c-2-10-12-8-16 0v18c8 8 18-4 16-18z" fill={M.hongNhat} stroke="none" />
    <path d="M29 36c0-36 42-36 42 0 0 16-10 18-10 30 0 8 2 14 8 14 4 0 5-4 4-8l10-2c6 16-4 26-16 26-14 0-18-14-18-30 0-12-20-14-20-30z" fill={M.xam} />
    <path d="M38 55c-3 10-9 14-15 13 6-4 7-9 7-16M63 56c2 8 6 11 12 11-4-4-5-8-5-13" fill={M.trang} />
    {mat(40, 60, 36, 3.6)}
    <path d="M50 66h9M50 76h9" strokeWidth="2" />
  </>),
  monkey: G(<>
    <circle cx="17" cy="46" r="15" fill={M.dat} /><circle cx="83" cy="46" r="15" fill={M.dat} />
    <circle cx="16" cy="46" r="7" fill={M.kem} /><circle cx="84" cy="46" r="7" fill={M.kem} />
    <path d="M50 12c-4-8 4-10 8-6" />
    <circle cx="50" cy="50" r="37" fill={M.dat} />
    <path d="M50 34c8-14 29-8 27 10 0 6-4 9-5 14 2 16-8 26-22 26s-24-10-22-26c-1-5-5-8-5-14-2-18 19-24 27-10z" fill={M.kem} />
    {mat(39, 61, 45, 4)}
    {mat(46, 54, 58, 2)}
    <path d="M34 66c6 16 26 16 32 0z" fill={M.qua} />
  </>),
};

/* ---------- Đồ dùng học tập ---------- */
const HOC_TAP: Record<string, ReactNode> = {
  book: G(<>
    <path d="M22 84h62v10H26c-8 0-10-12-4-10z" fill={M.trang} />
    <path d="M32 89h48" strokeWidth="1.6" />
    <path d="M18 14c0-5 3-8 8-8h58v78H26c-5 0-8 2-8 5z" fill={M.qua} />
    <path d="M29 6v78" />
    <rect x="39" y="18" width="35" height="24" rx="4" fill={M.kem} />
    <path d="M45 26h23M49 34h15" />
    <circle cx="56" cy="63" r="11" fill={M.vang} />
  </>),
  pen: G(<g transform="rotate(-45 50 50)">
    <path d="M22 40L8 46v8l14 6z" fill={M.xamNhat} />
    <path d="M8 50h11" />{cham(6, 50, 3)}
    <rect x="21" y="39" width="17" height="22" fill={M.den} />
    <rect x="38" y="39" width="22" height="22" fill={M.xanh} />
    <rect x="60" y="36" width="40" height="28" rx="11" fill="#2168B0" />
    <path d="M66 36v-8h28c4 0 4 8 0 8z" fill={M.xamNhat} />
    <path d="M67 36v28" stroke={M.vang} strokeWidth="5" />
  </g>),
  pencil: G(<g transform="rotate(-45 50 50)">
    <path d="M24 38L-2 50l26 12z" fill={M.kem} />
    <path d="M7 46L-2 50l9 4z" fill={M.den} />
    <rect x="24" y="38" width="56" height="24" fill={M.vang} />
    <path d="M24 46h56M24 54h56" strokeWidth="2" />
    <rect x="80" y="38" width="9" height="24" fill={M.xam} />
    <path d="M89 38h6c8 0 8 24 0 24h-6z" fill={M.hong} />
  </g>),
  ruler: G(<g transform="rotate(-28 50 50)">
    <rect x="-3" y="34" width="106" height="32" rx="4" fill="#8FD3B6" />
    <path d="M5 34v15M13 34v8M21 34v8M29 34v15M37 34v8M45 34v8M53 34v15M61 34v8M69 34v8M77 34v15M85 34v8M93 34v8" strokeWidth="2.4" />
    <circle cx="88" cy="57" r="4" fill={M.trang} />
  </g>),
  bag: G(<>
    <path d="M36 22c0-22 28-22 28 0" strokeWidth="6" />
    <path d="M24 42C8 46 8 82 22 86M76 42c16 4 16 40 2 44" strokeWidth="7" />
    <path d="M20 44c0-36 60-36 60 0v40c0 7-4 10-10 10H30c-6 0-10-3-10-10z" fill={M.qua} />
    <path d="M20 46c14 12 46 12 60 0" />
    <rect x="29" y="62" width="42" height="24" rx="7" fill={M.vang} />
    <path d="M29 70h42M50 70v7" />
  </>),
  rubber: G(<g transform="rotate(-20 50 45)">
    <path d="M10 34l10-12h72L82 34z" fill={M.hongNhat} />
    <path d="M82 34l10-12v30L82 66z" fill="#D96C85" />
    <rect x="10" y="34" width="72" height="32" fill={M.hong} />
    <path d="M44 34h38v32H44z" fill={M.xanh} />
    <path d="M44 34l10-12h38L82 34z" fill="#8FCBEA" />
    <path d="M55 50h17" stroke={M.trang} strokeWidth="5" />
    <path d="M8 80l8-3M22 90l6 2M32 79l4 5M46 89l8-4" stroke="#D96C85" strokeWidth="5" />
  </g>),
  desk: G(<>
    <path d="M14 42v50M86 42v50" stroke={M.muc} strokeWidth="10" />
    <path d="M14 42v48M86 42v48" stroke={M.nau} strokeWidth="5" />
    <path d="M17 42h66v20H17z" fill={M.kem} />
    <rect x="30" y="46" width="40" height="12" fill={M.nau} />
    <path d="M45 52h10" />
    <rect x="4" y="32" width="92" height="11" rx="3" fill={M.nau} />
    <path d="M18 32l4-10h28l-2 10z" fill={M.xanh} />
    <path d="M62 32l20-17 5 6-19 11z" fill={M.vang} />
  </>),
  chair: G(<>
    <path d="M30 62v32M70 62v32M38 62v22M62 62v22" stroke={M.muc} strokeWidth="8" />
    <path d="M30 62v30M70 62v30M38 62v20M62 62v20" stroke={M.nau} strokeWidth="3" />
    <path d="M30 56V8M70 56V8" stroke={M.muc} strokeWidth="10" />
    <path d="M30 54V9M70 54V9" stroke={M.nau} strokeWidth="5" />
    <rect x="28" y="9" width="44" height="15" rx="4" fill={M.cam} />
    <rect x="28" y="30" width="44" height="10" rx="3" fill={M.cam} />
    <path d="M25 50h50l7 14H18z" fill={M.cam} />
    <path d="M18 64h64v6H18z" fill={M.nau} />
  </>),
  board: G(<>
    <path d="M22 72L14 96M78 72l8 24" strokeWidth="5" />
    <rect x="3" y="8" width="94" height="68" rx="5" fill={M.nau} />
    <rect x="10" y="15" width="80" height="54" fill={M.la} />
    <path d="M19 46l8-20 8 20M22 39h10M43 26v20M43 26c13 0 13 10 0 10 15 0 15 10 0 10M81 29c-13-9-21 14-6 17 2 0 5-1 6-2" stroke={M.trang} strokeWidth="3.5" />
    <path d="M20 57h46" stroke={M.trang} strokeWidth="2.4" />
    <rect x="62" y="71" width="18" height="7" rx="2" fill={M.trang} />
  </>),
  notebook: G(<>
    <rect x="14" y="14" width="72" height="82" rx="5" fill={M.xanhLa} />
    <rect x="19" y="14" width="62" height="77" fill={M.trang} />
    <path d="M27 34h46M27 47h46M27 60h46M27 73h46" stroke={M.xanh} strokeWidth="2.6" />
    <path d="M34 20v68" stroke={M.qua} strokeWidth="2" />
    {[24, 37, 50, 63, 76].map((x) => <path key={x} d={`M${x} 22c-6-2-6-19 1-18 4 1 4 6 2 8`} />)}
  </>),
};

/* ---------- Đồ chơi ---------- */
const DO_CHOI: Record<string, ReactNode> = {
  ball: G(<>
    <ellipse cx="50" cy="93" rx="30" ry="4" fill={M.xamNhat} stroke="none" />
    <circle cx="50" cy="48" r="40" fill={M.trang} />
    <path d="M50 20C28 14 14 30 11 40c-2 16 4 32 15 40-4-24 4-48 24-60z" fill={M.qua} />
    <path d="M50 20c22-6 36 10 39 20 2 16-4 32-15 40 4-24-4-48-24-60z" fill={M.xanh} />
    <path d="M50 20c-16 20-16 52-4 68h8c12-16 12-48-4-68z" fill={M.vang} />
    <circle cx="50" cy="19" r="8" fill={M.trang} />
  </>),
  doll: G(<>
    <path d="M42 80v13M58 80v13" stroke={M.da} strokeWidth="7" />
    <path d="M36 95h9M55 95h9" strokeWidth="6" />
    <path d="M37 58L19 70M63 58l18 12" stroke={M.da} strokeWidth="8" />
    <path d="M38 52h24l16 32H22z" fill={M.hong} />
    <circle cx="50" cy="66" r="2.6" fill={M.trang} /><circle cx="50" cy="75" r="2.6" fill={M.trang} />
    <path d="M28 46C10 52 12 26 26 24 24 0 76 0 74 24c14 2 16 28-2 22z" fill={M.cam} />
    <circle cx="50" cy="34" r="20" fill={M.kem} />
    <path d="M30 29c4-20 36-20 40 0-8-2-14-4-20-9-6 5-12 8-20 9z" fill={M.cam} />
    <circle cx="42" cy="35" r="3.6" fill={M.muc} /><circle cx="58" cy="35" r="3.6" fill={M.muc} />
    <path d="M46 45c2 3 6 3 8 0" />
    {ma2(37, 63, 43)}
    <path d="M50 10l-14-7v13zM50 10l14-7v13z" fill={M.qua} />
  </>),
  car: G(<>
    <path d="M4 68V52c0-4 3-6 8-7l12-2 10-18c2-3 4-4 8-4h20c4 0 6 1 9 4l13 18c10 1 13 5 13 11v14c0 3-2 4-5 4H9c-3 0-5-1-5-4z" fill={M.qua} />
    <path d="M32 43l8-14h11v14zM58 29h10l10 14H58z" fill={M.troi} />
    <path d="M54 46v24M60 52h7" />
    <circle cx="92" cy="56" r="3.5" fill={M.vang} />
    <circle cx="26" cy="72" r="13" fill={M.den} /><circle cx="74" cy="72" r="13" fill={M.den} />
    <circle cx="26" cy="72" r="5" fill={M.xamNhat} /><circle cx="74" cy="72" r="5" fill={M.xamNhat} />
  </>),
  kite: G(<>
    <path d="M42 66c-4 12 20 8 16 18s16 14 34 4" />
    <path d="M42 3L76 30 42 66 10 30z" fill={M.vang} />
    <path d="M42 3L76 30H42zM42 66L10 30h32z" fill={M.qua} />
    <path d="M42 3v63M10 30h66" />
    <path d="M51 75l-10-4 2 12zM51 75l10-6 1 12zM72 90l-7-9-5 11zM72 90l10-7-1 13z" fill={M.xanh} />
  </>),
  robot: G(<>
    <path d="M50 16V7" />
    <circle cx="50" cy="6" r="4.5" fill={M.qua} />
    <path d="M27 58L15 66v12M73 58l12 8v12" stroke={M.muc} strokeWidth="9" />
    <path d="M27 58L15 66v12M73 58l12 8v12" stroke={M.xam} strokeWidth="4" />
    <path d="M39 80v12M61 80v12" strokeWidth="10" />
    <path d="M32 96h13M55 96h13" strokeWidth="6" />
    <rect x="17" y="28" width="7" height="13" fill={M.cam} /><rect x="76" y="28" width="7" height="13" fill={M.cam} />
    <rect x="24" y="16" width="52" height="36" rx="6" fill={M.xam} />
    <circle cx="38" cy="30" r="7" fill={M.vang} /><circle cx="62" cy="30" r="7" fill={M.vang} />
    {mat(38, 62, 30)}
    <path d="M37 43h26M45 40v6M55 40v6" strokeWidth="2.4" />
    <rect x="28" y="54" width="44" height="27" rx="4" fill={M.xanh} />
    <rect x="36" y="60" width="28" height="10" fill={M.trang} />
    {cham(40, 75, 3, M.qua)}{cham(50, 75, 3, M.vang)}{cham(60, 75, 3, M.xanhLa)}
  </>),
  teddy: G(<>
    <circle cx="29" cy="13" r="11" fill={M.nau} /><circle cx="71" cy="13" r="11" fill={M.nau} />
    {cham(29, 13, 5, M.kem)}{cham(71, 13, 5, M.kem)}
    <ellipse cx="22" cy="63" rx="9" ry="17" fill={M.nau} transform="rotate(35 22 63)" />
    <ellipse cx="78" cy="63" rx="9" ry="17" fill={M.nau} transform="rotate(-35 78 63)" />
    <ellipse cx="50" cy="68" rx="24" ry="24" fill={M.nau} />
    <ellipse cx="50" cy="71" rx="13" ry="15" fill={M.kem} />
    <circle cx="26" cy="85" r="13" fill={M.nau} /><circle cx="74" cy="85" r="13" fill={M.nau} />
    <circle cx="26" cy="85" r="6" fill={M.kem} /><circle cx="74" cy="85" r="6" fill={M.kem} />
    <circle cx="50" cy="31" r="25" fill={M.nau} />
    <ellipse cx="50" cy="40" rx="12" ry="10" fill={M.kem} />
    {mat(39, 61, 27, 3.4)}
    <ellipse cx="50" cy="36" rx="5" ry="3.5" fill={M.muc} />
    <path d="M50 39v4M45 44c3 3 7 3 10 0" strokeWidth="2.2" />
    <path d="M50 57l-15-7v14zM50 57l15-7v14z" fill={M.qua} />
    <circle cx="50" cy="57" r="4" fill={M.qua} />
  </>),
  "yo-yo": G(<>
    <path d="M62 62C56 40 46 26 50 14" />
    <circle cx="50" cy="9" r="6" />
    <circle cx="53" cy="65" r="31" fill="#2168B0" />
    <circle cx="62" cy="62" r="31" fill={M.xanh} />
    <circle cx="62" cy="62" r="21" fill={M.vang} />
    <path d="M62 48l4 10 10 .5-8 6.5 3 10-9-6-9 6 3-10-8-6.5 10-.5z" fill={M.qua} />
    <path d="M10 46l12 7M5 63h13M11 80l11-6" stroke={M.cam} />
  </>),
  train: G(<>
    <circle cx="66" cy="14" r="8" fill={M.xamNhat} /><circle cx="80" cy="9" r="6" fill={M.xamNhat} /><circle cx="92" cy="6" r="4" fill={M.xamNhat} />
    <path d="M62 46l-4-18h18l-4 18z" fill={M.den} />
    <rect x="40" y="44" width="48" height="30" rx="8" fill={M.xanhLa} />
    <path d="M55 44v30M71 44v30" />
    <rect x="10" y="26" width="32" height="48" fill={M.qua} />
    <rect x="5" y="17" width="42" height="11" rx="3" fill={M.vang} />
    <rect x="17" y="35" width="18" height="17" fill={M.troi} />
    <path d="M88 66l10 16H84z" fill={M.vang} />
    <path d="M8 74h80" strokeWidth="5" />
    <circle cx="24" cy="80" r="12" fill={M.den} /><circle cx="55" cy="84" r="8" fill={M.den} /><circle cx="76" cy="84" r="8" fill={M.den} />
    {cham(24, 80, 4, M.xamNhat)}{cham(55, 84, 2.6, M.xamNhat)}{cham(76, 84, 2.6, M.xamNhat)}
    <path d="M2 95h96" />
  </>),
  plane: G(<g transform="rotate(-12 50 52)">
    <path d="M14 48L5 18h13l18 28z" fill={M.qua} />
    <path d="M46 46L36 24h12l22 24z" fill="#2168B0" />
    <path d="M8 46h66c14 0 24 6 24 11s-10 11-24 11H30C18 68 10 58 8 46z" fill={M.trang} />
    <path d="M78 47c8 1 13 3 16 7H80z" fill={M.troi} />
    {[36, 48, 60, 70].map((x) => <circle key={x} cx={x} cy="55" r="3.8" fill={M.xanh} strokeWidth="2" />)}
    <path d="M44 62h22L40 94H27z" fill={M.xanh} />
  </g>),
};

/* ---------- Đồ ăn, thức uống ---------- */
const DO_AN: Record<string, ReactNode> = {
  milk: G(<>
    <path d="M14 34l12-20h30l12 20z" fill={M.xanh} />
    <path d="M26 14V6h30v8z" fill={M.trang} />
    <path d="M14 34h54v60H14z" fill={M.trang} />
    <path d="M14 41c12-2 18 6 12 14-4 4-8 2-12 3zM68 72c-12-6-24 2-20 12 2 6-2 8-4 10h24z" fill={M.den} />
    <path d="M38 48c10-4 22 2 18 12s-20 8-21 0c-1-4 0-10 3-12z" fill={M.den} />
    <path d="M62 56h32l-4 38H66z" fill={M.troi} />
    <path d="M64 66h28l-3 26H67z" fill={M.trang} />
  </>),
  water: G(<>
    <path d="M17 14h48l-6 80H23z" fill={M.trang} />
    <path d="M20 42c7-5 14 5 21 0s14 5 21 0l-4 49H24z" fill="#7CCBF2" />
    <path d="M26 22l3 50" stroke={M.troi} strokeWidth="5" />
    <circle cx="44" cy="62" r="3.5" fill={M.trang} strokeWidth="2" /><circle cx="50" cy="75" r="2.5" fill={M.trang} strokeWidth="2" />
    <path d="M82 30c7 12 13 18 13 27a13 13 0 01-26 0c0-9 6-15 13-27z" fill={M.xanh} />
    <path d="M75 57c0 4 2 6 5 7" stroke={M.trang} />
  </>),
  juice: G(<>
    <path d="M52 40L66 6h18" stroke={M.muc} strokeWidth="9" />
    <path d="M52 40L66 6h18" stroke={M.qua} strokeWidth="4" />
    <path d="M20 30h54l-7 64H27z" fill={M.trang} />
    <path d="M23 45h48l-5 46H28z" fill={M.cam} />
    <path d="M50 45l8-15" stroke={M.qua} strokeWidth="4" />
    <circle cx="21" cy="30" r="18" fill={M.cam} />
    <circle cx="21" cy="30" r="12.5" fill={M.vang} strokeWidth="2" />
    <path d="M21 18v24M9 30h24M13 22l16 16M29 22L13 38" stroke={M.trang} strokeWidth="2" />
  </>),
  rice: G(<>
    <path d="M55 40L90 4M66 42L98 14" stroke={M.muc} strokeWidth="7" />
    <path d="M55 40L90 4M66 42L98 14" stroke={M.nau} strokeWidth="3" />
    <path d="M13 54c-2-14 10-20 18-18 2-14 26-18 34-4 12-6 26 6 22 22z" fill={M.trang} />
    <path d="M27 45l4-2M40 34l4 2M54 40l4-2M45 47l4 1M68 45l3 3M34 51l4-1M59 50l4 0" stroke={M.xam} />
    <path d="M7 54h86c-2 22-16 32-30 35H37C23 86 9 76 7 54z" fill={M.xanh} />
    <path d="M16 68c22 8 46 8 68 0" stroke={M.trang} strokeWidth="5" />
    <path d="M37 89h26v7H37z" fill={M.xanh} />
  </>),
  bread: G(<>
    <path d="M6 52c0-22 20-32 44-32s44 10 44 32c0 6-3 10-8 11v17c0 4-3 6-7 6H21c-4 0-7-2-7-6V63c-5-1-8-5-8-11z" fill="#D9933F" />
    <path d="M28 28c10 8 14 16 15 27M48 22c10 8 14 18 15 29M68 26c8 6 12 12 13 22" stroke={M.kem} strokeWidth="8" />
    <path d="M14 63c20 8 52 8 72 0" />
  </>),
  egg: G(<>
    <ellipse cx="50" cy="92" rx="30" ry="5" fill={M.xamNhat} stroke="none" />
    <path d="M50 6c20 0 34 34 34 54s-14 32-34 32-34-12-34-32S30 6 50 6z" fill={M.kem} />
    <path d="M28 52c2-14 8-25 16-31" stroke={M.trang} strokeWidth="7" />
  </>),
  cake: G(<>
    <ellipse cx="50" cy="88" rx="46" ry="8" fill={M.xamNhat} />
    <path d="M14 48h72v36c-20 8-52 8-72 0z" fill={M.kem} />
    <path d="M14 66c20 7 52 7 72 0" stroke={M.qua} strokeWidth="6" />
    <path d="M14 48c0-16 72-16 72 0v7c-5 0-5 8-11 8s-5-6-11-6-6 10-13 10-6-9-13-9-6 7-11 7-6-10-13-10z" fill={M.hong} />
    <path d="M46 16h8v26h-8z" fill={M.xanh} />
    <path d="M50 2c6 6 5 12 0 12s-6-6 0-12z" fill={M.vang} />
    <circle cx="28" cy="43" r="6" fill={M.qua} /><circle cx="72" cy="43" r="6" fill={M.qua} />
  </>),
  soup: G(<>
    <path d="M28 30c-7-8 5-12-1-22M47 27c-7-8 5-12-1-22M65 30c-7-8 5-12-1-22" stroke={M.xam} strokeWidth="4" />
    <path d="M66 54L88 30" stroke={M.muc} strokeWidth="11" />
    <path d="M66 54L88 30" stroke={M.xamNhat} strokeWidth="5" />
    <path d="M4 56c2 26 24 37 46 37s44-11 46-37z" fill={M.trang} />
    <ellipse cx="50" cy="56" rx="46" ry="15" fill={M.trang} />
    <ellipse cx="50" cy="56" rx="38" ry="10" fill={M.vang} />
    <circle cx="33" cy="55" r="5.5" fill={M.cam} strokeWidth="2" /><circle cx="56" cy="59" r="5" fill={M.cam} strokeWidth="2" />
    <path d="M40 53c4-7 13-5 12 1-5 3-9 3-12-1zM62 55c3-7 13-5 13 0-4 4-10 4-13 0zM20 58c2-5 9-4 9 1-3 3-7 2-9-1z" fill={M.xanhLa} strokeWidth="2" />
    <path d="M14 75c22 10 50 10 72 0" stroke={M.qua} strokeWidth="5" />
  </>),
};

const SO = "one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");

export const TRANH_1: Record<string, ReactNode> = {
  ...NGUOI,
  red: son(M.qua), blue: son(M.xanh), green: son(M.xanhLa), yellow: son(M.vang), black: son(M.den), white: son(M.trang, true),
  ...Object.fromEntries(SO.map((ten, i) => [ten, so(i + 1)])),
  ...CON_VAT,
  ...HOC_TAP,
  ...DO_CHOI,
  ...DO_AN,
};
