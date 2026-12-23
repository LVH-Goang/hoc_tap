/** Trò "Bắt chữ tiếng Anh": xem hình, chạm vào con bướm mang đúng từ, bướm bay vào lọ. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { maMoi } from "../luu-tru/kieu-luu";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio } from "../luyen-tap/luot";
import { tiengDung } from "../thanh-phan/am-thanh";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, DenGoiY } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { taoVanBat, type CauBat } from "./bat-chu-logic";
import { useGhiTroChoi } from "./useGhiTroChoi";
import "./BatChu.css";

const net = { stroke: "var(--muc)", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const NEN = "var(--nen)", SAO = "var(--sao)", QUA = "var(--qua)", LA = "var(--la)", DAT = "var(--dat)", TROI = "var(--troi)", MUC = "var(--muc)";

/* Hình của từng từ, vẽ trong ô 96×96, cùng một kiểu nét */
const cham = (x: number, y: number, r = 2.6) => <circle cx={x} cy={y} r={r} fill={MUC} stroke="none" />;
const vetSon = (mau: string) => <>
  <path d="M28 18c10-10 20 4 30 0s22 2 18 14 14 18 6 30-18 2-26 14-22 10-26-2-22-4-20-18 8-12 6-22 4-14 12-16z" fill={mau} />
  <circle cx="84" cy="18" r="5" fill={mau} /><circle cx="12" cy="82" r="4" fill={mau} />
</>;
/** Nửa người: tóc, mặt, áo. Dùng cho các hình nghề nghiệp */
const nguoi = (ao: string) => <>
  <path d="M22 92c0-24 10-34 26-34s26 10 26 34z" fill={ao} />
  <circle cx="48" cy="38" r="20" fill={NEN} /><path d="M28 36c2-28 38-28 40 0-10-2-18-8-22-14-4 8-10 13-18 14z" fill={DAT} />
  {cham(40, 40)}{cham(56, 40)}<path d="M41 48q7 6 14 0" fill="none" />
</>;
/** Đầu bạn nhỏ đặt tại (x, y) */
const dauBe = (x: number, y: number, mo = true) => <g transform={`translate(${x} ${y})`}>
  <circle r="13" fill={NEN} /><path d="M-13-2c1-17 25-17 26 0-7-1-12-5-14-9-2 5-6 8-12 9z" fill={DAT} />
  {mo ? <>{cham(-5, 2, 2)}{cham(5, 2, 2)}</> : <path d="M-8 2q3 3 6 0M2 2q3 3 6 0" fill="none" />}
  <path d="M-4 7q4 3 8 0" fill="none" />
</g>;

export const HINH_TU: Record<string, ReactNode> = {
  red: vetSon(QUA), green: vetSon(LA), yellow: vetSon(SAO), white: vetSon(NEN),
  eye: <><path d="M8 50c20-30 60-30 80 0-20 28-60 28-80 0z" fill={NEN} /><circle cx="48" cy="49" r="17" fill={DAT} />{cham(48, 49, 8)}<circle cx="53" cy="43" r="3.5" fill={NEN} stroke="none" /><path d="M16 36l-7-9M32 28l-3-11M48 26V14M64 28l3-11M80 36l7-9" fill="none" /></>,
  ear: <><path d="M28 36c0-36 46-34 46-4 0 18-14 20-16 34-2 16-10 24-20 22s-10-12-8-18c2-8-2-12-2-34z" fill={SAO} fillOpacity="0.45" /><path d="M40 38c0-20 24-20 22-4-1 10-12 10-12 20-6 2-10-2-8-8" fill="none" /></>,
  nose: <><path d="M40 12c0 24-6 34-16 46-10 14 4 26 14 18 6 6 14 6 20 0 10 8 26-4 16-18-10-12-18-22-18-46" fill={SAO} fillOpacity="0.45" /><ellipse cx="37" cy="68" rx="5" ry="3" fill={MUC} /><ellipse cx="60" cy="68" rx="5" ry="3" fill={MUC} /></>,
  mouth: <><path d="M10 48c12-18 26-20 38-10 12-10 26-8 38 10-12 28-64 28-76 0z" fill={QUA} /><path d="M20 48c18-7 38-7 56 0-14 14-42 14-56 0z" fill={NEN} /><path d="M38 44v13M48 43v15M58 44v13" fill="none" /></>,
  head: <><path d="M38 66v22h20V66" fill={SAO} fillOpacity="0.45" /><circle cx="48" cy="44" r="32" fill={NEN} /><path d="M16 42c2-42 62-42 64 0-12-2-20-8-24-18-8 10-22 17-40 18z" fill={DAT} /><path d="M30 92h36" fill="none" /></>,
  hand: <path d="M30 90V66L12 48c-4-8 4-13 10-7l10 10V20c0-9 11-9 11 0v24V12c0-9 12-9 12 0v32-28c0-9 11-9 11 0v30-20c0-9 11-9 11 0v40c0 16-8 24-12 24z" fill={SAO} fillOpacity="0.45" />,
  hat: <><path d="M22 62c-2-54 54-54 52 0z" fill={SAO} /><path d="M22 52h52v12H22z" fill={QUA} /><ellipse cx="48" cy="66" rx="42" ry="11" fill={SAO} /><path d="M22 62c6 8 46 8 52 0" fill="none" /></>,
  shirt: <><path d="M30 14L6 30l10 18 10-5v41h44V43l10 5 10-18-24-16c-6 6-30 6-36 0z" fill={TROI} /><path d="M30 14l8 16 10-10 10 10 8-16M48 20v64" fill="none" />{cham(54, 40)}{cham(54, 54)}{cham(54, 68)}</>,
  dress: <><path d="M34 10h8c2 8 10 8 12 0h8l4 28-6 4 22 44H14l22-44-6-4z" fill={QUA} /><path d="M34 40h28" fill="none" stroke={NEN} strokeWidth="6" />{[[36, 58], [58, 56], [28, 74], [48, 72], [68, 74]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" fill={NEN} stroke="none" />)}</>,
  coat: <><path d="M32 10L14 20 6 66l14 3 4-24v45h48V45l4 24 14-3-8-46-18-10z" fill={DAT} /><path d="M32 10l4 24 12 6 12-6 4-24-16 30z" fill={SAO} /><path d="M48 40v50M28 68h12M56 68h12" fill="none" />{cham(42, 54, 3)}{cham(42, 80, 3)}</>,
  shoes: <><path d="M8 34h18l8 12c10 4 18 6 18 14H8z" fill={QUA} /><path d="M8 60h44v10H8z" fill={NEN} /><path d="M44 54h18l8 12c10 4 20 6 20 14H44z" fill={QUA} /><path d="M44 80h46v10H44z" fill={NEN} /><path d="M26 46l-6 5M31 50l-6 5M62 66l-6 5M67 70l-6 5" fill="none" /></>,
  socks: <><path d="M14 10h22v44l-6 18c-6 14-28 8-22-8l6-14z" fill={NEN} /><path d="M54 18h22v44l-6 18c-6 14-28 8-22-8l6-14z" fill={NEN} /><path d="M14 22h22M14 30h22M54 30h22M54 38h22" fill="none" stroke={QUA} strokeWidth="4" /></>,
  "get up": <><circle cx="76" cy="20" r="11" fill={SAO} /><path d="M76 3v3M93 20h-3M88 8l-3 3M64 8l3 3" fill="none" /><path d="M32 52L18 34l-2-14M52 52l14-16V22" fill="none" strokeWidth="6" />{dauBe(42, 32)}<path d="M32 68V50c6-6 14-6 20 0v18" fill={TROI} /><path d="M10 66h76v16H10z" fill={LA} /><path d="M10 50v40M86 66v24" fill="none" strokeWidth="5" /></>,
  "go to bed": <><path d="M76 6a16 16 0 1012 28 14 14 0 01-12-28z" fill={SAO} /><path d="M44 28h10L44 38h10M58 12h8l-8 9h8" fill="none" /><path d="M8 40v48M88 60v28" fill="none" strokeWidth="5" /><path d="M10 62h78v18H10z" fill={NEN} />{dauBe(27, 52, false)}<path d="M38 58c24-8 38-2 50 4v18H38z" fill={QUA} /></>,
  "have breakfast": <><circle cx="18" cy="20" r="10" fill={SAO} /><path d="M18 4v3M3 20h3M30 8l-3 3M34 20h-3" fill="none" /><path d="M32 66c0-18 8-24 16-24s16 6 16 24z" fill={TROI} />{dauBe(48, 28)}<path d="M6 66h84v8H6z" fill={DAT} /><path d="M16 74v18M80 74v18" fill="none" strokeWidth="5" /><path d="M20 48h32c0 24-32 24-32 0z" fill={NEN} /><path d="M30 42q-4-5 0-9M40 42q-4-5 0-9" fill="none" /><path d="M66 42h16l-2 24H68z" fill={NEN} /><path d="M67 50h14" fill="none" /></>,
  "go to school": <><path d="M50 40h40v46H50z" fill={NEN} /><path d="M46 42l24-22 24 22z" fill={QUA} /><path d="M70 20V4h16l-5 5 5 5H70" fill={SAO} /><path d="M62 86V64h16v22" fill={DAT} /><circle cx="70" cy="47" r="5" fill={TROI} /><path d="M20 66l-8 20M30 66l8 20" fill="none" strokeWidth="6" /><rect x="3" y="48" width="18" height="24" rx="6" fill={SAO} /><path d="M14 68V52c2-9 20-9 22 0v16z" fill={LA} />{dauBe(25, 33)}<path d="M2 90h92" fill="none" /></>,
  "do homework": <><path d="M80 26v38M70 64h20" fill="none" strokeWidth="4" /><path d="M70 10h18l6 16H64z" fill={SAO} /><path d="M18 66c0-18 8-24 16-24s16 6 16 24z" fill={TROI} />{dauBe(34, 28)}<path d="M6 66h84v8H6z" fill={DAT} /><path d="M16 74v18M80 74v18" fill="none" strokeWidth="5" /><path d="M24 52h32l6 14H30z" fill={NEN} /><path d="M32 57h18M35 62h18" fill="none" /><path d="M50 56l14-18 7 5-14 18-8 3z" fill={QUA} /></>,
  "read books": <><path d="M14 92c0-20 68-20 68 0z" fill={LA} /><path d="M28 78c0-28 8-36 20-36s20 8 20 36z" fill={TROI} />{dauBe(48, 27)}<path d="M48 54c-8-6-18-6-26-3v26c8-3 18-3 26 3 8-6 18-6 26-3V51c-8-3-18-3-26 3zM48 54v26" fill={NEN} /><path d="M28 60h13M28 68h13M55 60h13M55 68h13" fill="none" /></>,
  "play football": <><path d="M32 56l-8 30M40 56l22 14" fill="none" strokeWidth="7" /><path d="M26 34l-16 10M46 34l14 8" fill="none" strokeWidth="6" /><path d="M26 58V36c4-8 16-8 20 0v22z" fill={QUA} />{dauBe(36, 19)}<circle cx="76" cy="76" r="13" fill={NEN} /><path d="M76 69l7 5-3 8h-8l-3-8z" fill={MUC} /><path d="M6 90h86M90 54l-6 5M95 66h-6" fill="none" /></>,
  "ride a bike": <><circle cx="22" cy="68" r="18" fill={NEN} /><circle cx="74" cy="68" r="18" fill={NEN} /><path d="M22 68l16-24h26l10 24M38 44l12 24 14-24M22 68h28M64 44l-4-10h10M32 42h12" fill="none" strokeWidth="4" /><path d="M42 38l16 12-8 18" fill="none" strokeWidth="6" /><path d="M36 40l6-14c6-4 12-2 12 4l12 6-3 6-13-5-4 7z" fill={QUA} />{dauBe(48, 16)}</>,
  "draw pictures": <><path d="M18 92l12-30M76 92L64 62" fill="none" strokeWidth="5" /><path d="M10 8h68v54H10z" fill={NEN} /><circle cx="26" cy="22" r="7" fill={SAO} /><path d="M14 56l20-24 14 16 8-8 16 16z" fill={LA} /><path d="M58 70l24-28 9 7-24 28-12 5z" fill={QUA} /></>,
  "listen to music": <><path d="M16 92c0-18 10-24 22-24s22 6 22 24z" fill={TROI} /><circle cx="38" cy="48" r="20" fill={NEN} /><path d="M27 48q4 4 8 0M42 48q4 4 8 0M32 58q6 5 12 0" fill="none" /><path d="M17 46c-2-34 44-34 42 0" fill="none" strokeWidth="6" /><rect x="11" y="40" width="11" height="22" rx="5" fill={QUA} /><rect x="54" y="40" width="11" height="22" rx="5" fill={QUA} /><path d="M76 36V10l16-4v24" fill="none" /><ellipse cx="71" cy="37" rx="6" ry="5" fill={MUC} /><ellipse cx="87" cy="31" rx="6" ry="5" fill={MUC} /></>,
  cook: <><path d="M28 28q-8-8 0-16M48 26q-8-8 0-16M68 28q-8-8 0-16" fill="none" /><path d="M18 40h60v24c0 16-60 16-60 0z" fill={LA} /><path d="M12 40h72M6 49h12M78 49h12" fill="none" strokeWidth="5" /><path d="M28 93c-6-8 0-12 6-16 0 4 2 6 5 6 0-4 3-8 9-10-1 6 7 8 7 14 3-1 4-3 4-6 5 4 11 6 9 12z" fill={SAO} /></>,
  teacher: <><path d="M38 6h54v44H38z" fill={LA} /><text x="72" y="33" fontSize="16" fontWeight="800" textAnchor="middle" fill={NEN} stroke="none">ABC</text><g transform="translate(-12 9) scale(.9)">{nguoi(SAO)}</g><path d="M50 72l24-28" fill="none" strokeWidth="4" /></>,
  doctor: <>{nguoi(NEN)}<path d="M34 62c-2 18 8 24 16 20M60 62v12" fill="none" /><circle cx="60" cy="80" r="6" fill={TROI} /><path d="M32 8h32v11H32z" fill={NEN} /><path d="M48 9v9M43 13.500h10" fill="none" stroke={QUA} strokeWidth="3" /><path d="M83 14v18M74 23h18" fill="none" stroke={QUA} strokeWidth="6" /></>,
  pilot: <>{nguoi(MUC)}<path d="M26 24c2-26 42-26 44 0z" fill={MUC} /><path d="M24 20h48v8H24z" fill={SAO} /><path d="M34 74l10-4 4 4 4-4 10 4-10 3-4-2-4 2z" fill={SAO} /><path d="M92 4L74 14l-9-2 3 6 9 1-1 10 6-2 5-10 7-7z" fill={QUA} /></>,
  farmer: <>{nguoi(DAT)}<path d="M14 32L48 4l34 28c-18-8-50-8-68 0z" fill={SAO} /><path d="M84 94V46" fill="none" stroke={LA} strokeWidth="4" />{[[78, 52], [90, 52], [78, 64], [90, 64], [84, 41]].map(([x, y]) => <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="4" ry="7" fill={SAO} />)}</>,
  singer: <>{nguoi(QUA)}<ellipse cx="48" cy="50" rx="5" ry="4" fill={MUC} /><path d="M58 64l12 26" fill="none" strokeWidth="7" /><circle cx="56" cy="61" r="8" fill={TROI} /><path d="M78 34V12l14-3v20" fill="none" /><ellipse cx="74" cy="35" rx="5" ry="4" fill={MUC} /><ellipse cx="88" cy="30" rx="5" ry="4" fill={MUC} /></>,
};

const Buom = ({ mau }: { mau: string }) => <svg className="bc-buom" viewBox="-30 -22 60 44" aria-hidden="true" {...net}>
  <path d="M0 0C-9-26-32-20-28-4c-8 16 14 26 28 4zM0 0C9-26 32-20 28-4c8 16-14 26-28 4z" fill={mau} />
  <circle cx="-17" cy="-6" r="4" fill={NEN} /><circle cx="17" cy="-6" r="4" fill={NEN} />
  <ellipse cx="0" cy="2" rx="4" ry="14" fill={DAT} /><path d="M-1-12l-6-8M1-12l6-8" fill="none" />
</svg>;

/** Lọ đựng bướm: mỗi câu một chỗ, bắt đúng ngay thì có bướm, chưa đúng thì một chiếc lá */
function Lo({ kq, tong }: { kq: boolean[]; tong: number }) {
  return <div className="bc-lo" role="img" aria-label={`Trong lọ có ${kq.filter(Boolean).length} con bướm trên ${tong} câu`}>
    <ol aria-hidden="true">{Array.from({ length: tong }, (_, i) => <li key={i} data-tt={i < kq.length ? (kq[i] ? "buom" : "la") : undefined} data-dang={i === kq.length || undefined}>
      {i < kq.length && (kq[i] ? <Buom mau={[SAO, QUA, LA][i % 3]} /> : <svg viewBox="0 0 24 24" {...net}><path d="M4 20C2 9 10 3 21 4c1 11-6 19-17 16zM4 20L14 10" fill="var(--la-nhat)" /></svg>)}
    </li>)}</ol>
  </div>;
}

/** Tranh ở thẻ trò chơi, vẽ trong ô 240×130 */
export const tranhBatChu: ReactNode = <>
  <path d="M0 108c60-14 150 8 240-6v28H0z" fill={LA} />
  {([[58, 44, SAO, "cat", -8], [178, 38, QUA, "hat", 7], [118, 92, LA, "red", -4]] as const).map(([x, y, m, t, g]) => <g key={t} transform={`translate(${x} ${y}) rotate(${g})`}>
    <path d="M0 0C-16-42-58-32-48-6c-14 26 26 40 48 6zM0 0C16-42 58-32 48-6c14 26-26 40-48 6z" fill={m} />
    <rect x="-26" y="-12" width="52" height="28" rx="12" fill={NEN} />
    <text y="9" fontSize="20" fontWeight="800" textAnchor="middle" fill={MUC} stroke="none">{t}</text>
    <path d="M-2-14l-7-12M2-14l7-12" fill="none" />
  </g>)}
</>;

// Chỉ dùng giọng Tiếng Anh nằm trên máy (C9c): giọng trực tuyến gửi chữ ra ngoài
const giongAnh = () => (typeof speechSynthesis === "undefined" ? undefined : speechSynthesis.getVoices().find((v) => v.localService && /^en([-_]|$)/i.test(v.lang)));
function useNoiAnh() {
  const [giong, datGiong] = useState(giongAnh);
  useEffect(() => {
    if (typeof speechSynthesis === "undefined") return;
    const cap = () => datGiong(giongAnh());
    cap();
    speechSynthesis.addEventListener?.("voiceschanged", cap);
    return () => { speechSynthesis.removeEventListener?.("voiceschanged", cap); speechSynthesis.cancel(); };
  }, []);
  return giong && ((s: string) => {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(s);
    u.voice = giong; u.lang = giong.lang; u.rate = 0.8;
    speechSynthesis.speak(u);
  });
}

export function BatChu() {
  const [van, datVan] = useState(0);
  const { be } = useBe();
  return <Van key={`${be.id}-${van}`} vanMoi={van > 0} choiLai={() => datVan(van + 1)} />;
}

function Van({ choiLai, vanMoi }: { choiLai: () => void; vanMoi: boolean }) {
  const { be, td } = useBe();
  const [{ cau, luotId }] = useState(() => ({ cau: taoVanBat(be.lop, Date.now() % 1_000_000_000), luotId: maMoi() }));
  const [nghi, datNghi] = useState(() => hetGio(be.phutMoiNgay, td, ngayCua(new Date())));
  const [vi, datVi] = useState(0);
  const [kq, datKq] = useState<boolean[]>([]);

  if (nghi) return <HetGio veVuon />;
  if (vi >= cau.length) return <Xong kq={kq} choiLai={choiLai} />;
  return <Cau key={vi} nhanTieuDiem={vi > 0 || vanMoi} c={cau[vi]} vi={vi} tong={cau.length} kq={kq} luotId={luotId}
    ghiKq={(d) => datKq((k) => [...k, d])}
    sang={() => {
      if (vi + 1 < cau.length && hetGio(be.phutMoiNgay, td, ngayCua(new Date()))) return datNghi(true);
      datVi(vi + 1);
    }} />;
}

interface PropCau { nhanTieuDiem: boolean; c: CauBat; vi: number; tong: number; kq: boolean[]; luotId: string; ghiKq: (dung: boolean) => void; sang: () => void }

function Cau({ nhanTieuDiem, c, vi, tong, kq, luotId, ghiKq, sang }: PropCau) {
  const { be } = useBe();
  const ghi = useGhiTroChoi();
  const noi = useNoiAnh();
  const [daSai, datDaSai] = useState<string[]>([]);
  const [trung, datTrung] = useState(false);
  const het = daSai.length >= 2;
  const khoa = trung || het;
  const tu = useRef(performance.now()), moKq = useRef(0);
  const tiep = useRef<HTMLButtonElement>(null), dau = useRef<HTMLHeadingElement>(null);

  useEffect(() => { if (nhanTieuDiem) dau.current?.focus({ preventScroll: true }); }, []); // eslint-disable-line
  useEffect(() => {
    if (!khoa) return;
    moKq.current = performance.now();
    tiep.current?.focus({ preventScroll: true });
    tiep.current?.scrollIntoView({ block: "nearest" });
  }, [khoa]);

  const chon = (x: string) => {
    if (khoa || daSai.includes(x)) return;
    const dung = x === c.tu;
    ghi(c.nguon, { luotId, dung, dapAnBe: x, lanThu: daSai.length + 1, giay: (performance.now() - tu.current) / 1000 });
    if (!daSai.length) ghiKq(dung);
    if (dung) { datTrung(true); if (be.amThanh) { tiengDung(); noi?.(c.tu); } } else datDaSai([...daSai, x]);
  };
  const sangTiep = () => { if (performance.now() - moKq.current >= 350) sang(); }; // bấm đúp không được bỏ qua đáp án

  return (
    <section className="van bc" data-dang-choi>
      <Lo kq={kq} tong={tong} />
      <div className="bc-ban">
        <div className="bc-hinh">
          <h2 ref={dau} tabIndex={-1}>Hình này là từ nào?</h2>
          <p>Câu {vi + 1}/{tong}</p>
          {/* Trình đọc màn hình nghe mô tả bằng nghĩa tiếng Việt để bé vẫn chơi được */}
          <svg viewBox="-4 -4 104 104" role="img" aria-label={`Hình: ${c.nghia}`} {...net}>{HINH_TU[c.tu]}</svg>
          {khoa && <div className="bc-nghia"><p><b lang="en">{c.tu}</b> là {c.nghia}</p>
            {noi && <button type="button" className="nut-tron" aria-label={`Nghe từ ${c.tu}`} onClick={() => noi(c.tu)}><BieuTuong ten="loa" /></button>}</div>}
        </div>
        <div className="bc-phai">
          <ul className="bc-chon" aria-label="Chọn từ">
            {c.luaChon.map((x, i) => {
              const dung = khoa && x === c.tu, sai = daSai.includes(x);
              return <li key={x}><button type="button" data-tt={dung ? "dung" : sai ? "sai" : undefined} aria-disabled={khoa || sai || undefined} onClick={() => chon(x)}>
                <Buom mau={[SAO, QUA, LA][i]} />
                <span lang="en">{x}</span>
                <em>{dung ? <><BieuTuong ten="dung" co={20} /> Đúng</> : sai ? "Chưa đúng" : ""}</em>
              </button></li>;
            })}
          </ul>
          <div aria-live="polite">
            {!khoa && daSai.length > 0 && <div className="loi goi-y"><DenGoiY /><div><b>Thử lại nhé</b><p>Hình này nghĩa là “{c.nghia}”.</p></div></div>}
            {khoa && <div className={`loi ${trung ? "dung" : "giai-thich"}`}><div><b>{trung ? <><BieuTuong ten="dung" /> Bắt được rồi!</> : "Mình cùng nhớ nhé"}</b><p>Đọc to: <span lang="en">{c.tu}</span>.</p></div></div>}
          </div>
          {khoa && <footer className="chan"><button ref={tiep} type="button" className="nut chinh" onClick={sangTiep}>{vi + 1 < tong ? "Câu tiếp" : "Xem kết quả"}</button></footer>}
        </div>
      </div>
    </section>
  );
}

function Xong({ kq, choiLai }: { kq: boolean[]; choiLai: () => void }) {
  const dau = useRef<HTMLHeadingElement>(null);
  useEffect(() => { dau.current?.focus({ preventScroll: true }); }, []);
  const dung = kq.filter(Boolean).length;
  return (
    <section className="van bc">
      <div className="van-khung bc-ket">
        <Lo kq={kq} tong={kq.length} />
        <h2 ref={dau} tabIndex={-1}>{dung ? "Bướm đã vào lọ!" : "Xong một ván rồi!"}</h2>
        <p className="bc-diem"><b>{dung} / {kq.length}</b> từ bắt đúng ngay lần đầu</p>
        <p>Thả bướm ra vườn, nghỉ mắt một chút nhé.</p>
        <button type="button" className="nut chinh" onClick={choiLai}>Chơi ván mới</button>
        <Link className="nut phu" to="/tro-choi">Chọn trò khác</Link>
      </div>
    </section>
  );
}
