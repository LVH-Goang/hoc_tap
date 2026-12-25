import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { BieuTuong, MAU } from "../thanh-phan/Ve";
import { CanhHoa, net, PhanHoi, useGiuTay, type ThuocTinhCongCu } from "./chung";
import { buocPhut, datGio, docGio, gio12, gioDo, keoPhut, lamTronGio, phutCua, quayVong } from "./tinh";
import "./cong-cu.css";

export function DongHo({ lop, doc }: ThuocTinhCongCu) {
  const [t, datT] = useState(3 * 60);
  const [do_, datDo] = useState<number | null>(null);
  const [cham, datCham] = useState<boolean | null>(null);
  const keo = useRef<"gio" | "phut" | null>(null);
  const tho = useRef(t); // giờ thô theo ngón tay khi kéo kim phút
  const chamNgoai = useRef(false); // chạm vào mặt đồng hồ (ngoài kim): chỉ xoay khi là một cái chạm, không phải vuốt cuộn
  const [dangOKim, datDangOKim] = useState(false);
  const nhac = useRef<HTMLDivElement>(null);
  // Màn hình rất thấp: lời nhắc có thể nằm dưới hàng nút chính, cuộn vừa đủ để bé thấy
  useEffect(() => { if (cham !== null) nhac.current?.scrollIntoView({ block: "nearest" }); }, [cham]);
  const mat = useGiuTay();
  const gocGio = t / 2, gocPhut = phutCua(t) * 6;
  const doi = (f: (t: number) => number) => { datT(f); datCham(null); };

  const viTri = (e: { clientX: number; clientY: number; currentTarget: SVGSVGElement }) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    return { goc: (Math.atan2(x, -y) * 180) / Math.PI + (x < 0 ? 360 : 0), xa: Math.hypot(x, y) / (r.width / 2) };
  };
  const xoay = (goc: number) => {
    if (keo.current !== "phut") return doi((t) => datGio(t, Math.round((goc - phutCua(t) / 2) / 30)));
    tho.current = keoPhut(tho.current, Math.round(goc / 6) % 60);
    doi(() => lamTronGio(tho.current, lop));
  };
  const batDau = (e: { clientX: number; clientY: number; currentTarget: SVGSVGElement }) => {
    const { goc, xa } = viTri(e);
    const gan = Math.abs(((goc - gocGio + 540) % 360) - 180) < 25 && xa < 0.5;
    keo.current = lop === 1 || gan ? "gio" : "phut";
    tho.current = t;
    xoay(goc);
  };
  const nhan = (e: PointerEvent<SVGSVGElement>) => {
    chamNgoai.current = e.pointerType === "touch" && !(e.target as Element).hasAttribute("data-cam");
    if (chamNgoai.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    batDau(e);
  };
  const phim = (kim: "gio" | "phut") => (e: KeyboardEvent) => {
    const chieu = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (!chieu) return;
    e.preventDefault();
    // Lớp 3 trở lên: mũi tên lên, xuống đi từng phút; trái, phải đi 5 phút
    const tungPhut = lop >= 3 && (e.key === "ArrowUp" || e.key === "ArrowDown");
    doi((t) => (kim === "gio" ? quayVong(t + 60 * chieu) : tungPhut ? quayVong(t + chieu) : buocPhut(t, chieu, lop)));
  };
  const nutChinh = () => {
    if (do_ !== null && cham !== true) datCham(t === do_);
    else { datDo(gioDo(t, lop)); datCham(null); }
  };
  const diem = (g: number, r: number) => [150 + r * Math.sin((g * Math.PI) / 180), 150 - r * Math.cos((g * Math.PI) / 180)];

  return <div className="cc-lam">
    <div className="cc-khung cc-dong-ho">
      {do_ !== null
        ? <p className="cc-de">Em xoay kim đến <b>{docGio(do_)}</b></p>
        : <p className="cc-de" aria-live={dangOKim ? "off" : "polite"}>{docGio(t)}</p>}
      <svg ref={mat} onFocus={() => datDangOKim(true)} onBlur={() => datDangOKim(false)} className="cc-mat" viewBox="0 0 300 300" {...net} strokeWidth="2" role="group" aria-label="Đồng hồ xoay kim"
        onClick={(e) => { if (chamNgoai.current) { batDau(e); keo.current = null; chamNgoai.current = false; } }}
        onPointerDown={nhan} onPointerMove={(e) => keo.current && xoay(viTri(e).goc)} onPointerUp={() => (keo.current = null)} onPointerCancel={() => (keo.current = null)}>
        <CanhHoa cx={150} cy={150} r={126} so={24} />
        <circle cx="150" cy="150" r="128" fill={MAU.nen} strokeWidth="2.500" />
        {Array.from({ length: 60 }, (_, i) => { const [x1, y1] = diem(i * 6, 120), [x2, y2] = diem(i * 6, i % 5 ? 116 : 112); return <path key={i} d={`M${x1} ${y1}L${x2} ${y2}`} strokeWidth={i % 5 ? 1.200 : 3} />; })}
        {Array.from({ length: 12 }, (_, i) => { const [x, y] = diem((i + 1) * 30, 95); return <text key={i} x={x} y={y} textAnchor="middle" dominantBaseline="central" fontSize="23" fontWeight="800" fill={MAU.muc} stroke="none">{i + 1}</text>; })}
        {/* Màu kim giống MatDongHo ở câu hỏi và bài giảng: kim ngắn (giờ) đỏ, kim dài (phút) xanh */}
        <g className="cc-kim" tabIndex={0} role="slider" aria-label="Kim giờ" aria-valuemin={1} aria-valuemax={12} aria-valuenow={gio12(t)} aria-valuetext={docGio(t)} onKeyDown={phim("gio")} transform={`rotate(${gocGio} 150 150)`}>
          <path d="M150 162V104" stroke={MAU.muc} strokeWidth="11" />
          <path d="M150 162V104" stroke={MAU.qua} strokeWidth="6" />
          <path data-cam d="M150 162V104" stroke="transparent" strokeWidth="40" />
        </g>
        {lop === 1
          ? <path d="M150 150V76" stroke={MAU.la} strokeWidth="6" />
          : <g className="cc-kim" tabIndex={0} role="slider" aria-label="Kim phút" aria-valuemin={0} aria-valuemax={59} aria-valuenow={phutCua(t)} aria-valuetext={docGio(t)} onKeyDown={phim("phut")} transform={`rotate(${gocPhut} 150 150)`}>
              <path d="M150 164V76" stroke={MAU.muc} strokeWidth="8" />
              <path d="M150 164V76" stroke={MAU.la} strokeWidth="4" />
              <path data-cam d="M150 130V76" stroke="transparent" strokeWidth="40" />
            </g>}
        <circle cx="150" cy="150" r="9" fill={MAU.sao} pointerEvents="none" />
      </svg>
    </div>
    <div className="cc-dk cc-kim-nut">
        <Buoc nhan="Kim giờ" mau="qua" lui={() => doi((t) => quayVong(t - 60))} toi={() => doi((t) => quayVong(t + 60))} />
        {lop > 1 && <Buoc nhan="Kim phút" mau="la" lui={() => doi((t) => buocPhut(t, -1, lop))} toi={() => doi((t) => buocPhut(t, 1, lop))} />}
    </div>
    {/* Chỗ nhắc có sẵn từ lúc ra câu đố, nằm dưới các nút xoay kim: hiện đúng, sai không làm nút nhảy chỗ */}
    {do_ !== null && <div ref={nhac} className="cc-cho-nhac">{cham === null ? <p>Xoay xong, em bấm nút Xong rồi.</p> : <PhanHoi dung={cham}>{cham ? "Đúng rồi! Em xem giờ giỏi quá." : `Thử lại nhé. Kim đang chỉ ${docGio(t)}.`}</PhanHoi>}</div>}
    <div className="cc-chan">
      {do_ !== null && <button className="nut phu" onClick={() => { datDo(null); datCham(null); }}>Xoay tự do</button>}
      {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(do_ !== null ? `Em xoay kim đến ${docGio(do_)}.` : `Đồng hồ chỉ ${docGio(t)}.`)}><BieuTuong ten="loa" /></button>}
      <button className="nut chinh" onClick={nutChinh}>{do_ === null ? "Đố em" : cham === true ? "Câu khác" : "Xong rồi"}</button>
    </div>
  </div>;
}

function Buoc({ nhan, mau, lui, toi }: { nhan: string; mau: "la" | "qua"; lui: () => void; toi: () => void }) {
  return <div className="cc-buoc" role="group" aria-label={nhan}>
    <button className="nut-tron" aria-label={`${nhan} lùi`} onClick={lui}><BieuTuong ten="lui" /></button>
    <b><i data-mau-kim={mau} />{nhan}</b>
    <button className="nut-tron" aria-label={`${nhan} tới`} onClick={toi}><BieuTuong ten="toi" /></button>
  </div>;
}
