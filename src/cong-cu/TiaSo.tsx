import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { NhomChon } from "../thanh-phan/NhomChon";
import { BieuTuong, ConVat, MAU } from "../thanh-phan/Ve";
import { net, type ThuocTinhCongCu } from "./chung";
import { dauDoan, doiKhoangTia, kepGiaTri, khoangCuaLop, vietSo } from "./tinh";
import "./vua-man.css";

const X = (i: number) => 26 + i * 30.800;

export function TiaSo({ lop, conVat, doc }: ThuocTinhCongCu) {
  const ds = khoangCuaLop(lop);
  const [ma, datMa] = useState(ds[0].ma);
  const kh = ds.find((x) => x.ma === ma) ?? ds[0];
  const [n, datN] = useState(3 * ds[0].buoc);
  const dau = dauDoan(n, kh), viTri = (n - dau) / kh.buoc, doan = kh.buoc * 10;
  const [dangOTia, datDangOTia] = useState(false);
  const so = (v: number) => vietSo(v, kh.le);
  // Số ngắn: ghi đủ 11 nhãn so le. Số dài: chỉ ghi hai đầu, chính giữa và số đang đứng, để không chồng nhau.
  const dai = so(dau + doan).length > 6;
  const den = (v: number) => datN(kepGiaTri(v, kh));
  const doiKhoang = (moi: string) => {
    const m = ds.find((x) => x.ma === moi)!;
    datMa(moi);
    datN(doiKhoangTia(n, kh, m));
  };
  const cham = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 360;
    den(dau + Math.max(0, Math.min(10, Math.round((x - X(0)) / 30.800))) * kh.buoc);
  };
  const phim = (e: KeyboardEvent) => {
    const chieu = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0;
    if (chieu) { e.preventDefault(); den(n + chieu * kh.buoc); }
  };
  const loi = `Đang đứng ở ${so(n)}.${n >= kh.buoc ? ` Lùi một bước là ${so(n - kh.buoc)}.` : ""}${n < kh.toiDa ? ` Tới một bước là ${so(n + kh.buoc)}.` : ""}`;

  return <>
    <div className="cc-khung cc-tia">
      <p className="cc-nhan" id="buoc-nhay">Mỗi bước nhảy</p>
      <NhomChon nhan="Mỗi bước nhảy" lop="cc-chon" giaTri={kh.ma} muc={ds.map((x) => ({ giaTri: x.ma, noiDung: x.ten }))} onChon={doiKhoang} />
      <p className="cc-so-to" aria-live={dangOTia ? "off" : "polite"}>{so(n)}</p>
      <svg className="cc-tia-svg" viewBox="0 0 360 190" {...net} tabIndex={0} role="slider" aria-label="Tia số" aria-valuemin={0} aria-valuemax={kh.toiDa} aria-valuenow={n} aria-valuetext={so(n)} onPointerDown={cham} onKeyDown={phim} onFocus={() => datDangOTia(true)} onBlur={() => datDangOTia(false)}>
        <rect x="1.500" y="1.500" width="357" height="187" rx="18" fill={MAU.troi} stroke="none" />
        <path d="M1.500 112c70-22 150 6 220-6s100-10 137-2v67a18 18 0 01-18 18h-321a18 18 0 01-18-18z" fill="#cfe3da" stroke="none" />
        {Array.from({ length: viTri }, (_, i) => <path key={i} d={`M${X(i)} 100C${X(i) + 2} 74 ${X(i + 1) - 2} 74 ${X(i + 1)} 100`} fill="none" stroke={MAU.qua} strokeWidth="3" />)}
        <path d="M10 108h340M342 101l9 7-9 7" fill="none" strokeWidth="3.500" />
        {Array.from({ length: 11 }, (_, i) => {
          const dang = i === viTri, moc = i % 5 === 0;
          const xuong = (dai ? !moc : i % 2 === 1) ? 24 : 0, ghi = !dai || moc || dang;
          const le = dai ? 44 : 34;
          return <g key={i}>
            <path d={`M${X(i)} 100v${16 + (ghi ? xuong : 0)}`} strokeWidth={dang ? 4.500 : 2.500} />
            <circle cx={X(i)} cy="108" r={dang ? 7 : 4} fill={dang ? MAU.sao : MAU.nen} />
            {ghi && <text x={Math.max(le, Math.min(360 - le, X(i)))} y={136 + xuong} textAnchor="middle" fontSize={dang ? 17 : 15} fontWeight={dang ? 800 : 600} fill={MAU.muc} stroke="none">{so(dau + i * kh.buoc)}</text>}
          </g>;
        })}
        <g transform={`translate(${X(viTri) - 22} 36)`}><ConVat ma={conVat} co={44} /></g>
      </svg>
      <p className="cc-chu">{loi}</p>
      <div className="cc-kim-nut">
        <button className="nut" aria-disabled={dau === 0} onClick={() => dau > 0 && den(n - doan)}><BieuTuong ten="lui" />Đoạn trước</button>
        <button className="nut" aria-disabled={dau >= kh.toiDa - doan} onClick={() => dau < kh.toiDa - doan && den(n + doan)}>Đoạn sau<BieuTuong ten="toi" /></button>
      </div>
    </div>
    <div className="cc-chan">
      {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(loi)}><BieuTuong ten="loa" /></button>}
      <button className="nut" aria-disabled={n === 0} onClick={() => den(n - kh.buoc)}>Lùi lại</button>
      <button className="nut chinh" aria-disabled={n >= kh.toiDa} onClick={() => den(n + kh.buoc)}>Nhảy tới</button>
    </div>
  </>;
}
