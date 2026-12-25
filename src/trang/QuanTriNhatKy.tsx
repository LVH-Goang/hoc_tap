import { useCallback, useEffect, useRef, useState } from "react";
import type { DongNhatKy, NhomNhatKy } from "../luu-tru/thanh-toan";
import { useQuanTri } from "../thanh-toan";
import { DangTaiKhung, LoiTai, gioViet } from "../thanh-phan/GoiHoc";
import { KhungQuanTri } from "./QuanTriKhung";
import { DsNhatKy, tenViec, useLoiQuanTri, xuatExcel } from "./quan-tri-chung";
import "./thanh-toan.css";
import "./thuong.css";
import "./quan-tri.css";

/** Ai đã làm gì, lúc nào, vì sao. Chỉ đọc: máy chủ không cho sửa hay xoá nhật ký. Đường dẫn: /quan-tri/nhat-ky */
export default function QuanTriNhatKy() {
  return <KhungQuanTri tieuDe="Nhật ký" moTa="Mọi việc quản trị đã làm. Không ai sửa hay xoá được." chiQuanTri>{() => <NoiDung />}</KhungQuanTri>;
}
const NHOM: [NhomNhatKy, string][] = [["tat-ca", "Tất cả"], ["tai-khoan", "Tài khoản"], ["tien", "Tiền và gói"], ["noi-dung", "Nội dung"], ["thong-bao", "Thông báo"]];

function NoiDung() {
  const qt = useQuanTri(), xemLoi = useLoiQuanTri(), luot = useRef(0);
  const [nhom, datNhom] = useState<NhomNhatKy>("tat-ca"), [ds, datDs] = useState<DongNhatKy[] | null>(null), [con, datCon] = useState(false), [loi, datLoi] = useState(""), [dang, datDang] = useState(false);
  const tai = useCallback(async (truoc?: string) => {
    const n = ++luot.current; datLoi(""); datDang(true);
    const r = await qt.nhatKy(nhom, truoc);
    if (n !== luot.current) return; // đã đổi nhóm: bỏ kết quả cũ
    datDang(false);
    if (r.ok) { datDs((c) => (truoc && c ? [...c, ...r.gt.dong] : r.gt.dong)); datCon(r.gt.con); } else datLoi(xemLoi(r.loi));
  }, [qt, nhom, xemLoi]);
  useEffect(() => { datDs(null); void tai(); }, [tai]);
  return (
    <div className="qb"><section className="khung-ph qb-dai" aria-label="Nhật ký quản trị">
      <div className="nhom-chon qt-loc" role="group" aria-label="Lọc nhật ký">{NHOM.map(([m, t]) => <button key={m} type="button" className="nut nho" aria-pressed={nhom === m} onClick={() => datNhom(m)}>{t}</button>)}</div>
      {loi ? <LoiTai chu={loi} onThuLai={() => void tai()} /> : !ds ? <DangTaiKhung chu="Đang tải nhật ký…" /> : ds.length === 0 ? <p>Chưa có việc nào trong mục này.</p> : <>
        <DsNhatKy ds={ds} />
        <div className="tt-hang-nut">
          {con && <button type="button" className="nut nho" disabled={dang} onClick={() => void tai(ds.at(-1)!.id)}>{dang ? "Đang tải…" : "Xem cũ hơn"}</button>}
          <button type="button" className="nut nho" onClick={() => xuatExcel("nhat-ky", [["Lúc", "Người làm", "Việc", "Về", "Lý do"], ...ds.map((d) => [gioViet(d.luc), d.ten, tenViec(d.hanhDong), d.ve, d.lyDo ?? ""])])}>Tải {ds.length} dòng về Excel</button>
        </div></>}
    </section></div>
  );
}
