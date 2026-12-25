import { useState } from "react";
import { NhomChon } from "../thanh-phan/NhomChon";
import { BieuTuong, VatG } from "../thanh-phan/Ve";
import type { ThuocTinhCongCu } from "./chung";
import { bangCuaLop } from "./tinh";
import "./cong-cu.css";

export function BangNhan({ lop, doc }: ThuocTinhCongCu) {
  const ds = bangCuaLop(lop);
  const [bang, datBang] = useState(ds[0]);
  const [lan, datLan] = useState(3);
  const [chia, datChia] = useState(false);
  const [che, datChe] = useState(false);
  const [mo, datMo] = useState(false);
  const an = che && !mo;
  const chon = (l: number) => { datLan(l); datMo(false); };
  const phep = (l: number, giau = false) => (chia ? `${bang * l} : ${bang} = ${giau ? "?" : l}` : `${bang} × ${l} = ${giau ? "?" : bang * l}`);
  const loi = chia
    ? `${bang * lan} bông hoa, chia mỗi hàng ${bang} bông, được ${an ? "mấy" : lan} hàng.`
    : `${bang} được lấy ${lan} lần, được ${an ? "mấy" : bang * lan} bông hoa.`;

  return <div className="cc-lam">
    <div className="cc-chon-o">
      <NhomChon nhan="Phép tính" lop="cc-chon" giaTri={chia ? "chia" : "nhan"} muc={[{ giaTri: "nhan", noiDung: "Bảng nhân" }, { giaTri: "chia", noiDung: "Bảng chia" }]} onChon={(v) => { datChia(v === "chia"); datMo(false); }} />
      <NhomChon nhan="Chọn bảng" lop="cc-chon cc-so cc-tam" giaTri={bang} muc={ds.map((x) => ({ giaTri: x, noiDung: x, tenDayDu: `Bảng ${x}` }))} onChon={(v) => { datBang(v); datMo(false); }} />
    </div>
    <div className="cc-khung">
        <figure className="cc-vuon-hoa">
          <p className="cc-so-to" aria-live="polite">{phep(lan, an)}</p>
          <svg viewBox={`0 0 ${bang * 30 + 12} ${lan * 32 + 6}`} style={{ maxWidth: (bang * 30 + 12) * 2.4 }} role="img" aria-label={`${lan} hàng, mỗi hàng ${bang} bông hoa`}>
            {Array.from({ length: lan }, (_, h) => <g key={h}>
              <rect x="1" y={h * 32 + 4} width={bang * 30 + 10} height="28" rx="10" fill={h % 2 ? "#FCF0C4" : "#DDEFE6"} />
              {Array.from({ length: bang }, (_, c) => <VatG key={c} ma="hoa" x={6 + c * 30} y={h * 32 + 4} co={28} />)}
            </g>)}
          </svg>
          <figcaption className="cc-chu">{loi}</figcaption>
        </figure>
        <ul className="cc-bang" aria-label={`Bảng ${chia ? "chia" : "nhân"} ${bang}`}>
          {Array.from({ length: 10 }, (_, i) => i + 1).map((l) => <li key={l}><button aria-pressed={l === lan} onClick={() => { chon(l); datMo(false); }}>{phep(l, che && !(mo && l === lan))}</button></li>)}
        </ul>
    </div>
    <div className="cc-chan">
      <button className="nut phu" aria-pressed={che} onClick={() => { datChe(!che); datMo(false); }}>{che ? "Hiện kết quả" : "Che kết quả"}</button>
      {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(`${phep(lan, an).replace(":", "chia").replace("×", "nhân").replace("?", "mấy").replace("=", "bằng")}. ${loi}`)}><BieuTuong ten="loa" /></button>}
      <button className="nut chinh" onClick={() => (an ? datMo(true) : chon((lan % 10) + 1))}>{an ? "Xem kết quả" : "Phép tiếp theo"}</button>
    </div>
  </div>;
}
