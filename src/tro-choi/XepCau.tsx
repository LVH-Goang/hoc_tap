/** Trò "Xếp câu": chạm từng tiếng theo thứ tự thành câu, mỗi tiếng đặt xuống là ếch nhảy thêm một lá sen. */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router";
import { maMoi } from "../luu-tru/kieu-luu";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio } from "../luyen-tap/luot";
import { tiengDung, useDocTo } from "../thanh-phan/am-thanh";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, BinhTuoi, Cay, ConVat, DenGoiY } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { useGhiTroChoi } from "./useGhiTroChoi";
import { soDungDau, taoVanXep, xepDung, type CauXep } from "./xep-cau-logic";
import "./XepCau.css";

const net = { stroke: "var(--muc)", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const La = ({ x, y, r = 14, qua }: { x: number; y: number; r?: number; qua?: boolean }) =>
  <path d={`M${x} ${y}l${r} ${-r * 0.28}a${r} ${r * 0.45} 0 1 1 ${-r * 0.45} ${-r * 0.12}z`} fill={qua ? "var(--la)" : "var(--la-nhat)"} />;
const Hoa = ({ x, y }: { x: number; y: number }) => <g transform={`translate(${x} ${y})`}>
  {[0, 72, 144, 216, 288].map((g) => <circle key={g} cy="-7" r="6" fill="var(--qua)" transform={`rotate(${g})`} />)}
  <circle r="5" fill="var(--sao)" />
</g>;

/** Con suối: mỗi tiếng là một lá sen, ếch đứng ở lá của tiếng vừa đặt; đúng cả câu thì sang tới bờ hoa */
function Suoi({ so, dat, toi }: { so: number; dat: number; toi: boolean }) {
  // Câu dài thì lá xếp so le hai hàng, để lá vẫn đủ to mà đếm được
  const soLe = so > 6;
  const buoc = 244 / so, viTri = (i: number) => 58 + buoc * (i - 0.5), cao = (i: number) => (!soLe ? 72 : i % 2 ? 66 : 81);
  const x = toi ? 332 : dat ? viTri(dat) : 24;
  const y = toi ? 20 : dat ? cao(dat) - 40 : 32;
  return (
    <svg className="xc-suoi" viewBox="0 0 360 92" aria-hidden="true" {...net}>
      <rect x="-5" y="-5" width="370" height="102" fill="var(--troi)" stroke="none" />
      <path d="M-5 48c40-8 80 6 125 0s90-10 130 0 80 4 115-2v51H-5z" fill="var(--nen)" opacity="0.55" stroke="none" />
      <path d="M80 56q8-5 16 0M190 84q8-5 16 0M262 54q8-5 16 0" fill="none" />
      {Array.from({ length: so }, (_, i) => <La key={i} x={viTri(i + 1)} y={cao(i + 1)} r={Math.min(18, buoc * (soLe ? 0.75 : 0.46))} qua={i < dat} />)}
      <path d="M-5 58c24-6 48 2 52 16 3 10-2 18-6 23H-5z" fill="var(--dat)" /><path d="M-5 58c24-6 48 2 52 16-18-6-36-6-52-1z" fill="var(--la)" />
      <path d="M365 54c-28-8-56 2-58 20-2 10 4 18 10 23h48z" fill="var(--dat)" /><path d="M365 54c-28-8-56 2-58 20 18-8 38-8 58-3z" fill="var(--la)" />
      <Hoa x={348} y={32} /><path d="M348 40v20" fill="none" />
      <g className="xc-ech" style={{ transform: `translate(${x - 22}px, ${y}px)` }}><ConVat ma="ech" co={44} /></g>
    </svg>
  );
}

/** Tranh ở thẻ trò chơi, vẽ trong ô 240×130 */
export const tranhXepCau: ReactNode = <>
  <path d="M0 78c40-8 80 6 120 0s80-8 120 0v52H0z" fill="var(--nen)" opacity="0.6" stroke="none" />
  <La x={52} y={106} r={30} qua /><La x={122} y={112} r={30} qua /><La x={194} y={102} r={30} />
  <g transform="translate(94 56)"><ConVat ma="ech" co={58} /></g>
  {[["Bé", 20, -8], ["đi", 96, 4], ["học.", 164, -5]].map(([t, x, g]) => <g key={t} transform={`rotate(${g} ${+x + 28} 32)`}>
    <rect x={x as number} y="14" width="58" height="36" rx="10" fill="var(--nen)" />
    <text x={+x + 29} y="39" fontSize="21" fontWeight="800" textAnchor="middle" fill="var(--muc)" stroke="none">{t}</text>
  </g>)}
</>;

export function XepCau() {
  const [van, datVan] = useState(0);
  const { be } = useBe();
  return <Van key={`${be.id}-${van}`} vanMoi={van > 0} choiLai={() => datVan(van + 1)} />;
}

function Van({ choiLai, vanMoi }: { choiLai: () => void; vanMoi: boolean }) {
  const { be, td } = useBe();
  const [{ cau, luotId }] = useState(() => ({ cau: taoVanXep(be.lop, Date.now() % 1_000_000_000), luotId: maMoi() }));
  const [nghi, datNghi] = useState(() => hetGio(be.phutMoiNgay, td, ngayCua(new Date())));
  const [vi, datVi] = useState(0);
  const [kq, datKq] = useState<boolean[]>([]);

  if (nghi) return <HetGio veVuon />;
  if (vi >= cau.length) return <Xong dung={kq.filter(Boolean).length} tong={cau.length} choiLai={choiLai} />;
  return <Cau key={vi} nhanTieuDiem={vi > 0 || vanMoi} c={cau[vi]} vi={vi} tong={cau.length} kq={kq} luotId={luotId}
    ghiKq={(d) => datKq((k) => [...k, d])}
    sang={() => {
      if (vi + 1 < cau.length && hetGio(be.phutMoiNgay, td, ngayCua(new Date()))) return datNghi(true);
      datVi(vi + 1);
    }} />;
}

interface PropCau { nhanTieuDiem: boolean; c: CauXep; vi: number; tong: number; kq: boolean[]; luotId: string; ghiKq: (dung: boolean) => void; sang: () => void }

function Cau({ nhanTieuDiem, c, vi, tong, kq, luotId, ghiKq, sang }: PropCau) {
  const { be } = useBe();
  const ghi = useGhiTroChoi();
  // Đọc cả câu chỉ cho lớp nhỏ, bé chưa đọc thạo nghe rồi xếp. Mã V1-03: bài được đọc bằng giọng máy.
  const docMay = useDocTo("V1-03");
  const doc = be.lop <= 2 ? docMay : null;
  /** vị trí (trong c.the) của các thẻ đã đặt, theo thứ tự */
  const [dat, datDat] = useState<number[]>([]);
  const [lan, datLan] = useState(0);
  const [trung, datTrung] = useState(false);
  const [nhac, datNhac] = useState(false);
  const tu = useRef(performance.now()), moKq = useRef(0);
  const nut = useRef<HTMLButtonElement>(null), dau = useRef<HTMLHeadingElement>(null);
  const the = useRef<(HTMLButtonElement | null)[]>([]);
  const het = lan >= 2 && !trung;
  const khoa = trung || het;
  const du = dat.length === c.the.length;
  const chu = dat.map((i) => c.the[i]);

  useEffect(() => { if (nhanTieuDiem) dau.current?.focus({ preventScroll: true }); }, []); // eslint-disable-line
  useEffect(() => { if (be.lop === 1 && be.amThanh) doc?.(c.cau); }, [!!doc]); // eslint-disable-line
  useEffect(() => {
    if (!du && !khoa) return;
    if (khoa) moKq.current = performance.now();
    nut.current?.focus({ preventScroll: true });
    nut.current?.scrollIntoView({ block: "nearest" });
  }, [du, khoa]);

  const them = (i: number) => { if (!khoa && !dat.includes(i)) { datDat([...dat, i]); datNhac(false); } };
  const bo = (i: number) => {
    if (khoa) return;
    datDat(dat.filter((x) => x !== i));
    the.current[i]?.focus({ preventScroll: true });
  };
  const kiemTra = () => {
    if (!du || khoa) return;
    const dung = xepDung(c, chu);
    ghi(c.nguon, { luotId, dung, dapAnBe: chu.join(" "), lanThu: lan + 1, giay: (performance.now() - tu.current) / 1000 });
    if (!lan) ghiKq(dung);
    datLan(lan + 1);
    if (dung) { datTrung(true); if (be.amThanh) tiengDung(); return; }
    // Giữ lại phần đầu đã đúng, các tiếng còn lại trả về cho bé xếp lại
    if (lan) return;
    const giu = dat.slice(0, soDungDau(c, chu));
    datDat(giu); datNhac(true);
    // Nút "Xong rồi" vừa bị khoá: đưa tiêu điểm về thẻ đầu tiên còn phải xếp
    the.current[c.the.findIndex((_, i) => !giu.includes(i))]?.focus({ preventScroll: true });
  };
  const tiep = () => { if (performance.now() - moKq.current >= 350) sang(); }; // bấm đúp không được bỏ qua đáp án

  return (
    <section className="van xc" data-dang-choi onKeyDown={(e) => { if (e.key === "Backspace" && dat.length) { e.preventDefault(); bo(dat[dat.length - 1]); } }}>
      <div className="xc-canh">
        <Suoi so={c.the.length} dat={dat.length} toi={trung} />
        <ol className="xc-moc" aria-label={`Đã xếp đúng ngay ${kq.filter(Boolean).length} trên ${tong} câu`}>
          {Array.from({ length: tong }, (_, i) => <li key={i} data-tt={i < kq.length ? (kq[i] ? "hoa" : "la") : undefined} data-dang={i === vi || undefined} />)}
        </ol>
      </div>
      <div className="xc-de">
        <div>
          <h2 ref={dau} tabIndex={-1}>Xếp thành câu</h2>
          <p>Câu {vi + 1}/{tong}</p>
          <p><span>Chữ hoa đứng đầu,</span> <span>dấu chấm đứng cuối</span></p>
        </div>
        {doc && <button type="button" className="nut-tron" aria-label="Nghe cả câu" onClick={() => doc(c.cau)}><BieuTuong ten="loa" /></button>}
      </div>

      <div className="xc-khay" data-tt={trung ? "dung" : het ? "xem" : undefined}>
        <ol aria-label="Câu của con">
          {(het ? c.dapAn[0] : chu).map((t, k) => <li key={het ? `x${k}` : dat[k]}>
            {khoa ? <span className="xc-tieng">{t}</span>
              : <button type="button" className="xc-tieng" aria-label={`${t}, bỏ ra`} onClick={() => bo(dat[k])}>{t}</button>}
          </li>)}
          {!khoa && !du && <li className="xc-cho" aria-hidden="true" />}
        </ol>
      </div>

      {!khoa && <ul className="xc-kho" aria-label="Các tiếng để chọn">
        {c.the.map((t, i) => <li key={i}>
          <button ref={(el) => { the.current[i] = el; }} type="button" className="xc-tieng" aria-disabled={dat.includes(i) || undefined} onClick={() => them(i)}>{t}</button>
        </li>)}
      </ul>}

      <div aria-live="polite">
        {nhac && !khoa && <div className="loi goi-y"><DenGoiY /><div><b>Thử lại nhé</b><p>{dat.length ? "Mấy tiếng đầu đã đúng chỗ. Con xếp tiếp phần còn lại." : "Tìm tiếng viết hoa để mở đầu câu."}</p></div></div>}
        {khoa && <div className={`loi ${trung ? "dung" : "giai-thich"}`}><div><b>{trung ? <><BieuTuong ten="dung" /> Đúng rồi!</> : "Mình cùng đọc câu đúng nhé"}</b><p>{trung ? "Ếch đã qua suối. Con đọc to câu vừa xếp nhé." : "Đọc to câu ở trên, rồi sang câu tiếp."}</p></div></div>}
      </div>

      <footer className="chan">
        {khoa ? <button key="tiep" ref={nut} type="button" className="nut chinh" onClick={tiep}>{vi + 1 < tong ? "Câu tiếp" : "Xem kết quả"}</button>
          : <button key="kiem" ref={nut} type="button" className="nut chinh" disabled={!du} onClick={kiemTra}>Xong rồi</button>}
      </footer>
    </section>
  );
}

function Xong({ dung, tong, choiLai }: { dung: number; tong: number; choiLai: () => void }) {
  const dau = useRef<HTMLHeadingElement>(null);
  useEffect(() => { dau.current?.focus({ preventScroll: true }); }, []);
  return (
    <section className="van xc">
      <div className="van-khung xc-ket">
        <div className="xc-thuong"><Cay trangThai={dung >= tong * 0.8 ? "vung" : "dang-luyen"} co={120} /><ConVat ma="ech" co={96} /><BinhTuoi co={64} /></div>
        <h2 ref={dau} tabIndex={-1}>Ếch cảm ơn con!</h2>
        <p className="xc-diem"><b>{dung} / {tong}</b> câu xếp đúng ngay lần đầu</p>
        <p>Nghỉ mắt một chút rồi chơi tiếp cũng được.</p>
        <button type="button" className="nut chinh" onClick={choiLai}>Chơi ván mới</button>
        <Link className="nut phu" to="/tro-choi">Chọn trò khác</Link>
      </div>
    </section>
  );
}
