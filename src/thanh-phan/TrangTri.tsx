/** Đồ trang trí vườn (C9b): hình vẽ, đồ đang bày quanh bạn vật, và hộp đổi đồ. Cùng kiểu nét với Ve.tsx. */
import { useRef, useState, type ReactNode } from "react";
import { DO_TRANG_TRI, TEN_LOAI, bayDo, daCo, dangBay, doiDo, saoCon, type LoaiDo, type MonDo } from "../luyen-tap/trang-tri";
import { useBe } from "../vuon";
import { HopHoi } from "./PhuHuynh";
import { MAU, Sao } from "./Ve";
import "./trang-tri.css";

const net = { stroke: MAU.muc, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Chậu vẽ trong khung 64×80 của cây, che đúng ụ đất dưới gốc */
const thanChau = (than: string, vanh: string, hoaTiet: ReactNode) => <>
  <path d="M15 66h34l-4 13H19z" fill={than} />{hoaTiet}<rect x="11" y="59" width="42" height="9" rx="3" fill={vanh} />
</>;
const CHAU: Record<string, ReactNode> = {
  "chau-gom": thanChau(MAU.qua, MAU.qua, <path d="M19 73h26" fill="none" stroke={MAU.nen} />),
  "chau-cham": thanChau(MAU.la, MAU.nen, <g fill={MAU.nen} stroke="none">{[24, 32, 40].map((x) => <circle key={x} cx={x} cy="73" r="2.6" />)}</g>),
  "chau-sao": thanChau(MAU.nen, MAU.sao, <path d="M32 68l1.8 3.4 3.8.6-2.7 2.7.6 3.8-3.5-1.8-3.5 1.8.6-3.8-2.7-2.7 3.8-.6z" fill={MAU.sao} strokeWidth="1.6" />),
};

/** Rào: một đoạn ngắn, chỉ nằm trong khung cảnh của thẻ học tiếp */
const coc = (mau: string, nhon: boolean) => <>
  <path d="M4 26h232v7H4zM4 44h232v7H4z" fill={mau} />
  {[10, 44, 78, 144, 178, 212].map((x) => <path key={x} d={nhon ? `M${x} 58V18l9-9 9 9v40z` : `M${x} 58V20c0-13 18-13 18 0v38z`} fill={mau} />)}
</>;
const RAO: Record<string, ReactNode> = { "rao-go": coc(MAU.dat, false), "rao-trang": coc(MAU.nen, true) };

const BAN: Record<string, ReactNode> = {
  buom: <><path d="M23 24C14 6 3 9 5 19c1 7 9 9 18 7-9 1-14 8-9 13s10-2 10-11zM25 24c9-18 20-15 18-5-1 7-9 9-18 7 9 1 14 8 9 13s-10-2-10-11z" fill={MAU.qua} /><path d="M24 18v18M24 18l-5-8M24 18l5-8" fill="none" /><circle cx="13" cy="17" r="3" fill={MAU.sao} /><circle cx="35" cy="17" r="3" fill={MAU.sao} /></>,
  "oc-sen": <><path d="M4 42h32c6 0 8-6 8-18h-8v12H12z" fill={MAU.sao} /><circle cx="20" cy="27" r="14" fill={MAU.dat} /><path d="M20 27c0-4 6-4 6 1s-6 9-11 4-3-14 6-14" fill="none" stroke={MAU.nen} /><path d="M37 24l-3-10M43 24l2-11" fill="none" /><circle cx="34" cy="13" r="2.4" fill={MAU.muc} /><circle cx="45" cy="12" r="2.4" fill={MAU.muc} /></>,
  "bo-rua": <><circle cx="24" cy="14" r="9" fill={MAU.muc} /><path d="M19 7l-4-5M29 7l4-5" fill="none" /><path d="M6 41c0-37 36-37 36 0z" fill={MAU.qua} /><path d="M24 14v27" fill="none" /><g fill={MAU.muc} stroke="none"><circle cx="15" cy="26" r="3.5" /><circle cx="33" cy="26" r="3.5" /><circle cx="15" cy="35" r="3" /><circle cx="33" cy="35" r="3" /></g></>,
  nhim: <><path d="M4 41c-1-6 1-9 3-10l-4-6h8l-1-9 8 4 2-10 7 7 6-7 3 10 7-3c-1 6 0 10 1 12v12z" fill={MAU.dat} /><path d="M26 41c0-11 7-16 12-14l8 9c0 4-3 5-7 5z" fill={MAU.sao} /><circle cx="36" cy="33" r="2.2" fill={MAU.muc} stroke="none" /><circle cx="45.5" cy="36" r="2.6" fill={MAU.muc} stroke="none" /></>,
};

/** Hình chậu phủ lên gốc cây đang học */
export function ChauCay({ children }: { children: ReactNode }) {
  const { td } = useBe();
  const chau = dangBay(td).find((m) => m.loai === "chau");
  return <span className="cay-chau">{children}{chau && <svg className="do-chau" viewBox="0 0 64 80" {...net} aria-hidden="true" data-do={chau.ma}>{CHAU[chau.ma]}</svg>}</span>;
}

/** Rào phía sau và bạn nhỏ ở các góc khung cảnh. Chỉ để ngắm. */
export function CanhDo() {
  const { td } = useBe();
  const ds = dangBay(td);
  return <>
    {ds.filter((m) => m.loai === "rao").map((m) => <svg key={m.ma} className="do-rao" viewBox="0 0 240 60" preserveAspectRatio="none" {...net} aria-hidden="true" data-do={m.ma}>{RAO[m.ma]}</svg>)}
    {ds.filter((m) => m.loai === "ban").map((m, _, ban) => <svg key={m.ma} className={`do-ban ${m.ma === "buom" ? "bay" : `cho-${ban.filter((x) => x.ma !== "buom").indexOf(m)}`}`} viewBox="0 0 48 48" {...net} aria-hidden="true" data-do={m.ma}>{BAN[m.ma]}</svg>)}
  </>;
}

function HinhMon({ mon }: { mon: MonDo }) {
  if (mon.loai === "chau") return <svg width="72" height="56" viewBox="6 30 52 52" {...net} aria-hidden="true"><path d="M32 60V44" stroke={MAU.la} strokeWidth="4" /><path d="M32 49c-1-8-8-11-15-9 1 7 8 11 15 9zM32 47c0-8 7-12 14-10 0 7-7 11-14 10z" fill={MAU.la} />{CHAU[mon.ma]}</svg>;
  if (mon.loai === "rao") return <svg width="96" height="52" viewBox="0 0 240 60" preserveAspectRatio="none" {...net} strokeWidth="4" aria-hidden="true">{RAO[mon.ma]}</svg>;
  return <svg width="56" height="56" viewBox="0 0 48 48" {...net} aria-hidden="true">{BAN[mon.ma]}</svg>;
}

/** Hộp đổi đồ, dùng chung cho nút "Đồ trang trí" và số sao ở đầu trang. Đổi phải bấm hai lần để bé không tiêu nhầm sao. */
export function HopDoiDo({ mo, dongHop }: { mo: boolean; dongHop: () => void }) {
  const { td, capNhat } = useBe();
  const [hoi, datHoi] = useState<string | null>(null), [bao, datBao] = useState("");
  const lucHoi = useRef(0);
  const con = saoCon(td), bay = dangBay(td).map((m) => m.ma);
  const dong = () => { dongHop(); datHoi(null); datBao(""); };
  const bam = (m: MonDo) => {
    if (daCo(td, m.ma)) { const ra = !bay.includes(m.ma); capNhat((t) => bayDo(t, m.ma, ra)); datBao(ra ? `Đã bày ${m.ten}` : `Đã cất ${m.ten}`); datHoi(null); }
    else if (con < m.gia) datBao(`Còn thiếu ${m.gia - con} sao`);
    else if (hoi !== m.ma) { lucHoi.current = performance.now(); datHoi(m.ma); datBao(`Bấm lần nữa để đổi ${m.ten}`); }
    // Bấm đúp không được tính là hai lần đồng ý
    else if (performance.now() - lucHoi.current >= 350) { capNhat((t) => doiDo(t, m.ma)); datHoi(null); datBao(`Đã đổi ${m.ten}`); }
  };
  return (
    <HopHoi mo={mo} tieuDe="Đồ trang trí" onDong={dong}
      dau={<p className="do-co"><Sao />Em có <b>{con}</b> sao</p>}
      chan={<div className="do-chan"><p role="status">{bao}</p><button type="button" className="nut chinh" onClick={dong}>Xong</button></div>}>
      {(Object.keys(TEN_LOAI) as LoaiDo[]).map((loai) => <section key={loai} className="do-loai" aria-label={TEN_LOAI[loai]}>
        <h3>{TEN_LOAI[loai]}</h3>
        <ul>{DO_TRANG_TRI.filter((m) => m.loai === loai).map((m) => {
          const co = daCo(td, m.ma), ra = bay.includes(m.ma), thieu = !co && con < m.gia;
          const chu = co ? (ra ? "Cất đi" : "Bày ra") : hoi === m.ma ? "Đổi nhé?" : null;
          return <li key={m.ma} data-bay={ra || undefined}>
            <span className="do-hinh"><HinhMon mon={m} /></span>
            <b>{m.ten}</b>
            <button type="button" className={`do-nut${hoi === m.ma ? " hoi" : ""}`} aria-disabled={thieu || undefined} onClick={() => bam(m)} onBlur={() => datHoi((x) => (x === m.ma ? null : x))}
              aria-label={chu ? `${chu} ${m.ten}` : `${m.ten}, giá ${m.gia} sao${thieu ? `, còn thiếu ${m.gia - con} sao` : ""}`}>
              {chu ?? <><Sao co={22} />{m.gia}</>}
            </button>
            {thieu && <small className="do-thieu">Còn thiếu {m.gia - con} sao</small>}
          </li>;
        })}</ul>
      </section>)}
    </HopHoi>
  );
}

/** Nút mở hộp đổi đồ, kèm dòng cho bé thấy sao liên quan tới món nào */
export function DoiDoTrangTri() {
  const { td } = useBe();
  const [mo, datMo] = useState(false);
  const con = saoCon(td);
  // Món rẻ nhất chưa có
  const tiep = [...DO_TRANG_TRI].sort((a, b) => a.gia - b.gia).find((m) => !daCo(td, m.ma));
  return <>
    <button type="button" className="nut-do" aria-haspopup="dialog" onClick={() => datMo(true)}>
      <svg width="48" height="48" viewBox="6 30 52 52" {...net} aria-hidden="true"><path d="M32 60V44" stroke={MAU.la} strokeWidth="4" /><circle cx="32" cy="42" r="8" fill={MAU.sao} />{CHAU["chau-gom"]}</svg>
      <span>Đồ trang trí</span>
    </button>
    {tiep && <p className="goi-y-do">{con >= tiep.gia ? `Đủ sao để đổi ${tiep.ten}` : `Còn ${tiep.gia - con} sao nữa để đổi ${tiep.ten}`}</p>}
    <HopDoiDo mo={mo} dongHop={() => datMo(false)} />
  </>;
}