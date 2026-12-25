/** Trò chơi "Đoàn tàu số": 5 chuyến tàu, nối các toa theo đúng thứ tự rồi cho tàu chạy. */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { maMoi } from "../luu-tru/kieu-luu";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio } from "../luyen-tap/luot";
import { tiengDung, useDocTo } from "../thanh-phan/am-thanh";
import { ChuToan } from "../thanh-phan/ChuToan";
import { BieuTuong, CON_VAT, DenGoiY, Sao } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { SO_CHUYEN, taoVanTau, type Chuyen } from "./doan-tau-logic";
import { DauTro, ManKet, ManMo } from "./KhungTro";
import { MAU, net } from "./mau";
import { useGhiTroChoi } from "./useGhiTroChoi";
import "./DoanTau.css";


const banh = (x: number, y: number, r: number) => <><circle cx={x} cy={y} r={r} fill={MAU.muc} /><circle cx={x} cy={y} r={r / 3} fill={MAU.nen} stroke="none" /></>;

/** Đầu tàu quay sang trái, người lái ngồi trong buồng. Ô vẽ 96×80. */
const DauMay = ({ lai }: { lai: ReactNode }) => (
  <>
    <path d="M14 30V14H10V8h20v6h-4v16z" fill={MAU.muc} />
    <path d="M6 30h48v32H6z" fill={MAU.qua} />
    <path d="M22 30v32M38 30v32" fill="none" />
    <path d="M50 12h40v50H50z" fill={MAU.la} />
    <path d="M46 6h48v8H46z" fill={MAU.sao} />
    <rect x="55" y="18" width="30" height="28" rx="6" fill={MAU.nen} />
    <g transform="translate(57 19) scale(.41)">{lai}</g>
    <path d="M6 54L0 70h16z" fill={MAU.sao} />
    <path d="M10 62h82v6H10z" fill={MAU.sao} />
    {banh(24, 70, 8)}{banh(46, 72, 6)}{banh(74, 68, 10)}
  </>
);
const Khoi = () => <><circle cx="16" cy="3" r="5" fill={MAU.nen} /><circle cx="30" cy="-6" r="7" fill={MAU.nen} /><circle cx="48" cy="-12" r="9" fill={MAU.nen} /></>;
const Toa = ({ so, x, y, mau }: { so: string; x: number; y: number; mau: string }) => (
  <g transform={`translate(${x} ${y})`}>
    <path d="M-10 30h10" fill="none" />
    <rect width="34" height="38" rx="7" fill={mau} />
    <text x="17" y="28" fontSize="24" fontWeight="800" textAnchor="middle" fill={MAU.muc} stroke="none">{so}</text>
    {banh(8, 41, 6)}{banh(26, 41, 6)}
  </g>
);

/** Cảnh tàu chạy, ô 240×130, dùng cho thẻ trò chơi, màn mở và màn kết */
const CanhTau = ({ lai, toa }: { lai: ReactNode; toa: string[] }) => <>
  <path d="M-360 92q60-30 120-8t120-8t120 8t120-8t120 8t120-8t120 8v400H-360z" fill={MAU["la-non"]} />
  <path d="M-400 110h1040v400H-400z" fill={MAU.dat} />
  <g transform="translate(14 36)"><DauMay lai={lai} /><Khoi /></g>
  {toa.map((t, k) => <Toa key={t} so={t} x={116 + k * 42} y={61} mau={[MAU.sao, MAU.troi, MAU.nen][k]} />)}
</>;
export const tranhDoanTau: ReactNode = <CanhTau lai={CON_VAT[2].ve} toa={["1", "2", "3"]} />;

const Doi = () => (
  <svg className="dt-doi" viewBox="0 0 400 90" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 62C60 20 120 24 180 56s130 0 220-24v58H0z" fill={MAU["la-non"]} />
    <path d="M0 80c70-24 130-24 200-6s130 4 200-12v28H0z" fill={MAU.la} />
  </svg>
);
/** Ba cột bậc thang: bé đến lớn thì cao dần, ngược lại thì thấp dần */
const BacThang = ({ tang }: { tang: boolean }) => (
  <svg width="52" height="40" viewBox="0 0 52 40" {...net} aria-hidden="true">
    {[0, 1, 2].map((i) => { const b = tang ? i : 2 - i, h = 12 + b * 11; return <rect key={i} x={3 + i * 17} y={38 - h} width="12" height={h} rx="3" fill={[MAU.sao, MAU.qua, MAU.la][b]} />; })}
  </svg>
);
const chieu = (tang: boolean) => (tang ? "Từ bé đến lớn" : "Từ lớn đến bé");

interface Van { id: string; chuyen: Chuyen[] }
const taoVan = (lop: Parameters<typeof taoVanTau>[0]): Van => ({ id: maMoi(), chuyen: taoVanTau(lop, Date.now()) });

export function DoanTau() {
  const { be, td } = useBe();
  const [van, datVan] = useState<Van | null>(null);
  const [i, datI] = useState(0);
  const [dung, datDung] = useState<boolean[]>([]);
  const [xong, datXong] = useState(false);
  const saoDau = useRef(0);
  const doc = useDocTo("T1-03");
  const het = () => hetGio(be.phutMoiNgay, td, ngayCua(new Date()));
  const batDau = () => { saoDau.current = td.sao; datVan(taoVan(be.lop)); datI(0); datDung([]); datXong(false); };
  const lai = CON_VAT.find((c) => c.ma === be.conVat)?.ve ?? CON_VAT[0].ve;

  if (!van) return (
    <ManMo ten="Đoàn tàu số" tranh={<svg viewBox="0 0 240 130" {...net} aria-hidden="true"><CanhTau lai={lai} toa={["3", "1", "2"]} /></svg>} tieuDe={<>Con lái tàu {SO_CHUYEN} chuyến nhé!</>}>
      <p>Nối các toa theo đúng thứ tự.</p>
      <button className="nut chinh to" onClick={batDau}>Lên tàu</button>
    </ManMo>
  );
  if (xong) {
    const tot = dung.filter(Boolean).length;
    return (
      <ManKet ten="Đoàn tàu số" kq={dung} tong={SO_CHUYEN} dat={false} tieuDe="Tàu về ga rồi!" tranh={<svg viewBox="0 0 240 130" {...net} aria-hidden="true"><CanhTau lai={lai} toa={["1", "2", "3"]} /></svg>}
        diem={<>Con xếp đúng ngay <b>{tot}/{dung.length}</b> chuyến</>} sao={td.sao - saoDau.current} nghi={het()} nut="Lái thêm một ván" choiLai={batDau}>
        {tot < dung.length && <p>Vườn sẽ nhắc con ôn lại chỗ chưa đúng.</p>}
      </ManKet>
    );
  }
  const cuoi = i + 1 >= SO_CHUYEN || het();
  return <Ga key={`${van.id}-${i}`} so={i} van={van} kq={dung} lai={lai} doc={doc} cuoi={cuoi} tiep={(ok) => {
    datDung((d) => [...d, ok]);
    if (cuoi) datXong(true); else datI(i + 1);
  }} />;
}

function Ga({ so, van, kq, lai, doc, cuoi, tiep }: { so: number; van: Van; kq: boolean[]; lai: ReactNode; doc: ((s: string) => void) | null; cuoi: boolean; tiep: (dung: boolean) => void }) {
  const { be } = useBe();
  const ghi = useGhiTroChoi();
  const c = van.chuyen[so], n = c.toa.length;
  const [noi, datNoi] = useState<string[]>([]);
  const [soSai, datSoSai] = useState(0);
  const [cham, datCham] = useState(false);
  const [xong, datXong] = useState(false);
  const tu = useRef(0);
  const goc = useRef<HTMLElement>(null), dau = useRef<HTMLHeadingElement>(null), nutTiep = useRef<HTMLButtonElement>(null), nutChay = useRef<HTMLButtonElement>(null);
  const loi = `Con nối các toa theo thứ tự ${chieu(c.tang).toLowerCase()}.`;

  useEffect(() => { tu.current = performance.now(); window.scrollTo(0, 0); dau.current?.focus({ preventScroll: true }); }, []);
  useEffect(() => { if (be.lop === 1 && be.amThanh) doc?.(loi); }, [!!doc]); // eslint-disable-line
  useEffect(() => { if (xong) nutTiep.current?.focus(); }, [xong]);
  // Sai thì nút "Cho tàu chạy" khoá lại: đưa bàn phím sang toa đứng nhầm
  useEffect(() => { if (soSai) goc.current?.querySelector<HTMLButtonElement>('.dt-toa[data-tt="sai"]')?.focus({ preventScroll: true }); }, [soSai]);

  /** Nút vừa bấm biến mất: đưa bàn phím sang toa còn lại, hết toa thì sang nút cho chạy. Làm ngay lúc vẽ xong, không đợi khung hình sau: bấm phím nhanh sẽ trúng nhầm toa */
  const canTheo = useRef(false);
  const theoSau = () => { canTheo.current = true; };
  useLayoutEffect(() => {
    if (!canTheo.current) return;
    canTheo.current = false;
    (goc.current?.querySelector<HTMLButtonElement>(".dt-ga button") ?? nutChay.current)?.focus({ preventScroll: true });
  }, [noi]);
  const them = (t: string) => { datCham(false); datNoi((d) => (d.includes(t) ? d : [...d, t])); theoSau(); };
  const bo = (t: string) => { datCham(false); datNoi((d) => d.filter((x) => x !== t)); theoSau(); };
  const chay = () => {
    const ok = noi.every((t, k) => t === c.dapAn[k]);
    ghi(c.nguon, { luotId: van.id, dung: ok, dapAnBe: noi.join("; "), lanThu: soSai + 1, giay: (performance.now() - tu.current) / 1000 });
    tu.current = performance.now();
    if (ok) { if (be.amThanh) tiengDung(); return datXong(true); }
    datCham(true);
    datSoSai(soSai + 1);
  };
  const conLai = c.toa.filter((t) => !noi.includes(t));
  const dai = Math.max(...c.toa.map((t) => t.length));

  return (
    <>
    <DauTro ten="Đoàn tàu số" buoc={<>Chuyến {so + 1}/{SO_CHUYEN}</>} kq={kq} tong={SO_CHUYEN} />
    <section className="van dt" data-dang-choi ref={goc}>
      <div className="van-khung dt-bang">
        <BacThang tang={c.tang} />
        <div className="dt-lenh">
          <p>Xếp toa tàu</p>
          <h2 ref={dau} tabIndex={-1}>{chieu(c.tang)}</h2>
        </div>
        {doc && <button type="button" className="nut-tron" aria-label="Đọc to" onClick={() => doc(loi)}><BieuTuong ten="loa" /></button>}
      </div>

      <div className="dt-duong" data-kq={xong ? "dung" : undefined}>
        <Doi />
        <ol className="dt-tau" data-so={n} data-dai={dai > 7 || undefined} aria-label="Đoàn tàu, toa đầu đứng trước">
          <li className="dt-may"><svg viewBox="-4 -22 100 102" {...net} aria-hidden="true"><DauMay lai={lai} />{xong && <g className="dt-khoi"><Khoi /></g>}</svg></li>
          {Array.from({ length: n }, (_, k) => {
            const t = noi[k], tt = xong ? "dung" : cham && t !== c.dapAn[k] ? "sai" : undefined;
            return <li key={k}>
              {t ? <button type="button" className="dt-toa" data-mau={c.toa.indexOf(t)} data-tt={tt} disabled={xong} onClick={() => bo(t)} aria-label={`Toa ${k + 1}: ${t.replace(/[{}]/g, "")}${tt === "sai" ? ", chưa đúng chỗ" : ""}. Bấm để tháo ra`}>
                <ChuToan>{t}</ChuToan>
              </button> : <span className="dt-toa dt-trong" data-toi={k === noi.length || undefined}><span aria-hidden="true">{k + 1}</span><span className="an">Toa {k + 1} còn trống</span></span>}
            </li>;
          })}
        </ol>
      </div>

      {!xong && <div className="dt-ga" role="group" aria-label="Sân ga, bấm toa để nối vào tàu">
        {conLai.length ? conLai.map((t) => <button type="button" key={t} className="dt-toa" data-mau={c.toa.indexOf(t)} onClick={() => them(t)}><ChuToan>{t}</ChuToan></button>)
          : <p>Đủ toa rồi! Muốn đổi thì bấm vào toa trên tàu.</p>}
      </div>}

      <div aria-live="polite" className="dt-phan-hoi">
        {!xong && cham && <div className="loi goi-y"><DenGoiY /><div><b>Thử lại nhé</b>
          {(soSai > 1 ? c.giaiThich.slice(1) : c.giaiThich.slice(0, 1)).map((g) => <p key={g}><ChuToan>{g}</ChuToan></p>)}
          <p>Toa viền đứt đang đứng chưa đúng chỗ.</p></div></div>}
        {xong && <div className="loi dung"><Sao co={40} /><div><b><BieuTuong ten="dung" /> Đúng rồi!</b><p><ChuToan>{c.dapAn.join(c.tang ? " < " : " > ")}</ChuToan></p></div></div>}
      </div>

      {xong ? <button type="button" ref={nutTiep} className="nut chinh to" onClick={() => tiep(soSai === 0)}>{cuoi ? "Về ga" : "Chuyến tiếp theo"}</button>
        : <button type="button" ref={nutChay} className="nut chinh to" disabled={noi.length < n || cham} onClick={chay}>Cho tàu chạy</button>}
    </section>
    </>
  );
}
