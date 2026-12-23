/** Trò chơi "Hái quả" (C9b): 10 phép tính, mỗi lần hái quả mang đáp án đúng bỏ vào giỏ. */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Link } from "react-router";
import { maMoi } from "../luu-tru/kieu-luu";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio } from "../luyen-tap/luot";
import { vs } from "../toan/cong-cu";
import { tiengDung, useDocTo } from "../thanh-phan/am-thanh";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, ConVat, DenGoiY, MAU, Sao } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { lopHaiQua, SO_CAU_HAI, taoVanQua, type CauQua } from "./hai-qua-logic";
import { dauMan, useGhiTroChoi } from "./useGhiTroChoi";
import "./HaiQua.css";

const net = { stroke: MAU.muc, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
type LoaiQua = "tao" | "cam";

/** Một quả trong ô 100×100: cuống, lá, thân quả */
const Qua = ({ loai }: { loai: LoaiQua }) => <>
  <path d="M50 24c0-9 3-15 8-19" fill="none" />
  <path d="M55 14c9-12 22-9 27-6-4 10-16 15-27 6z" fill="#cfe3da" />
  {loai === "tao"
    ? <path d="M50 25C38 13 4 19 4 52c0 26 18 45 31 45 7 0 9-4 15-4s8 4 15 4c13 0 31-19 31-45 0-33-34-39-46-27z" fill={MAU.qua} />
    : <><ellipse cx="50" cy="59" rx="46" ry="38" fill={MAU.sao} /><path d="M42 22h16l-8 8z" fill={MAU.la} /></>}
  <path d="M15 48c2-9 8-14 15-15" fill="none" stroke={MAU.nen} strokeWidth="4" />
</>;

/** Tán cây: viền bồng bềnh */
const TanCay = () => (
  <svg className="hq-tan" viewBox="0 0 300 220" preserveAspectRatio="none" aria-hidden="true">
    <path d="M40 40C40 12 82 2 108 17c14-18 68-21 86-1 27-16 70-3 68 27 30 5 44 45 22 65 22 24 9 65-24 66-3 30-45 45-70 29-18 21-62 21-80 1-26 17-70 6-72-24C8 179-4 137 18 114-5 91 7 46 40 40z" fill={MAU.la} stroke={MAU.muc} strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    {[[60, 48], [150, 30], [238, 52], [28, 128], [272, 130], [100, 112], [200, 108], [70, 182], [228, 184], [150, 190]].map(([x, y]) => <path key={`${x}-${y}`} d={`M${x} ${y}q8-9 17 0q-9 9-17 0z`} fill="#cfe3da" opacity="0.55" />)}
  </svg>
);

/** Giỏ quả: mỗi câu xong thêm một quả */
function Gio({ qua }: { qua: LoaiQua[] }) {
  return (
    <svg className="hq-gio" viewBox="0 0 240 104" {...net} role="img" aria-label={`Trong giỏ có ${qua.length} trên ${SO_CAU_HAI} quả`}>
      <path d="M62 62C62 2 178 2 178 62" fill="none" strokeWidth="6" />
      {qua.map((l, i) => <g key={i} className={i === qua.length - 1 ? "hq-roi" : undefined}>
        <svg x={47 + (i % 5) * 29 + (i >= 5 ? 6 : 0)} y={i >= 5 ? 16 : 34} width="30" height="30" viewBox="0 0 100 100" overflow="visible" strokeWidth="8"><Qua loai={l} /></svg>
      </g>)}
      <path d="M34 62h172l-18 38H52z" fill={MAU.dat} />
      <path d="M45 75h150M51 88h138" fill="none" stroke={MAU.sao} />
      <path d="M28 56h184v12H28z" fill={MAU.sao} />
    </svg>
  );
}

/** Tranh ở thẻ trò chơi, vẽ trong ô 240×130 */
export const tranhHaiQua: ReactNode = <>
  <path d="M0 112h240v18H0z" fill="#cfe3da" />
  <path d="M82 70h24l6 46H76z" fill={MAU.dat} />
  <path d="M44 36c-2-20 30-28 46-15 12-18 56-14 58 10 24 2 26 36 4 42 0 20-30 24-44 12-12 14-44 12-48-4-30 4-40-36-16-45z" fill={MAU.la} />
  {[[52, 36, "tao"], [88, 22, "cam"], [116, 46, "tao"], [70, 56, "cam"]].map(([x, y, l]) => <svg key={`${x}`} x={x as number} y={y as number} width="28" height="28" viewBox="0 0 100 100" overflow="visible" strokeWidth="8"><Qua loai={l as LoaiQua} /></svg>)}
  <path d="M168 84c0-28 44-28 44 0" fill="none" strokeWidth="4" />
  <svg x="170" y="66" width="24" height="24" viewBox="0 0 100 100" overflow="visible" strokeWidth="9"><Qua loai="tao" /></svg>
  <svg x="188" y="68" width="24" height="24" viewBox="0 0 100 100" overflow="visible" strokeWidth="9"><Qua loai="cam" /></svg>
  <path d="M158 86h64l-8 32h-48z" fill={MAU.dat} /><path d="M163 100h54" fill="none" stroke={MAU.sao} /><path d="M154 82h72v9h-72z" fill={MAU.sao} />
</>;

interface Van { id: string; cau: CauQua[] }

export function HaiQua() {
  const { be, td } = useBe();
  const lop = lopHaiQua(be.lop);
  const [van, datVan] = useState<Van | null>(null);
  const [i, datI] = useState(0);
  const [dung, datDung] = useState<boolean[]>([]);
  const [xong, datXong] = useState(false);
  const saoDau = useRef(0);
  const doc = useDocTo("T1-04");
  const batDau = () => { saoDau.current = td.sao; datVan({ id: maMoi(), cau: taoVanQua(lop, Date.now() % 1_000_000_000) }); datI(0); datDung([]); datXong(false); };
  const nghi = () => hetGio(be.phutMoiNgay, td, ngayCua(new Date()));

  if (!van) return (
    <section className="van hq-mo">
      <div className="van-khung">
        <svg className="hq-tranh-mo" viewBox="0 0 240 130" {...net} aria-hidden="true">{tranhHaiQua}</svg>
        <h2>Vườn có {SO_CAU_HAI} phép&nbsp;tính đợi con!</h2>
        <ol className="hq-cach">
          <li><b className="hq-bien-nho">2 + 3</b><span>Tính</span></li>
          <li><span className="hq-qua-nho"><svg viewBox="0 0 100 100" {...net} aria-hidden="true"><Qua loai="tao" /></svg><b>5</b></span><span>Hái quả đúng</span></li>
          <li><Sao co={52} /><span>Nhận sao</span></li>
        </ol>
        <button className="nut chinh to" onClick={batDau}>Ra vườn hái quả</button>
      </div>
    </section>
  );
  if (xong) {
    const tot = dung.filter(Boolean).length;
    return (
      <section className="van hq-mo" aria-live="polite">
        <div className="van-khung">
          <div className="hq-ket"><ConVat ma={be.conVat} co={104} /><Gio qua={dung.map((_, k) => (k % 2 ? "cam" : "tao"))} /></div>
          <h2 ref={dauMan} tabIndex={-1}>{dung.length < SO_CAU_HAI ? "Mình dừng ở đây nhé!" : "Giỏ quả đầy rồi!"}</h2>
          <p className="hq-diem">Con hái đúng ngay <b>{tot}/{dung.length}</b> quả</p>
          <p className="hq-diem hq-sao"><Sao />Thêm <b>{td.sao - saoDau.current}</b> sao</p>
          {tot < dung.length && <p>Vườn sẽ nhắc con ôn phép tính chưa đúng.</p>}
          {nghi() ? <HetGio veVuon /> : <>
            <button className="nut chinh to" onClick={batDau}>Hái thêm một ván</button>
            <Link className="nut phu" to="/tro-choi">Trò khác</Link>
          </>}
        </div>
      </section>
    );
  }
  return <Cau key={`${van.id}-${i}`} so={i} van={van} doc={doc} nghi={nghi} tiep={(ok) => {
    datDung((d) => [...d, ok]);
    if (nghi() || i + 1 >= SO_CAU_HAI) datXong(true); else datI(i + 1);
  }} />;
}

function Cau({ so, van, doc, nghi, tiep }: { so: number; van: Van; doc: ((s: string) => void) | null; nghi: () => boolean; tiep: (dung: boolean) => void }) {
  const { be } = useBe();
  const ghi = useGhiTroChoi();
  const c = van.cau[so], loai: LoaiQua = so % 2 ? "cam" : "tao";
  const [sai, datSai] = useState<number[]>([]);
  const [xong, datXong] = useState(false);
  const tu = useRef(0);
  const dau = useRef<HTMLHeadingElement>(null), nutTiep = useRef<HTMLButtonElement>(null);
  const loiDoc = `${c.phep} bằng mấy? Con hái quả có số đúng.`;
  useEffect(() => { tu.current = performance.now(); dau.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); if (be.lop === 1 && be.amThanh) doc?.(loiDoc); }, [!!doc]); // eslint-disable-line
  useEffect(() => { if (xong) nutTiep.current?.focus(); }, [xong]);

  const hai = (n: number) => {
    if (xong || sai.includes(n)) return;
    const dung = n === c.dapAn;
    ghi(c, { luotId: van.id, dung, dapAnBe: String(n), lanThu: sai.length + 1, giay: (performance.now() - tu.current) / 1000 });
    if (!dung) return datSai([...sai, n]);
    if (be.amThanh) tiengDung();
    datXong(true);
  };
  const nhamCuoi = sai[sai.length - 1];
  const soQua = so + (xong ? 1 : 0);

  return (
    <section className="van hq" data-dang-choi>
      <div className="van-khung hq-bang">
        <p className="hq-dem">Quả <b>{so + 1}/{SO_CAU_HAI}</b></p>
        <div className="hq-hoi">
          <h2 ref={dau} tabIndex={-1} className="hq-phep">{c.phep} = {xong ? <b className="hq-dap">{vs(c.dapAn)}</b> : <b className="hq-dap" data-trong><span className="an">mấy</span>?</b>}</h2>
          {doc && <button type="button" className="nut-tron" aria-label="Đọc to" onClick={() => doc(loiDoc)}><BieuTuong ten="loa" /></button>}
        </div>
        <div aria-live="polite" className="hq-phan-hoi">
          {!xong && sai.length > 0 && <div className="loi goi-y"><DenGoiY /><div><b>Thử lại nhé</b><p>{sai.length > 1 ? `Cùng tính: ${c.giai}` : c.loi[nhamCuoi] ?? c.goiY}</p></div></div>}
          {xong && <div className="loi dung"><Sao co={40} /><div><b><BieuTuong ten="dung" /> Đúng rồi!</b><p>{c.phep} = {vs(c.dapAn)}</p></div></div>}
          {!xong && !sai.length && <p className="hq-nhac">Hái quả có số đúng nhé!</p>}
        </div>
        {xong && <button type="button" ref={nutTiep} className="nut chinh" onClick={() => tiep(!sai.length)}>{so + 1 >= SO_CAU_HAI || nghi() ? "Xem giỏ quả" : "Quả tiếp theo"}</button>}
      </div>

      <div className="hq-vuon">
        <div className="hq-cay">
          <TanCay />
          <ul className="hq-qua-ds" aria-label="Quả trên cây">
            {c.qua.map((n, k) => {
              const trang = xong && n === c.dapAn ? "dung" : sai.includes(n) ? "sai" : undefined;
              return <li key={n} style={{ "--lech": `${[10, -6, 12, -2, 14, 0][k]}px` } as CSSProperties}>
                <button type="button" className="hq-qua" data-kq={trang} data-loai={loai} aria-disabled={xong || trang === "sai" || undefined} onClick={() => hai(n)}
                  aria-label={`Quả số ${vs(n)}${trang === "sai" ? ", chưa phải" : trang === "dung" ? ", đúng" : ""}`}>
                  <svg viewBox="0 0 100 100" {...net} aria-hidden="true"><Qua loai={loai} /></svg>
                  <span data-dai={n >= 1000 || undefined}>{vs(n)}</span>
                  {trang && <i className="hq-dau">{trang === "dung" ? <BieuTuong ten="dung" co={22} /> : "chưa phải"}</i>}
                </button>
              </li>;
            })}
          </ul>
        </div>
        <div className="hq-goc">
          <svg className="hq-than" viewBox="0 0 80 100" preserveAspectRatio="none" aria-hidden="true"><path d="M22 0h36c-4 40 0 72 18 96H4C22 72 26 40 22 0z" fill={MAU.dat} stroke={MAU.muc} strokeWidth="2.5" vectorEffect="non-scaling-stroke" /></svg>
          <ConVat ma={be.conVat} co={64} />
          <Gio key={soQua} qua={Array.from({ length: soQua }, (_, k) => (k % 2 ? "cam" : "tao"))} />
        </div>
      </div>
    </section>
  );
}
