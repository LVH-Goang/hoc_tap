import { useState } from "react";
import { ChuToan } from "../thanh-phan/ChuToan";
import { loiDoc } from "../thanh-phan/am-thanh";
import { NhomChon } from "../thanh-phan/NhomChon";
import { BieuTuong, VatG } from "../thanh-phan/Ve";
import { net, type ThuocTinhCongCu } from "./chung";
import duLieu from "./so-tay.json";
import { locSoTay, type MucSo } from "./tinh";

const MUC = duLieu as MucSo[];

export function SoTay({ lop, doc }: ThuocTinhCongCu) {
  const [lopXem, datLop] = useState<number>(lop);
  const [loai, datLoai] = useState<MucSo["loai"] | "tat-ca">("tat-ca");
  const [tim, datTim] = useState("");
  const ds = locSoTay(MUC, lopXem, loai, tim);
  return <div className="cc-lam cc-lam-so">
    <div className="cc-chon-o cc-loc">
      <p className="cc-nhan">Lớp</p>
      <NhomChon nhan="Chọn lớp" lop="cc-chon cc-so cc-nam" giaTri={lopXem} muc={[1, 2, 3, 4, 5].map((x) => ({ giaTri: x, noiDung: x, tenDayDu: `Lớp ${x}` }))} onChon={datLop} />
      <NhomChon nhan="Loại" lop="cc-chon" giaTri={loai} muc={[{ giaTri: "tat-ca", noiDung: "Tất cả" }, { giaTri: "cong-thuc", noiDung: "Công thức" }, { giaTri: "tu", noiDung: "Từ ngữ" }]} onChon={datLoai} />
      <label className="cc-tim"><span className="an">Tìm trong sổ tay</span><BieuTuong ten="tim" /><input type="search" value={tim} placeholder="Tìm trong sổ tay" onChange={(e) => datTim(e.target.value)} /></label>
    </div>
    <p className="an" role="status">{ds.length} mục của lớp {lopXem}</p>
    {ds.length === 0
      ? <div className="cc-khung cc-trong">
          <svg width="96" height="96" viewBox="0 0 48 48" {...net} aria-hidden="true"><VatG ma="la" /></svg>
          <p>Chưa tìm thấy. Em thử chữ khác nhé.</p>
          <button className="nut" onClick={() => { datTim(""); datLoai("tat-ca"); }}>Xem tất cả</button>
        </div>
      : <ul className="cc-so-tay">
          {ds.map((m) => <li key={m.id} data-loai={m.loai}>
            <div className="cc-dau-muc">
              <h2><ChuToan>{m.ten}</ChuToan></h2>
              {doc && <button className="nut-tron" aria-label={`Đọc to: ${m.ten}`} onClick={() => doc(loiDoc(`${m.ten}. ${m.noiDung} ${m.viDu ? `Ví dụ: ${m.viDu}` : ""}`, m.loai === "cong-thuc"))}><BieuTuong ten="loa" /></button>}
            </div>
            <p><ChuToan>{m.noiDung}</ChuToan></p>
            {m.viDu && <p className="cc-vi-du"><span>Ví dụ:</span> <ChuToan>{m.viDu}</ChuToan></p>}
          </li>)}
        </ul>}
  </div>;
}
