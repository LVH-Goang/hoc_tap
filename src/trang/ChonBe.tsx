import { useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import type { Lop } from "../kieu";
import { CON_VAT, ConVat, BieuTuong, Cay } from "../thanh-phan/Ve";
import { maMoi } from "../luu-tru/kieu-luu";
import { useVuon } from "../vuon";

export function ChonBe() {
  const { dsBe, chonBe } = useVuon();
  const di = useNavigate();
  if (!dsBe.length) return <Navigate to="/be-moi" replace />;
  return (
    <main className="trang chon-be" data-lop="1">
      <h1>Ai vào vườn hôm nay?</h1>
      <ul className="ds-be">
        {dsBe.map((b) => (
          <li key={b.id}><button className="the-be" onClick={async () => { await chonBe(b.id); di("/vuon"); }}>
            <ConVat ma={b.conVat} co={84} /><b>{b.bietDanh}</b><span>Lớp {b.lop}</span>
          </button></li>
        ))}
        <li><Link className="the-be them" to="/be-moi"><BieuTuong ten="cong" co={44} /><b>Thêm bé</b></Link></li>
      </ul>
    </main>
  );
}

export function BeMoi() {
  const { dsBe, luuBe } = useVuon();
  const di = useNavigate();
  const [conVat, datConVat] = useState(CON_VAT[dsBe.length % CON_VAT.length].ma);
  const [ten, datTen] = useState("");
  const [lop, datLop] = useState<Lop | null>(null);
  const dangLuu = useRef(false);
  const goiY = CON_VAT.find((c) => c.ma === conVat)!.bietDanh;
  return (
    <main className="trang be-moi" data-lop="1">
      <form onSubmit={async (e) => {
        e.preventDefault();
        if (!lop || dangLuu.current) return;
        dangLuu.current = true;
        await luuBe({ id: maMoi(), bietDanh: ten.trim() || goiY, conVat, lop, amThanh: true });
        di("/vuon");
      }}>
        <div className="chao">
          <span className="cay-chao" aria-hidden="true"><Cay trangThai="dang-luyen" co={52} /><Cay trangThai="vung" giong={2} co={64} /><Cay trangThai="moi" co={46} /></span>
          <h1>Khu vườn của em</h1>
        </div>
        <fieldset className="hang-con-vat"><legend>Con chọn bạn nào?</legend>
          <div>{CON_VAT.map((c) => <label key={c.ma}><input type="radio" name="con-vat" checked={conVat === c.ma} onChange={() => datConVat(c.ma)} /><span><ConVat ma={c.ma} co={62} /><span className="an">{c.ten}</span></span></label>)}</div>
        </fieldset>
        <fieldset className="hang-lop"><legend>Con học lớp mấy?</legend>
          <div>{([1, 2, 3, 4, 5] as Lop[]).map((l) => <label key={l}><input type="radio" name="lop" checked={lop === l} onChange={() => datLop(l)} /><span aria-label={`Lớp ${l}`}>{l}</span></label>)}</div>
        </fieldset>
        <label className="o-ten"><span>Biệt danh (không cần tên{"\u00a0"}thật)</span>
          <input value={ten} maxLength={20} placeholder={goiY} onChange={(e) => datTen(e.target.value)} autoComplete="off" /></label>
        <button className="nut chinh" disabled={!lop}>{lop ? "Vào vườn" : "Chọn lớp đã nhé"}</button>
        {dsBe.length > 0 && <Link className="nut phu" to="/">Quay lại</Link>}
      </form>
    </main>
  );
}
