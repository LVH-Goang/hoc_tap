/** Trò chơi "Siêu thị mini" (C9b): 5 lượt khách. Lấy hàng, rồi trả đủ tiền hoặc thối tiền. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { maMoi } from "../luu-tru/kieu-luu";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio } from "../luyen-tap/luot";
import { May, vs } from "../toan/cong-cu";
import { tiengDung, useDocTo } from "../thanh-phan/am-thanh";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, ConVat, DenGoiY, MAU, Sao, VatG } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { congGioTroChoi } from "./ghi-on-logic";
import { CAP, HANG, lopSieuThi, SO_DON, taoDon, taoGia, type Don, type Gia, type LopSieuThi, type MaHang } from "./sieu-thi-logic";
import { dauMan, useGhiTroChoi } from "./useGhiTroChoi";
import "./SieuThi.css";

const net = { stroke: MAU.muc, strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
/** Đồ chưa có trong bộ hình chung, cùng kiểu nét */
const VE_RIENG: Partial<Record<MaHang, ReactNode>> = {
  sua: <><path d="M13 17l5-9h12l5 9v27H13z" fill={MAU.nen} /><path d="M13 17h22M18 8l-1 9" fill="none" /><path d="M13 26h22v10H13z" fill={MAU.troi} /></>,
  banh: <><path d="M5 23c0-9 8-13 19-13s19 4 19 13c0 3-2 5-4 6v10H9V29c-2-1-4-3-4-6z" fill={MAU.sao} /><path d="M16 17l4 6M25 16l4 6M33 18l3 5" fill="none" /></>,
  but: <><path d="M8 40l3-11L33 7l8 8-22 22z" fill={MAU.qua} /><path d="M8 40l3-11 8 8z" fill={MAU.nen} /><path d="M29 11l8 8" fill="none" /></>,
};
const tenHang = (m: MaHang) => HANG.find((h) => h.ma === m)!.ten;
const Hang = ({ ma, co = 56 }: { ma: MaHang; co?: number }) => <svg width={co} height={co} viewBox="0 0 48 48" {...net} aria-hidden="true">{VE_RIENG[ma] ?? <VatG ma={ma} />}</svg>;
const KHACH = ["tho", "gau", "ech", "chim", "rua"];

interface Van { id: string; gia: Gia; don: Don[] }
function taoVan(lop: LopSieuThi): Van {
  const r = new May(`sieu-thi-${Date.now()}`, lop === 1 ? 10 : lop === 2 ? 1000 : 100000);
  const gia = taoGia(lop, r);
  return { id: maMoi(), gia, don: Array.from({ length: SO_DON }, (_, i) => taoDon(lop, gia, i, r)) };
}

/** Mái hiên sọc của cửa hàng */
const MaiHien = () => (
  <svg className="st-mai" viewBox="0 0 320 34" preserveAspectRatio="none" aria-hidden="true">
    {Array.from({ length: 10 }, (_, k) => <path key={k} d={`M${k * 32} 0h32v20a16 13 0 01-32 0z`} fill={k % 2 ? MAU.nen : MAU.qua} stroke={MAU.muc} strokeWidth="2" vectorEffect="non-scaling-stroke" />)}
  </svg>
);

export function SieuThi() {
  const { be, td } = useBe();
  const lop = lopSieuThi(be.lop);
  const [van, datVan] = useState<Van | null>(null);
  const [i, datI] = useState(0);
  const [dung, datDung] = useState<boolean[]>([]);
  const [xong, datXong] = useState(false);
  const saoDau = useRef(0);
  const doc = useDocTo("T1-04");
  const batDau = () => { saoDau.current = td.sao; datVan(taoVan(lop)); datI(0); datDung([]); datXong(false); };

  if (!van) return (
    <section className="van st-mo">
      <div className="van-khung">
        <MaiHien />
        <div className="st-chu-quay"><ConVat ma={be.conVat} co={96} /><span className="st-ke">{(["tao", "sua", "banh"] as const).map((m) => <Hang key={m} ma={m} />)}</span></div>
        <h2>Con bán hàng cho {SO_DON} lượt khách nhé!</h2>
        <ol className="st-cach">
          <li><Hang ma="tao" co={52} /><span>Lấy hàng</span></li>
          <li><span className="st-to" data-co={lop === 1 ? "xu" : "to"}>{lop === 1 ? "2" : lop === 2 ? "200" : vs(2000)}</span><span>Đếm tiền</span></li>
          <li><Sao co={52} /><span>Nhận sao</span></li>
        </ol>
        <button className="nut chinh to" onClick={batDau}>Mở cửa hàng</button>
      </div>
    </section>
  );
  if (xong) {
    const tot = dung.filter(Boolean).length;
    return (
      <section className="van st-mo" aria-live="polite">
        <div className="van-khung">
          <MaiHien />
          <div className="st-chu-quay"><ConVat ma={be.conVat} co={110} /></div>
          <h2 ref={dauMan} tabIndex={-1}>Đóng cửa hàng rồi!</h2>
          <p className="st-diem">Con tính đúng ngay <b>{tot}/{dung.length}</b> lượt khách</p>
          <p className="st-diem st-sao"><Sao />Thêm <b>{td.sao - saoDau.current}</b> sao</p>
          {tot < dung.length && <p>Vườn sẽ nhắc con ôn phép tính chưa đúng.</p>}
          {hetGio(be.phutMoiNgay, td, ngayCua(new Date())) ? <HetGio veVuon /> : <>
            <button className="nut chinh to" onClick={batDau}>Bán thêm một ván</button>
            <Link className="nut phu" to="/tro-choi">Trò khác</Link>
          </>}
        </div>
      </section>
    );
  }
  return <Khach key={`${van.id}-${i}`} so={i} van={van} lop={lop} doc={doc} tiep={(ok, dungSom) => {
    datDung((d) => [...d, ok]);
    if (dungSom || i + 1 >= SO_DON) datXong(true); else datI(i + 1);
  }} />;
}

function Khach({ so, van, lop, doc, tiep }: { so: number; van: Van; lop: LopSieuThi; doc: ((s: string) => void) | null; tiep: (dung: boolean, dungSom: boolean) => void }) {
  const { be, capNhat } = useBe();
  const ghi = useGhiTroChoi();
  const don = van.don[so], cap = CAP[lop], tien = (n: number) => `${vs(n)} ${cap.donVi}`;
  const [gio, datGio] = useState<MaHang[]>([]);
  const [buoc, datBuoc] = useState<"chon" | "tien">("chon");
  const [khay, datKhay] = useState<number[]>([]);
  const [soSai, datSoSai] = useState(0);
  const [xong, datXong] = useState(false);
  const [nhac, datNhac] = useState("");
  const tu = useRef(0), moKq = useRef(0), dungSom = useRef(false);
  const khayRef = useRef<HTMLDivElement>(null), viRef = useRef<HTMLDivElement>(null);
  const dau = useRef<HTMLHeadingElement>(null), nutTiep = useRef<HTMLButtonElement>(null);
  const tongKhay = khay.reduce((a, b) => a + b, 0);
  const du = don.mon.every((m) => gio.includes(m));

  const loi = buoc === "chon" ? `Khách muốn mua ${don.mon.map(tenHang).join(" và ")}. Con bấm vào hàng trên kệ.`
    : don.kieu === "tra" ? "Hàng trong túi hết bao nhiêu tiền? Con đặt đủ số tiền vào khay." : `Tiền hàng là ${tien(don.tong)}. Khách đưa ${tien(don.dua)}. Con đặt tiền thừa vào khay để trả lại.`;
  useEffect(() => { tu.current = performance.now(); dau.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); }, [buoc]);
  useEffect(() => { if (be.lop === 1 && be.amThanh) doc?.(loi); }, [buoc, !!doc]); // eslint-disable-line
  useEffect(() => { if (xong) nutTiep.current?.focus(); }, [xong]);

  const lay = (m: MaHang) => {
    if (!don.mon.includes(m)) return datNhac(`Khách không mua ${tenHang(m).toLowerCase()}. Con xem lại nhé.`);
    datNhac("");
    datGio((g) => (g.includes(m) ? g.filter((x) => x !== m) : [...g, m]));
  };
  const kiemTra = () => {
    const dung = tongKhay === don.dapAn;
    // Lần nào cũng ghi nhật ký và giờ học; chỉ lần đầu của mỗi lượt khách được tính vào ôn tập
    const td = ghi(don.on, { luotId: van.id, dung, dapAnBe: String(tongKhay), lanThu: soSai + 1, giay: (performance.now() - tu.current) / 1000 });
    tu.current = performance.now();
    dungSom.current = hetGio(be.phutMoiNgay, td, ngayCua(new Date()));
    if (dung) { if (be.amThanh) tiengDung(); moKq.current = performance.now(); return datXong(true); }
    datSoSai(soSai + 1);
  };
  const raQuay = () => {
    const giay = (performance.now() - tu.current) / 1000;
    capNhat((t) => congGioTroChoi(t, giay, new Date()));
    datBuoc("tien");
  };
  const boRa = (k: number) => {
    datKhay(khay.filter((_, x) => x !== k));
    // Đồng vừa bấm biến mất: sang đồng còn lại trong khay, hết thì về ví
    requestAnimationFrame(() => (khayRef.current?.querySelector<HTMLButtonElement>("ul button") ?? viRef.current?.querySelector<HTMLButtonElement>("button"))?.focus({ preventScroll: true }));
  };
  const phep = don.kieu === "thoi" ? `${vs(don.dua)} − ${vs(don.tong)} = ${vs(don.dapAn)}` : `${don.mon.map((m) => vs(van.gia[m])).join(" + ")} = ${vs(don.tong)}`;
  const goiY = `${don.kieu === "thoi" ? "Lấy tiền khách đưa trừ tiền hàng." : "Con cộng giá các món trong túi."} Trong khay ${tongKhay > don.dapAn ? "đang nhiều hơn" : "còn thiếu"}.`;
  const loaiTo = lop === 1 ? "xu" : "to";

  return (
    <section className="van st" data-dang-choi>
      <div className="van-khung st-quay">
        <MaiHien />
        <div className="st-khach">
          <ConVat ma={KHACH[so % KHACH.length]} co={72} />
          <div className="st-noi">
            <p><b>Khách {so + 1}/{SO_DON}</b></p>
            <p>{buoc === "chon" ? "Cho tôi mua:" : don.kieu === "thoi" ? <>Tôi đưa <b>{tien(don.dua)}</b></> : "Hết bao nhiêu tiền?"}</p>
          </div>
          {doc && <button type="button" className="nut-tron" aria-label="Đọc to" onClick={() => doc(loi)}><BieuTuong ten="loa" /></button>}
        </div>
        <ul className="st-phieu" aria-label={buoc === "chon" ? "Khách muốn mua" : "Hàng trong túi"}>
          {don.mon.map((m) => <li key={m} data-co={(buoc === "chon" && gio.includes(m)) || undefined}>
            <Hang ma={m} co={44} /><span>{tenHang(m)}</span>
            {buoc === "tien" ? <b>{vs(van.gia[m])}</b> : gio.includes(m) && <span className="st-tich"><BieuTuong ten="dung" co={20} /><span className="an">đã lấy</span></span>}
          </li>)}
        </ul>
        {buoc === "tien" && don.kieu === "thoi" && <p>Tiền hàng: <b>{tien(don.tong)}</b></p>}
      </div>

      {buoc === "chon" ? (
        <div className="van-khung st-lam">
          <h2 ref={dau} tabIndex={-1}>Lấy hàng trên kệ</h2>
          {lop === 3 && <p className="ghi-chu">Giá tính bằng đồng</p>}
          <ul className="st-hang">
            {HANG.map((h) => <li key={h.ma}><button type="button" data-ma={h.ma} aria-pressed={gio.includes(h.ma)} onClick={() => lay(h.ma)}>
              <Hang ma={h.ma} /><span>{h.ten}</span><small>{lop === 3 ? vs(van.gia[h.ma]) : tien(van.gia[h.ma])}</small>
            </button></li>)}
          </ul>
          <p className="st-nhac" aria-live="polite">{nhac}</p>
          <button type="button" className="nut chinh" disabled={!du} onClick={raQuay}>Ra quầy tính tiền</button>
        </div>
      ) : (
        <div className="van-khung st-lam">
          <h2 ref={dau} tabIndex={-1}>{don.kieu === "tra" ? "Đặt đủ tiền hàng vào khay" : "Trả lại tiền thừa"}</h2>
          <div className="st-khay" ref={khayRef} data-kq={xong ? "dung" : undefined}>
            <ul>{khay.map((n, k) => <li key={k}><button type="button" className="st-to" data-co={loaiTo} data-to={cap.to.indexOf(n)} disabled={xong} onClick={() => boRa(k)} aria-label={`Bỏ ${tien(n)} ra khỏi khay`}>{vs(n)}</button></li>)}</ul>
            <p aria-live="polite">Trong khay: <b>{tien(tongKhay)}</b></p>
          </div>
          {!xong && <>
            <div className="st-vi" ref={viRef} role="group" aria-label="Ví tiền, bấm để bỏ vào khay">
              {cap.to.map((n, k) => <button type="button" key={n} className="st-to" data-co={loaiTo} data-to={k} disabled={khay.length >= 20} onClick={() => datKhay([...khay, n])} aria-label={`Thêm ${tien(n)}`}>{vs(n)}</button>)}
            </div>
            <p className="ghi-chu">Bấm tiền trong khay để lấy ra.</p>
          </>}
          <div aria-live="polite" className="st-phan-hoi">
            {!xong && soSai > 0 && <div className="loi goi-y"><DenGoiY /><div><b>Thử lại nhé</b><p>{soSai > 1 ? `Cùng tính: ${phep}` : goiY}</p></div></div>}
            {xong && <div className="loi dung"><Sao co={40} /><div><b><BieuTuong ten="dung" /> Đúng rồi!</b><p>{phep}</p></div></div>}
          </div>
          {xong ? <button key="tiep" type="button" ref={nutTiep} className="nut chinh" onClick={() => { if (performance.now() - moKq.current >= 350) tiep(soSai === 0, dungSom.current); }}>{so + 1 >= SO_DON || dungSom.current ? "Đóng cửa hàng" : "Khách tiếp theo"}</button>
            : <button key="tra" type="button" className="nut chinh" disabled={!khay.length} onClick={kiemTra}>{don.kieu === "tra" ? "Trả tiền" : "Thối tiền"}</button>}
        </div>
      )}
    </section>
  );
}
