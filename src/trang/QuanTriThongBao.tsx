import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { ThongBaoQuanTri } from "../luu-tru/thanh-toan";
import { useQuanTri } from "../thanh-toan";
import { DangTaiKhung, LoiTai, ngayViet } from "../thanh-phan/GoiHoc";
import { DongLoi, DongThanhCong, ONhapChu, denOLoi, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { KhungQuanTri } from "./QuanTriKhung";
import { OLon } from "./QuanTriGoi";
import { useLoiQuanTri } from "./quan-tri-chung";
import "./thanh-toan.css";
import "./quan-tri.css";

/** Tin cho mọi phụ huynh đã đăng nhập, hiện ở Góc phụ huynh, không hiện cho bé. Đường dẫn: /quan-tri/thong-bao */
export default function QuanTriThongBao() {
  return <KhungQuanTri tieuDe="Thông báo" moTa="Tin hiện ở Góc phụ huynh của mọi nhà đã đăng nhập. Bé không thấy." chiQuanTri>{() => <NoiDung />}</KhungQuanTri>;
}

function NoiDung() {
  const qt = useQuanTri(), xemLoi = useLoiQuanTri();
  const [ds, datDs] = useState<ThongBaoQuanTri[] | null>(null), [loiTai, datLoiTai] = useState("");
  const [td, datTd] = useState(""), [nd, datNd] = useState(""), [ngay, datNgay] = useState("7"), [l, datL] = useState({ td: "", nd: "" }), [loi, datLoi] = useState(""), [xong, datXong] = useState("");
  const { dang, chay } = useDangXuLy();
  const tai = useCallback(async () => { datLoiTai(""); const r = await qt.dsThongBao(); if (r.ok) datDs(r.gt); else datLoiTai(xemLoi(r.loi)); }, [qt, xemLoi]);
  useEffect(() => { void tai(); }, [tai]);
  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const m = { td: td.trim().length < 3 ? "Gõ tiêu đề, ít nhất 3 chữ" : "", nd: nd.trim().length < 3 ? "Gõ nội dung tin" : "" };
    datL(m); datLoi(""); datXong("");
    if (m.td || m.nd) { denOLoi(e); return; }
    await chay(async () => { const r = await qt.dangThongBao(td.trim(), nd.trim(), Number(ngay)); if (!r.ok) { datLoi(xemLoi(r.loi)); return; } datTd(""); datNd(""); datXong("Đã đăng. Phụ huynh thấy khi mở Góc phụ huynh."); await tai(); });
  }
  const go = (x: ThongBaoQuanTri) => void chay(async () => { datXong(""); datLoi(""); const r = await qt.goThongBao(x.id); if (r.ok) { datXong(`Đã gỡ tin “${x.tieuDe}”.`); await tai(); } else datLoi(xemLoi(r.loi)); });
  return (
    <>
      <div className="tt-cot-ds">
        {xong && <DongThanhCong>{giu(xong)}</DongThanhCong>}
        {loiTai ? <LoiTai chu={loiTai} onThuLai={() => void tai()} /> : !ds ? <DangTaiKhung chu="Đang tải thông báo…" />
          : ds.length === 0 ? <section className="khung-ph tt-trong"><p><b>Chưa đăng tin nào.</b></p><p>Ví dụ: lịch nghỉ lễ, bài mới, giờ bảo trì.</p></section>
          : <ul className="tt-bai-ds" aria-label="Các tin đã đăng">{ds.map((x) => (
            <li key={x.id} className="khung-ph tt-bai">
              <div className="tt-bai-dau"><div><b>{x.tieuDe}</b><span className="tt-nho">Đăng ngày {ngayViet(x.dangLuc)}{!x.daNgung && `, hiện đến ${ngayViet(x.hetHanLuc)}`}</span></div><span className="nhan-don" data-kieu={x.daNgung ? "tat" : "tot"}>{x.daNgung ? "Đã ngừng" : "Đang hiện"}</span></div>
              <p className="tin-chu">{x.noiDung}</p>
              {!x.daNgung && <div className="tt-hang-nut"><button type="button" className="nut nho" disabled={dang} aria-label={`Gỡ tin ${x.tieuDe}`} onClick={() => go(x)}>Gỡ tin</button></div>}
            </li>
          ))}</ul>}
      </div>
      <form className="khung-ph tt-cap" onSubmit={(e) => void gui(e)} noValidate aria-busy={dang}>
        <h2>Đăng tin mới</h2>
        <ONhapChu nhan="Tiêu đề" name="tieu-de" autoComplete="off" maxLength={80} value={td} onChange={(e) => { datTd(e.target.value); datL({ ...l, td: "" }); }} loi={l.td} />
        <OLon id="tin-nd" nhan="Nội dung" rows={5} max={500} gt={nd} doi={(v) => { datNd(v); datL({ ...l, nd: "" }); }} loi={l.nd} />
        <div className="o-nhap"><label htmlFor="tin-ngay">Hiện trong</label><select id="tin-ngay" value={ngay} onChange={(e) => datNgay(e.target.value)}>{[3, 7, 14, 30].map((n) => <option key={n} value={n}>{n} ngày</option>)}</select></div>
        {loi && <DongLoi>{loi}</DongLoi>}
        <button className="nut chinh" disabled={dang}>{dang ? "Đang đăng…" : "Đăng tin"}</button>
      </form>
    </>
  );
}
