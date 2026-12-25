import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { GoiQuanTri } from "../luu-tru/thanh-toan";
import { useQuanTri } from "../thanh-toan";
import { DangTaiKhung, LoiTai, tien } from "../thanh-phan/GoiHoc";
import { DongLoi, DongThanhCong, HopHoi, ONhapChu, denOLoi, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { KhungQuanTri } from "./QuanTriKhung";
import { useLoiQuanTri } from "./quan-tri-chung";
import "./thanh-toan.css";
import "./thuong.css";
import "./quan-tri.css";

/** Sửa giá, số ngày, lời giới thiệu, lời hoàn tiền; ngừng hoặc mở bán. Đường dẫn: /quan-tri/goi */
export default function QuanTriGoi() {
  return <KhungQuanTri tieuDe="Gói học" moTa="Đổi giá và nội dung của gói. Đơn đã tạo giữ nguyên giá cũ." chiQuanTri>{() => <NoiDung />}</KhungQuanTri>;
}

function NoiDung() {
  const qt = useQuanTri(), xemLoi = useLoiQuanTri();
  const [ds, datDs] = useState<GoiQuanTri[] | null>(null), [loi, datLoi] = useState("");
  const tai = useCallback(async () => { datLoi(""); const r = await qt.dsGoiQuanTri(); if (r.ok) datDs(r.gt); else datLoi(xemLoi(r.loi)); }, [qt, xemLoi]);
  useEffect(() => { void tai(); }, [tai]);
  if (loi) return <LoiTai chu={loi} onThuLai={() => void tai()} />;
  if (!ds) return <DangTaiKhung chu="Đang tải các gói…" />;
  return <div className="qb">{ds.map((g) => <MotGoi key={g.id} goi={g} onSua={(m) => datDs((d) => d && d.map((x) => (x.id === m.id ? m : x)))} />)}</div>;
}

const so = (s: string) => Number(s.replace(/\D/g, ""));
const vietSo = (s: string) => s.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, 8).replace(/\B(?=(\d{3})+$)/g, "\u00a0");

function MotGoi({ goi, onSua }: { goi: GoiQuanTri; onSua: (g: GoiQuanTri) => void }) {
  const qt = useQuanTri(), xemLoi = useLoiQuanTri();
  const [gia, datGia] = useState(vietSo(String(goi.gia))), [ngay, datNgay] = useState(String(goi.soNgay)), [hoan, datHoan] = useState(goi.hoanTien), [mo, datMo] = useState(goi.moTa.join("\n")), [ban, datBan] = useState(goi.dangBan);
  const [l, datL] = useState({ gia: "", ngay: "", hoan: "", mo: "" }), [loi, datLoi] = useState(""), [xong, datXong] = useState(false), [hoi, datHoi] = useState(false);
  const { dang, chay } = useDangXuLy();
  const dong = mo.split("\n").map((x) => x.trim()).filter(Boolean), id = `goi-${goi.ma}`;
  const doi = so(gia) !== goi.gia || so(ngay) !== goi.soNgay || hoan.trim() !== goi.hoanTien || dong.join("\n") !== goi.moTa.join("\n") || ban !== goi.dangBan;
  function xem(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); datXong(false); datLoi("");
    const m = {
      gia: so(gia) >= 1000 && so(gia) <= 10_000_000 ? "" : "Từ 1 000 đ đến 10 000 000 đ", ngay: so(ngay) >= 1 && so(ngay) <= 3650 ? "" : "Từ 1 đến 3650 ngày",
      hoan: hoan.trim() ? "" : "Ghi điều kiện hoàn tiền", mo: dong.length < 1 || dong.length > 6 ? "Từ 1 đến 6 dòng" : dong.some((x) => x.length > 120) ? "Mỗi dòng tối đa 120 chữ" : "",
    };
    datL(m);
    if (Object.values(m).some(Boolean)) denOLoi(e); else datHoi(true);
  }
  const luu = () => void chay(async () => {
    const r = await qt.suaGoi(goi.id, { gia: so(gia), soNgay: so(ngay), hoanTien: hoan.trim(), moTa: dong, dangBan: ban });
    datHoi(false);
    if (r.ok) { onSua(r.gt); datXong(true); } else datLoi(xemLoi(r.loi));
  });
  return (
    <form className="khung-ph" onSubmit={xem} noValidate aria-labelledby={id}>
      <div className="nha-ten"><h2 id={id}>{goi.ten}</h2><span className="nhan-don" data-kieu={goi.dangBan ? "tot" : "tat"}>{goi.dangBan ? "Đang bán" : "Ngừng bán"}</span></div>
      <p className="bc-phu">Đã bán {goi.daBan} đơn.</p>
      <div className="goi-hai">
        <ONhapChu nhan="Giá (đồng)" name="gia" inputMode="numeric" autoComplete="off" value={gia} onChange={(e) => datGia(vietSo(e.target.value))} loi={l.gia} />
        <ONhapChu nhan="Số ngày dùng" name="so-ngay" inputMode="numeric" autoComplete="off" maxLength={4} value={ngay} onChange={(e) => datNgay(e.target.value.replace(/\D/g, ""))} loi={l.ngay} />
      </div>
      <OLon id={`${id}-mo`} nhan="Giới thiệu gói" goiY="Mỗi dòng là một ý. Đổi số ngày thì nhớ sửa cả ở đây." rows={8} gt={mo} doi={datMo} loi={l.mo} />
      <OLon id={`${id}-hoan`} nhan="Điều kiện hoàn tiền" rows={3} max={500} gt={hoan} doi={datHoan} loi={l.hoan} />
      <label className="o-tich"><input type="checkbox" checked={ban} onChange={(e) => datBan(e.target.checked)} /><span>Đang bán<small>Bỏ tích thì phụ huynh không mua được nữa. Nhà đã mua vẫn dùng tới hết hạn.</small></span></label>
      {loi && <DongLoi>{loi}</DongLoi>}{xong && !doi && <DongThanhCong>Đã lưu. Phụ huynh thấy ngay.</DongThanhCong>}
      <button className="nut chinh" disabled={!doi || dang}>Lưu thay đổi</button>
      <HopHoi mo={hoi} tieuDe={`Lưu ${goi.ten}?`} onDong={() => { if (!dang) datHoi(false); }}>
        <dl className="tt-thong-tin tt-gon">
          <div className="tt-dong"><dt>Giá</dt><dd>{so(gia) !== goi.gia && <><s>{tien(goi.gia)}</s> </>}{tien(so(gia))}</dd></div>
          <div className="tt-dong"><dt>Số ngày</dt><dd>{so(ngay) !== goi.soNgay && <><s>{goi.soNgay}</s> </>}{so(ngay)}</dd></div>
          <div className="tt-dong"><dt>Trạng thái</dt><dd>{ban ? "Đang bán" : "Ngừng bán"}</dd></div>
        </dl>
        <p>{giu("Phụ huynh thấy ngay sau khi lưu.")}</p>
        <div className="hang-nut doc"><button type="button" className="nut chinh" autoFocus disabled={dang} onClick={luu}>{dang ? "Đang lưu…" : "Lưu"}</button><button type="button" className="nut" disabled={dang} onClick={() => datHoi(false)}>Xem lại</button></div>
      </HopHoi>
    </form>
  );
}

/** Ô nhập nhiều dòng, cùng cách báo lỗi với ONhapChu */
export function OLon({ id, nhan, goiY, loi, gt, doi, rows, max }: { id: string; nhan: string; goiY?: string; loi?: string; gt: string; doi: (v: string) => void; rows: number; max?: number }) {
  const mo = [goiY && `${id}-goi-y`, loi && `${id}-loi`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="o-nhap"><label htmlFor={id}>{nhan}</label>{goiY && <p className="goi-y-nhap" id={`${id}-goi-y`}>{goiY}</p>}
      <textarea id={id} rows={rows} maxLength={max} value={gt} onChange={(e) => doi(e.target.value)} aria-invalid={loi ? true : undefined} aria-describedby={mo} />
      {loi && <DongLoi id={`${id}-loi`}>{loi}</DongLoi>}</div>
  );
}
