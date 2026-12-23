/** Thanh chính và đầu trang của bé, dùng chung cho Vườn, Trò chơi, Công cụ. Kiểu ở trang/vuon.css (phạm vi .san). */
import { useState } from "react";
import { Link, NavLink } from "react-router";
import { ngayCua } from "../luyen-tap/lich-on";
import { demOnTheoMon } from "../luyen-tap/luot";
import { HopHoi } from "./PhuHuynh";
import { HopDoiDo } from "./TrangTri";
import type { Mon } from "../noi-dung";
import { saoCon } from "../luyen-tap/trang-tri";
import { useBe } from "../vuon";
import { BieuTuong, Cay, ConVat, Sao } from "./Ve";
import { tenKemLop } from "./DauTrang";
import "../trang/vuon.css";

export function ThanhChinh() {
  const { be, td } = useBe();
  // Số câu cần ôn hôm nay: chấm đỏ trên mục Ôn tập, hết câu thì ẩn
  const canOn = demOnTheoMon(td, be.lop, ngayCua(new Date())).tong;
  return <nav className="thanh-chinh" aria-label="Thanh chính">
    <NavLink to="/vuon"><BieuTuong ten="vuon" co={30} />Vườn</NavLink>
    <NavLink to="/on-tap"><span className="bt-co-cham"><BieuTuong ten="on-tap" co={30} />{canOn > 0 && <b className="cham-do" aria-hidden="true">{canOn > 99 ? "99+" : canOn}</b>}</span>Ôn tập{canOn > 0 && <span className="an">, còn {canOn} câu</span>}</NavLink>
    <NavLink to="/tro-choi"><BieuTuong ten="tro-choi" co={30} />Trò chơi</NavLink>
    <NavLink to="/goc-hoc"><BieuTuong ten="thuoc-but" co={30} />Công cụ</NavLink>
  </nav>;
}

/** `mon` giữ lại cho nơi gọi cũ; thanh chính không còn mục theo môn */
export function DauVuon(_: { mon?: Mon }) {
  const { be, td, luuBe } = useBe();
  const [hoSo, datHoSo] = useState(false), [kho, datKho] = useState(false);
  const doiLop = (lop: 1 | 2 | 3 | 4 | 5) => { luuBe({ ...be, lop }).catch(() => undefined); };
  return (
    <div className="khung-dau">
      <p className="thuong-hieu"><Cay trangThai="vung" giong={2} co={34} />Khu vườn của em</p>
      <ThanhChinh />
      <header className="dau-vuon">
        <button type="button" className="ten-be" aria-haspopup="dialog" aria-label={`Hồ sơ của ${be.bietDanh}, Lớp ${be.lop}`} onClick={() => datHoSo(true)}>
          <ConVat ma={be.conVat} co={44} /><b>{be.bietDanh} <span>{tenKemLop(be).slice(be.bietDanh.length + 1)}</span></b><BieuTuong ten="xuong" co={18} />
        </button>
        <button type="button" className="so-sao" aria-haspopup="dialog" aria-label={`${saoCon(td)} sao`} title="Đồ trang trí" onClick={() => datKho(true)}><Sao />{saoCon(td)}</button>
        <button className="nut-tron" aria-pressed={be.amThanh} aria-label={be.amThanh ? "Tắt âm thanh" : "Bật âm thanh"} onClick={() => { luuBe({ ...be, amThanh: !be.amThanh }).catch(() => undefined); }}><BieuTuong ten={be.amThanh ? "loa" : "loa-tat"} /></button>
      </header>
      <HopHoi mo={hoSo} tieuDe={tenKemLop(be)} onDong={() => datHoSo(false)} chan={<button type="button" className="nut chinh" onClick={() => datHoSo(false)}>Xong</button>}>
        <ul className="ho-so-viec">
          <li><Link className="nut" to="/">Đổi hồ sơ</Link></li>
          <li><Link className="nut" to="/goc-cua-em">Huy hiệu của em</Link></li>
        </ul>
        <div role="group" aria-labelledby="ho-so-lop" className="ho-so-lop">
          <p id="ho-so-lop"><b>Đổi lớp</b></p>
          <div>{([1, 2, 3, 4, 5] as const).map((l) => <button key={l} type="button" className="nut" aria-pressed={be.lop === l} onClick={() => doiLop(l)}>{l}</button>)}</div>
        </div>
        <Link className="nut ho-so-ph" to="/phu-huynh">Góc phụ huynh</Link>
        <p className="ghi-chu">Góc phụ huynh mở bằng mã PIN 4 số. Mã này chỉ để bé không vào nhầm.</p>
      </HopHoi>
      <HopDoiDo mo={kho} dongHop={() => datKho(false)} />
    </div>
  );
}
