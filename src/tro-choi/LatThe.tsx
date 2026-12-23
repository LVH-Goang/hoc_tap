/** Trò chơi "Lật thẻ" (C9b): tìm thẻ lá (phép tính) và thẻ hoa (kết quả) thành một cặp. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { maMoi } from "../luu-tru/kieu-luu";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio } from "../luyen-tap/luot";
import { tiengDung, useDocTo } from "../thanh-phan/am-thanh";
import { ChuToan } from "../thanh-phan/ChuToan";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, Cay, ConVat, MAU, Sao } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { DAU, lat, SO_CAP, taoBan, type Cap, type The, type TrangThai } from "./lat-the-logic";
import { congGioTroChoi } from "./ghi-on-logic";
import { dauMan, useGhiTroChoi } from "./useGhiTroChoi";
import "./LatThe.css";

const net = { stroke: MAU.muc, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Hình ở lưng thẻ, ô 48×48: lá cho phép tính, hoa cho kết quả */
const Lung = ({ loai }: { loai: The["loai"] }) => loai === "phep"
  ? <><path d="M9 39C5 19 21 6 41 8c2 20-12 35-32 31z" fill={MAU.nen} /><path d="M9 39L31 18M18 30v-9M18 30h9" fill="none" /></>
  : <>{[0, 72, 144, 216, 288].map((g) => <ellipse key={g} cx="24" cy="12.5" rx="7" ry="8.5" fill={MAU.nen} transform={`rotate(${g} 24 24)`} />)}<circle cx="24" cy="24" r="6.5" fill={MAU.dat} /></>;
const HinhLung = ({ loai, co }: { loai: The["loai"]; co?: number }) => <svg viewBox="0 0 48 48" width={co} height={co} {...net} aria-hidden="true"><Lung loai={loai} /></svg>;

/** Tranh ở thẻ trò chơi, vẽ trong ô 240×130 */
export const tranhLatThe: ReactNode = <>
  <path d="M0 112h240v18H0z" fill={MAU.dat} />
  <g transform="rotate(-9 52 66)"><rect x="24" y="28" width="56" height="76" rx="10" fill={MAU.la} /><g transform="translate(28 42)"><Lung loai="phep" /></g></g>
  <g transform="rotate(-2 112 62)"><rect x="84" y="22" width="58" height="80" rx="10" fill={MAU.nen} /><text x="113" y="71" fontSize="21" fontWeight="800" textAnchor="middle" fill={MAU.muc} stroke="none">2 + 3</text></g>
  <g transform="rotate(6 178 64)"><rect x="148" y="26" width="58" height="78" rx="10" fill={MAU.nen} /><text x="177" y="78" fontSize="34" fontWeight="800" textAnchor="middle" fill={MAU.muc} stroke="none">5</text></g>
  <g transform="translate(188 8)"><Lung loai="so" /></g>
  <path d="M94 12l3-8M112 14V4M130 12l5-7" fill="none" />
</>;

interface Van { id: string; cap: Cap[]; the: The[] }

export function LatThe() {
  const { be, td } = useBe();
  const [van, datVan] = useState<Van | null>(null);
  const [kq, datKq] = useState<{ soCap: number; soLuot: number } | null>(null);
  const saoDau = useRef(0);
  const batDau = () => { saoDau.current = td.sao; datVan({ id: maMoi(), ...taoBan(be.lop, Date.now() % 1_000_000_000) }); datKq(null); };
  const nghi = () => hetGio(be.phutMoiNgay, td, ngayCua(new Date()));

  if (!van) return (
    <section className="van lt-mo">
      <div className="van-khung">
        <svg className="lt-tranh-mo" viewBox="0 0 240 130" {...net} aria-hidden="true">{tranhLatThe}</svg>
        <h2>Tìm {SO_CAP[be.lop]} cặp thẻ nhé!</h2>
        <ol className="lt-cach">
          <li><span className="lt-mau" data-loai="phep"><HinhLung loai="phep" co={40} /></span><span>Lật thẻ lá</span></li>
          <li><span className="lt-mau" data-loai="so"><HinhLung loai="so" co={40} /></span><span>Lật thẻ hoa</span></li>
          <li><Sao co={52} /><span>Đúng cặp</span></li>
        </ol>
        <button className="nut chinh to" onClick={batDau}>Chia thẻ</button>
      </div>
    </section>
  );
  if (kq) return (
    <section className="van lt-mo" aria-live="polite">
      <div className="van-khung">
        <div className="lt-ket"><ConVat ma={be.conVat} co={104} />{van.cap.slice(0, kq.soCap).map((_, k) => <Cay key={k} trangThai="vung" giong={k} co={36} />)}</div>
        <h2 ref={dauMan} tabIndex={-1}>{kq.soCap === van.cap.length ? "Vườn nở đủ hoa rồi!" : "Mình dừng ở đây nhé!"}</h2>
        <p className="lt-diem">Con tìm được <b>{kq.soCap}/{van.cap.length}</b> cặp sau <b>{kq.soLuot}</b> lượt lật</p>
        <p className="lt-diem lt-sao"><Sao />Thêm <b>{td.sao - saoDau.current}</b> sao</p>
        {nghi() ? <HetGio veVuon /> : <>
          <button className="nut chinh to" onClick={batDau}>Chơi thêm một ván</button>
          <Link className="nut phu" to="/tro-choi">Trò khác</Link>
        </>}
      </div>
    </section>
  );
  return <Ban key={van.id} van={van} nghi={nghi} het={(soCap, soLuot) => datKq({ soCap, soLuot })} />;
}

function Ban({ van, nghi, het }: { van: Van; nghi: () => boolean; het: (soCap: number, soLuot: number) => void }) {
  const { be, capNhat } = useBe();
  const ghi = useGhiTroChoi();
  const doc = useDocTo("T1-04");
  const [tt, datTt] = useState<TrangThai>(DAU);
  const tu = useRef(0), lanTruoc = useRef(performance.now()), nutTiep = useRef<HTMLButtonElement>(null);
  const du = tt.xong.length === van.cap.length;
  // Hết giờ học: để bé thấy cặp vừa tìm, rồi mới dừng
  const dungSom = tt.mo.length !== 1 && tt.soLuot > 0 && nghi();
  const ketThuc = du || dungSom;
  const huongDan = "Lật một thẻ lá và một thẻ hoa. Phép tính và kết quả đúng thì thành một cặp.";
  useEffect(() => { window.scrollTo(0, 0); }, []);
  useEffect(() => { if (be.lop === 1 && be.amThanh) doc?.(huongDan); }, [!!doc]); // eslint-disable-line
  useEffect(() => { if (ketThuc) nutTiep.current?.focus(); }, [ketThuc]);

  const bam = (i: number) => {
    if (ketThuc) return;
    const { tt: moi, ghi: g } = lat(tt, van.the, i);
    if (moi === tt) return;
    // Giờ học cộng theo mọi lượt lật, trúng hay trượt; ghi ôn và sao tính riêng ở dưới
    const bay = performance.now(), giayLat = (bay - lanTruoc.current) / 1000;
    lanTruoc.current = bay;
    capNhat((t) => congGioTroChoi(t, giayLat, new Date()));
    if (moi.mo.length === 1) tu.current = performance.now();
    datTt(moi);
    if (!g) return;
    if (be.amThanh) tiengDung();
    const c = van.cap[g.cap];
    if (g.dung !== null) ghi(c, { luotId: van.id, dung: g.dung, dapAnBe: c.ketQua, lanThu: 1, giay: (performance.now() - tu.current) / 1000, daCongGio: true });
  };
  const cuoi = tt.xong.length ? van.cap[tt.xong[tt.xong.length - 1]] : null;
  const chua = tt.mo.length === 2;

  return (
    <section className="van lt" data-dang-choi>
      <div className="van-khung lt-bang">
        <div className="lt-dau">
          <p ref={dauMan} tabIndex={-1}>Đã tìm <b>{tt.xong.length}/{van.cap.length}</b> cặp</p>
          {doc && <button type="button" className="nut-tron" aria-label="Đọc to cách chơi" onClick={() => doc(huongDan)}><BieuTuong ten="loa" /></button>}
        </div>
        <div className="lt-luong" aria-hidden="true">{van.cap.map((_, k) => <Cay key={k} trangThai={k < tt.xong.length ? "vung" : "moi"} giong={k} co={30} />)}</div>
        <p className="lt-loi" aria-live="polite" data-kq={chua ? "chua" : !tt.mo.length && cuoi ? "dung" : undefined}>
          {chua ? <><b>Thử lại nhé.</b> Nhớ chỗ hai thẻ này, rồi lật thẻ khác.</>
            : tt.mo.length === 1 ? (van.the[tt.mo[0]].loai === "phep" ? "Giờ tìm thẻ hoa mang kết quả." : "Giờ tìm thẻ lá có phép tính đó.")
              : cuoi ? <><BieuTuong ten="dung" co={22} /> <b>Đúng rồi!</b> <span className="lt-phep"><ChuToan>{`${cuoi.phep} = ${cuoi.ketQua}`}</ChuToan></span></>
                : "Lật một thẻ lá và một thẻ hoa."}
        </p>
        {ketThuc && <button type="button" ref={nutTiep} className="nut chinh" onClick={() => het(tt.xong.length, tt.soLuot)}>{du ? "Ngắm vườn hoa" : "Dừng ván"}</button>}
      </div>

      <ul className="lt-luoi" data-so={van.the.length} aria-label="Các thẻ">
        {van.the.map((t, i) => {
          const xong = tt.xong.includes(t.cap), ngua = xong || tt.mo.includes(i);
          return <li key={i}>
            <button type="button" className="lt-the" data-loai={t.loai} data-ngua={ngua || undefined} data-xong={xong || undefined} data-chua={(chua && tt.mo.includes(i)) || undefined}
              aria-disabled={xong || undefined} onClick={() => bam(i)}
              aria-label={ngua ? `${t.loai === "phep" ? "Phép tính" : "Kết quả"} ${t.chu.replace(/\{(\d+)\/(\d+)\}/g, "$1 phần $2")}${xong ? ", đã thành cặp" : ""}` : `Thẻ ${t.loai === "phep" ? "lá" : "hoa"} đang úp, số ${i + 1}`}>
              {ngua ? <span className="lt-mat" data-dai={t.chu.length > 7 && !t.chu.includes("{") || undefined}>
                <span><ChuToan>{t.chu}</ChuToan></span>
                {xong && <i className="lt-tich"><BieuTuong ten="dung" co={18} /></i>}
              </span> : <span className="lt-lung"><HinhLung loai={t.loai} /></span>}
            </button>
          </li>;
        })}
      </ul>
    </section>
  );
}
