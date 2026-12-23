/** Trò chơi "Ong tìm hoa": so sánh hai bên rồi đưa ong tới bông mang dấu đúng. */
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { maMoi } from "../luu-tru/kieu-luu";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio } from "../luyen-tap/luot";
import { tiengDung, useDocTo } from "../thanh-phan/am-thanh";
import { ChuToan } from "../thanh-phan/ChuToan";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, DenGoiY, MAU, Sao } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { DAU, SO_LUOT, taoVanOng, TEN_DAU, type Dau, type Luot } from "./ong-logic";
import { dauMan, useGhiTroChoi } from "./useGhiTroChoi";
import "./OngTimHoa.css";

const net = { stroke: MAU.muc, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Con ong, vẽ trong ô 72×60, đầu quay sang phải */
const Ong = () => (
  <>
    <ellipse cx="27" cy="16" rx="9" ry="14" fill={MAU.troi} transform="rotate(-28 27 16)" />
    <ellipse cx="43" cy="14" rx="9" ry="14" fill={MAU.troi} transform="rotate(16 43 14)" />
    <path d="M13 37l-9 2 9 5z" fill={MAU.muc} />
    <ellipse cx="35" cy="39" rx="24" ry="17" fill={MAU.sao} />
    <path d="M24 24c-5 8-5 22 0 30M35 22c-4 10-4 24 0 34" fill="none" strokeWidth="6" />
    <circle cx="53" cy="35" r="13" fill={MAU.sao} />
    <path d="M52 23c-2-8 1-12 5-13M59 25c2-6 6-8 10-7" fill="none" />
    <circle cx="51" cy="33" r="2.6" fill={MAU.muc} stroke="none" /><circle cx="61" cy="33" r="2.6" fill={MAU.muc} stroke="none" />
    <path d="M51 40q5 5 10 0" fill="none" />
  </>
);
const MAU_HOA = [MAU.qua, MAU.troi, MAU.sao];
/** Bông hoa sáu cánh có thân và lá, dấu nằm giữa nhuỵ. Ô vẽ 100×140. */
const Hoa = ({ dau, mau }: { dau: string; mau: string }) => (
  <>
    <path d="M50 74v64" fill="none" stroke={MAU.la} strokeWidth="7" />
    <path d="M49 118C38 98 20 98 10 104c6 14 24 20 39 14zM51 108c8-18 26-20 37-14-5 15-22 21-37 14z" fill={MAU.la} />
    <g className="oh-canh">{[0, 60, 120, 180, 240, 300].map((g) => <ellipse key={g} cx="50" cy="20" rx="17" ry="20" fill={mau} transform={`rotate(${g} 50 50)`} />)}</g>
    <circle cx="50" cy="50" r="27" fill={MAU.nen} />
    <text x="50" y="65" fontSize="44" fontWeight="800" textAnchor="middle" fill={MAU.muc} stroke="none">{dau}</text>
  </>
);
const Nen = () => (
  <svg className="oh-doi" viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 50C50 14 130 20 190 52s140-6 210-30v68H0z" fill="#cfe3da" />
    <path d="M0 74c80-22 150-14 220 0s120-2 180-14v30H0z" fill={MAU.la} />
  </svg>
);

export const tranhOngTimHoa: ReactNode = <>
  <path d="M0 104q70-24 130-4t110-12v42H0z" fill={MAU.la} />
  <path d="M0 116h240v14H0z" fill={MAU.dat} />
  <g transform="translate(18 34) scale(.66)"><Hoa dau="<" mau={MAU.qua} /></g>
  <g transform="translate(90 40) scale(.66)"><Hoa dau="=" mau={MAU.troi} /></g>
  <g transform="translate(160 30) scale(.68)"><Hoa dau=">" mau={MAU.sao} /></g>
  <path d="M24 34c20-22 46 8 62-10s20-8 24-6" fill="none" strokeDasharray="4 7" />
  <g transform="translate(108 0) scale(.82)"><Ong /></g>
</>;

interface Van { id: string; luot: Luot[] }
const taoVan = (lop: Parameters<typeof taoVanOng>[0]): Van => ({ id: maMoi(), luot: taoVanOng(lop, Date.now()) });

export function OngTimHoa() {
  const { be, td } = useBe();
  const [van, datVan] = useState<Van | null>(null);
  const [i, datI] = useState(0);
  const [dung, datDung] = useState<boolean[]>([]);
  const [xong, datXong] = useState(false);
  const saoDau = useRef(0);
  const doc = useDocTo("T1-03");
  const het = () => hetGio(be.phutMoiNgay, td, ngayCua(new Date()));
  const batDau = () => { saoDau.current = td.sao; datVan(taoVan(be.lop)); datI(0); datDung([]); datXong(false); };

  if (!van) return (
    <section className="van oh-mo">
      <div className="van-khung">
        <div className="oh-canh-mo"><Nen /><svg viewBox="0 0 320 170" {...net} aria-hidden="true">
          {DAU.map((d, k) => <g key={d} transform={`translate(${10 + k * 105} 40) scale(.92)`}><Hoa dau={d} mau={MAU_HOA[k]} /></g>)}
          <g transform="translate(128 0) scale(.9)"><Ong /></g>
        </svg></div>
        <h2>Đưa ong tới {SO_LUOT} bông hoa nhé!</h2>
        <p>So hai bên, rồi chạm bông hoa có dấu đúng.</p>
        <button className="nut chinh to" onClick={batDau}>Thả ong</button>
      </div>
    </section>
  );
  if (xong) {
    const tot = dung.filter(Boolean).length;
    return (
      <section className="van oh-mo" aria-live="polite">
        <div className="van-khung">
          <div className="oh-canh-mo"><Nen /><svg viewBox="0 0 320 170" {...net} aria-hidden="true">
            {DAU.map((d, k) => <g key={d} transform={`translate(${10 + k * 105} 40) scale(.92)`}><Hoa dau={d} mau={MAU_HOA[k]} /></g>)}
            <g transform="translate(128 0) scale(.9)"><Ong /></g>
          </svg></div>
          <h2 ref={dauMan} tabIndex={-1}>Ong về tổ rồi!</h2>
          <p className="oh-diem">Con chọn đúng ngay <b>{tot}/{dung.length}</b> bông</p>
          <p className="oh-diem oh-sao"><Sao />Thêm <b>{td.sao - saoDau.current}</b> sao</p>
          {tot < dung.length && <p>Vườn sẽ nhắc con ôn lại chỗ chưa đúng.</p>}
          {het() ? <HetGio veVuon /> : <>
            <button className="nut chinh to" onClick={batDau}>Chơi thêm một ván</button>
            <Link className="nut phu" to="/tro-choi">Trò khác</Link>
          </>}
        </div>
      </section>
    );
  }
  const cuoi = i + 1 >= SO_LUOT || het();
  return <VuonHoa key={`${van.id}-${i}`} so={i} van={van} dung={dung} doc={doc} cuoi={cuoi} tiep={(ok) => {
    datDung((d) => [...d, ok]);
    if (cuoi) datXong(true); else datI(i + 1);
  }} />;
}

function VuonHoa({ so, van, dung, doc, cuoi, tiep }: { so: number; van: Van; dung: boolean[]; doc: ((s: string) => void) | null; cuoi: boolean; tiep: (dung: boolean) => void }) {
  const { be } = useBe();
  const ghi = useGhiTroChoi();
  const c = van.luot[so];
  const [sai, datSai] = useState<Dau[]>([]);
  const [xong, datXong] = useState(false);
  /** bông ong đang đậu, -1 là đang bay chờ */
  const [o, datO] = useState(-1);
  const tu = useRef(0);
  const dau = useRef<HTMLHeadingElement>(null), nutTiep = useRef<HTMLButtonElement>(null);
  const loi = `So sánh ${c.trai} và ${c.phai}. Con chọn lớn hơn, bé hơn hay bằng?`;

  useEffect(() => { tu.current = performance.now(); window.scrollTo(0, 0); dau.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { if (be.lop === 1 && be.amThanh) doc?.(loi); }, [!!doc]); // eslint-disable-line
  useEffect(() => { if (xong) nutTiep.current?.focus(); }, [xong]);

  const chon = (d: Dau) => {
    if (xong || sai.includes(d)) return;
    const ok = d === c.dapAn;
    datO(DAU.indexOf(d));
    ghi(c.nguon, { luotId: van.id, dung: ok, dapAnBe: d, lanThu: sai.length + 1, giay: (performance.now() - tu.current) / 1000 });
    tu.current = performance.now();
    if (ok) { if (be.amThanh) tiengDung(); return datXong(true); }
    datSai([...sai, d]);
  };
  const phim = (e: KeyboardEvent) => {
    const d = DAU.find((x) => x === e.key);
    if (d) { e.preventDefault(); chon(d); }
  };
  const dai = Math.max(c.trai.length, c.phai.length);

  return (
    <section className="van oh" data-dang-choi onKeyDown={phim}>
      <div className="van-khung oh-de">
        <div className="oh-hang">
          <h2 ref={dau} tabIndex={-1}>Chọn bông hoa đúng</h2>
          {doc && <button type="button" className="nut-tron" aria-label="Đọc to" onClick={() => doc(loi)}><BieuTuong ten="loa" /></button>}
        </div>
        <div className="oh-phep" data-dai={dai > 5 || undefined} data-xep={dai > 8 || undefined}>
          <p><span><ChuToan>{c.trai}</ChuToan></span></p>
          <span className="oh-o" data-kq={xong ? "dung" : undefined}>{xong ? c.dapAn : "?"}</span>
          <p><span><ChuToan>{c.phai}</ChuToan></span></p>
        </div>
        <ol className="oh-tien" aria-label={`Bông ${so + 1} trong ${SO_LUOT}`}>
          {Array.from({ length: SO_LUOT }, (_, k) => <li key={k} data-tt={k < dung.length ? (dung[k] ? "ngay" : "sau") : k === so && xong ? (sai.length ? "sau" : "ngay") : undefined} data-dang={k === so || undefined} />)}
        </ol>
      </div>

      <div className="oh-vuon">
        <Nen />
        <div className="oh-bay" style={{ left: `${((o < 0 ? 1 : o) + 0.5) * (100 / 3)}%` }} data-dau={o >= 0 || undefined} aria-hidden="true">
          <svg viewBox="0 0 72 60" {...net}><Ong /></svg>
        </div>
        <div className="oh-luong" role="group" aria-label="Chọn bông hoa mang dấu đúng">
          {DAU.map((d, k) => {
            const tt = xong && d === c.dapAn ? "dung" : sai.includes(d) ? "sai" : undefined;
            return <button type="button" key={d} data-tt={tt} aria-disabled={xong || sai.includes(d) || undefined} onClick={() => chon(d)} aria-label={`Dấu ${TEN_DAU[d]}${tt === "sai" ? ", chưa đúng" : ""}`}>
              <svg viewBox="0 0 100 140" {...net} aria-hidden="true"><Hoa dau={d} mau={MAU_HOA[k]} /></svg>
              <span>{tt === "dung" && <BieuTuong ten="dung" co={18} />}{tt === "sai" && <BieuTuong ten="sai" co={16} />}{TEN_DAU[d]}</span>
            </button>;
          })}
        </div>
      </div>

      <div aria-live="polite" className="oh-phan-hoi">
        {!xong && sai.length > 0 && <div className="loi goi-y"><DenGoiY /><div><b>Thử lại nhé</b>
          {(sai.length > 1 ? c.giaiThich : c.giaiThich.slice(0, 1)).map((g) => <p key={g}><ChuToan>{g}</ChuToan></p>)}</div></div>}
        {xong && <div className="loi dung"><Sao co={40} /><div><b><BieuTuong ten="dung" /> Đúng rồi!</b><p><ChuToan>{`${c.trai} ${c.dapAn} ${c.phai}`}</ChuToan></p></div></div>}
      </div>
      {xong && <button type="button" ref={nutTiep} className="nut chinh to" onClick={() => tiep(!sai.length)}>{cuoi ? "Về tổ" : "Bông tiếp theo"}</button>}
    </section>
  );
}
