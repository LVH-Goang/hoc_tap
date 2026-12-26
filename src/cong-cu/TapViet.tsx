/** Tập viết (lớp 1, 2): tô theo nét mờ. Chỉ luyện tay: không chấm, không sao, không lưu nét vẽ. */
import { useRef, useState, type PointerEvent } from "react";
import { NhomChon } from "../thanh-phan/NhomChon";
import { BieuTuong } from "../thanh-phan/Ve";
import type { ThuocTinhCongCu } from "./chung";
import { CHU_CAI, CHU_SO, choDatSo, diemCuaNet, muiTen, type ChuViet } from "./net-chu";
import "./cong-cu.css";

const BO = { chu: { ds: CHU_CAI, ten: "Chữ" }, so: { ds: CHU_SO, ten: "Số" } };
type MaBo = keyof typeof BO;

export function TapViet({ doc }: ThuocTinhCongCu) {
  const [bo, datBo] = useState<MaBo>("chu");
  const [vi, datVi] = useState(0);
  /** Tăng lên để xoá làm lại: bảng viết được dựng mới */
  const [lan, datLan] = useState(0);
  const khung = useRef<HTMLDivElement>(null);
  const { ds, ten } = BO[bo];
  const chu = ds[vi];
  const tenChu = `${ten} ${chu.chu}`;
  const di = (buoc: number) => datVi((vi + buoc + ds.length) % ds.length);

  return <div className="cc-lam cc-tap-viet">
    <div className="cc-khung" ref={khung}>
      <h2 className="cc-so-to" aria-live="polite">{tenChu}</h2>
      <BangViet key={`${chu.chu}-${lan}`} chu={chu} ten={tenChu} />
    </div>
    <div className="cc-chan">
      <button className="nut-tron" aria-label={`${ten} trước`} title={`${ten} trước`} onClick={() => di(-1)}><BieuTuong ten="lui" /></button>
      <button className="nut" onClick={() => datLan(lan + 1)}>Làm lại</button>
      {doc && <button className="nut-tron" aria-label={`Đọc tên ${ten.toLowerCase()}`} onClick={() => doc(chu.doc)}><BieuTuong ten="loa" /></button>}
      <button className="nut chinh" onClick={() => di(1)}>{ten} sau</button>
    </div>
    <div className="cc-chon-o">
      <NhomChon nhan="Tập viết gì" lop="cc-chon" giaTri={bo} muc={[{ giaTri: "chu", noiDung: "Chữ cái" }, { giaTri: "so", noiDung: "Chữ số" }]} onChon={(v) => { datBo(v); datVi(0); }} />
      <div className="cc-ds-chu" role="group" aria-label={`Chọn ${ten.toLowerCase()}`}>
        {ds.map((x, i) => <button key={x.chu} type="button" aria-pressed={i === vi} aria-label={`${ten} ${x.chu}`}
          onClick={() => { datVi(i); khung.current?.scrollIntoView({ block: "nearest" }); }}>{x.chu}</button>)}
      </div>
    </div>
  </div>;
}

/** Đường kẻ ô li, kéo dài quá khung để khung rộng hẹp thế nào cũng kín */
const KE_NGANG = [20, 40, 60, 80, 100, 120, 160, 180, 200, 220];
const KE_DOC = Array.from({ length: 21 }, (_, i) => i * 20 - 100);

function BangViet({ chu, ten }: { chu: ChuViet; ten: string }) {
  const [nets, datNets] = useState<string[]>([]);
  /** Số lần bấm xem mẫu; 0 là không chiếu */
  const [xem, datXem] = useState(0);
  const tay = useRef<number | null>(null);
  const xs = chu.net.flatMap((d) => diemCuaNet(d).map(([x]) => x));
  const giua = (Math.min(...xs) + Math.max(...xs)) / 2;
  const so = choDatSo(chu.net);

  const diem = (e: PointerEvent<SVGSVGElement>) => {
    const m = e.currentTarget.getScreenCTM();
    if (!m) return null;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
  };
  const dat = (e: PointerEvent<SVGSVGElement>) => {
    // chỉ một ngón một lúc, bỏ chuột phải
    if (tay.current !== null || e.button !== 0) return;
    const p = diem(e);
    if (!p) return;
    e.preventDefault();
    tay.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    datXem(0);
    // chấm một cái cũng ra mực
    datNets((cu) => [...cu, `M${p}L${p}`]);
  };
  const keo = (e: PointerEvent<SVGSVGElement>) => {
    if (e.pointerId !== tay.current) return;
    const p = diem(e);
    if (p) datNets((cu) => [...cu.slice(0, -1), `${cu[cu.length - 1]}L${p}`]);
  };
  const nhac = (e: PointerEvent<SVGSVGElement>) => { if (e.pointerId === tay.current) tay.current = null; };

  return <>
    <svg className="cc-bang-viet" viewBox={`${giua - 70} 20 140 196`} role="img" aria-label={`${ten}, ${chu.net.length} nét. Tô theo nét mờ bằng ngón tay, chuột hoặc bút.`}
      onPointerDown={dat} onPointerMove={keo} onPointerUp={nhac} onPointerCancel={nhac} onLostPointerCapture={nhac} onContextMenu={(e) => e.preventDefault()}>
      <g className="cc-ke">
        {KE_DOC.map((x) => <path key={x} d={`M${x} -100V340`} />)}
        {KE_NGANG.map((y) => <path key={y} d={`M-100 ${y}H300`} />)}
        <path className="cc-chan-chu" d="M-100 140H300" />
      </g>
      {chu.net.map((d, i) => <path key={i} className="cc-net-mo" d={d} />)}
      {chu.net.map((d, i) => <path key={i} className="cc-net-tim" d={d} />)}
      {xem > 0 && <g key={xem}>{chu.net.map((d, i) => <path key={i} className="cc-net-chay" d={d} pathLength={1} style={{ animationDelay: `${i * 1.1}s` }} />)}</g>}
      {chu.net.map((d, i) => {
        const m = muiTen(d, 15);
        return m && <path key={i} className="cc-mui-ten" d="M-3 -4.5L5 0L-3 4.5z" transform={`translate(${m.x} ${m.y}) rotate(${m.goc})`} />;
      })}
      {nets.map((d, i) => <path key={i} className="cc-muc" d={d} />)}
      {so.map(([x, y], i) => <g key={i} className="cc-so-net" data-dau={i === 0}>
        {/* số bị dời thì nối về đúng chỗ đặt bút */}
        <path d={`M${diemCuaNet(chu.net[i])[0].join(" ")}L${x} ${y}`} />
        <circle cx={x} cy={y} r="6" /><text x={x} y={y} dy=".36em">{i + 1}</text>
      </g>)}
    </svg>
    <button className="nut" onClick={() => { datNets([]); datXem(xem + 1); }}>Xem cách viết</button>
  </>;
}
