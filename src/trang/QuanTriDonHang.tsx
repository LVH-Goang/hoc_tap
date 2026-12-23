import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import type { DonQuanTri, Goi } from "../luu-tru/thanh-toan";
import { useQuanTri, useThanhToan } from "../thanh-toan";
import { DangTaiKhung, LoiTai, NhanDon, gioViet, ngayViet, tien } from "../thanh-phan/GoiHoc";
import { DongLoi, DongThanhCong, HopHoi, cauLoiApi, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { KhungQuanTri } from "./QuanTriKhung";
import "./thanh-toan.css";

/**
 * Màn hình 17 (C13b): quản trị, đơn hàng và gói. Đơn chờ xử lý, cấp hoặc gia hạn gói kèm lý do bắt buộc.
 * Chỉ vai trò quản trị vào được; giáo viên bị đưa về trang nội dung. Không hiện kết quả học của bé.
 * Đường dẫn đề xuất: /quan-tri/don
 */
export default function QuanTriDonHang() {
  return <KhungQuanTri tieuDe="Đơn hàng và gói" moTa="Xử lý đơn chờ, cấp hoặc gia hạn gói cho gia đình." chiQuanTri>{() => <NoiDung />}</KhungQuanTri>;
}

const LY_DO_TOI_THIEU = 10;
/** Mã gia đình là UUID dài: hiện đầu mã cho dễ nhìn, đủ mã nằm trong thuộc tính title và ô nhập */
const ngan = (id: string) => (id.length > 13 ? `${id.slice(0, 8)}…` : id);

function NoiDung() {
  const qt = useQuanTri();
  const tt = useThanhToan();
  const di = useNavigate();
  const [chiCho, datChiCho] = useState(true);
  const [ds, datDs] = useState<DonQuanTri[] | null>(null);
  const [dsGoi, datDsGoi] = useState<Goi[]>([]);
  const [loiTai, datLoiTai] = useState("");
  const [giaDinh, datGiaDinh] = useState(""), [goiId, datGoiId] = useState(""), [lyDo, datLyDo] = useState("");
  const [loiGd, datLoiGd] = useState(""), [loiLyDo, datLoiLyDo] = useState(""), [loiGui, datLoiGui] = useState("");
  const [hoi, datHoi] = useState(false);
  const [xong, datXong] = useState("");
  const { dang, chay } = useDangXuLy();
  const oGiaDinh = useRef<HTMLInputElement>(null), oLyDo = useRef<HTMLTextAreaElement>(null);

  const tai = useCallback(async () => {
    datLoiTai("");
    const [d, g] = await Promise.all([qt.dsDon(chiCho), qt.dsGoi()]);
    if (!d.ok) { if (d.loi.ma === "HET_PHIEN") di("/quan-tri", { replace: true }); else datLoiTai(cauLoiApi(d.loi)); return; }
    datDs(d.gt);
    if (g.ok) {
      const traPhi = g.gt.filter((x) => x.ma !== "mien-phi");
      datDsGoi(traPhi);
      datGoiId((c) => c || traPhi[0]?.id || "");
    } else if (g.loi.ma === "HET_PHIEN") { di("/quan-tri", { replace: true }); return; }
    else datLoiTai(cauLoiApi(g.loi));
  }, [qt, tt, chiCho, di]);
  useEffect(() => { void tai(); }, [tai]);

  const goiChon = dsGoi.find((g) => g.id === goiId);

  function chonDon(d: DonQuanTri) {
    datGiaDinh(d.giaDinhId); datXong(""); datLoiGd(""); datLoiGui("");
    if (dsGoi.some((g) => g.id === d.goiId)) datGoiId(d.goiId);
    requestAnimationFrame(() => { oLyDo.current?.focus(); oLyDo.current?.scrollIntoView({ block: "center" }); });
  }

  /** Kiểm tra rồi hỏi lại trước khi cấp: cấp gói là việc có hệ quả và được ghi nhật ký */
  function xemLai(e: FormEvent) {
    e.preventDefault();
    const lg = giaDinh.trim() ? "" : "Nhập mã gia đình";
    const ll = lyDo.trim().length >= LY_DO_TOI_THIEU ? "" : `Ghi lý do ít nhất ${LY_DO_TOI_THIEU} chữ cái, để nhật ký sau này còn hiểu`;
    datLoiGd(lg); datLoiLyDo(ll); datLoiGui(""); datXong("");
    if (lg) { oGiaDinh.current?.focus(); return; }
    if (ll) { oLyDo.current?.focus(); return; }
    if (!goiChon) { datLoiGui("Chọn một gói"); return; }
    datHoi(true);
  }

  async function capGoi() {
    if (!goiChon) return;
    await chay(async () => {
      const r = await qt.capGoi(giaDinh.trim(), goiChon.id, lyDo.trim());
      datHoi(false);
      if (!r.ok) {
        if (r.loi.ma === "HET_PHIEN") { di("/quan-tri", { replace: true }); return; }
        datLoiGui(r.loi.ma === "KHONG_CO_QUYEN" ? "Tài khoản này không được cấp gói." : cauLoiApi(r.loi));
        return;
      }
      datXong(`Đã cấp ${goiChon.ten} cho gia đình ${ngan(giaDinh.trim())}, hết hạn ngày ${ngayViet(r.gt.hetHanLuc)}.`);
      datLyDo(""); datGiaDinh("");
      void tai();
    });
  }

  return (
    <>
      <form className="khung-ph tt-cap" onSubmit={xemLai} noValidate>
        <h2>Cấp hoặc gia hạn gói</h2>
        <div className="o-nhap">
          <label htmlFor="tt-gd">Mã gia đình</label>
          <input id="tt-gd" ref={oGiaDinh} value={giaDinh} onChange={(e) => datGiaDinh(e.target.value)} autoComplete="off" autoCapitalize="none" spellCheck={false}
            aria-invalid={loiGd ? true : undefined} aria-describedby={loiGd ? "tt-gd-loi" : undefined} />
          {loiGd && <DongLoi id="tt-gd-loi">{loiGd}</DongLoi>}
        </div>
        <div className="o-nhap">
          <label htmlFor="tt-goi">Gói</label>
          <select id="tt-goi" value={goiId} onChange={(e) => datGoiId(e.target.value)} disabled={dsGoi.length === 0}>
            {dsGoi.length === 0 && <option value="">Chưa có gói</option>}
            {dsGoi.map((g) => <option key={g.id} value={g.id}>{g.ten}, {tien(g.gia)}, {g.soNgay} ngày</option>)}
          </select>
        </div>
        <div className="o-nhap">
          <label htmlFor="tt-ly-do">Lý do (bắt buộc)</label>
          <p className="goi-y-nhap" id="tt-ly-do-goi-y">Ví dụ: khách chuyển thiếu 5 000 đ, đã xác nhận bằng thư.</p>
          <textarea id="tt-ly-do" ref={oLyDo} rows={3} value={lyDo} onChange={(e) => { datLyDo(e.target.value); datLoiLyDo(""); }}
            aria-invalid={loiLyDo ? true : undefined} aria-describedby={`tt-ly-do-goi-y${loiLyDo ? " tt-ly-do-loi" : ""}`} />
          {loiLyDo && <DongLoi id="tt-ly-do-loi">{loiLyDo}</DongLoi>}
        </div>
        {loiGui && <DongLoi>{loiGui}</DongLoi>}
        <button className="nut chinh" disabled={dang || !goiChon}>Cấp gói</button>
      </form>

      <div role="status" className="tt-tin-chung">{xong && <DongThanhCong>{giu(xong)}</DongThanhCong>}</div>

      <section className="khung-ph tt-loc" aria-label="Lọc đơn">
        <label className="o-tich"><input type="checkbox" checked={chiCho} onChange={(e) => { datChiCho(e.target.checked); datDs(null); }} /><span>Chỉ hiện đơn cần xử lý</span></label>
      </section>

      {loiTai ? <LoiTai chu={loiTai} onThuLai={() => void tai()} />
        : !ds ? <DangTaiKhung chu="Đang tải đơn…" />
        : ds.length === 0
          ? <section className="khung-ph tt-trong"><p><b>{chiCho ? "Không có đơn nào cần xử lý." : "Chưa có đơn nào."}</b></p></section>
          : (
            <ul className="tt-bai-ds" aria-label={`${ds.length} đơn`}>
              {ds.map((d) => (
                <li key={d.id} className="khung-ph tt-bai">
                  <div className="tt-bai-dau">
                    <div><b>{d.tenGoi}, {tien(d.soTien)}</b><span className="tt-nho">Gia đình <span title={d.giaDinhId}>{ngan(d.giaDinhId)}</span>, tạo lúc {gioViet(d.taoLuc)}</span></div>
                    <NhanDon trangThai={d.trangThai} />
                  </div>
                  {d.lyDoChoKiemTra && <p className="tt-ghi"><b>Vì sao chờ kiểm tra: </b>{giu(d.lyDoChoKiemTra)}</p>}
                  {d.goiHetHanLuc && <p className="tt-nho">Gói đến hết {ngayViet(d.goiHetHanLuc)}</p>}
                  <div className="tt-hang-nut"><button type="button" className="nut nho" onClick={() => chonDon(d)}>Cấp gói cho gia đình này</button></div>
                </li>
              ))}
            </ul>
          )}

      <HopHoi mo={hoi} tieuDe="Cấp gói cho gia đình này?" onDong={() => { if (!dang) datHoi(false); }}>
        <dl className="tt-thong-tin tt-gon">
          <div className="tt-dong"><dt>Gia đình</dt><dd className="tt-ma-don">{giaDinh.trim()}</dd></div>
          <div className="tt-dong"><dt>Gói</dt><dd>{goiChon?.ten}</dd></div>
          <div className="tt-dong"><dt>Lý do</dt><dd>{lyDo.trim()}</dd></div>
        </dl>
        <p>{giu("Việc này được ghi vào nhật ký kèm tên bạn.")}</p>
        <div className="hang-nut doc">
          <button type="button" className="nut chinh" autoFocus disabled={dang} onClick={() => void capGoi()}>{dang ? "Đang cấp…" : "Cấp gói"}</button>
          <button type="button" className="nut" disabled={dang} onClick={() => datHoi(false)}>Chưa cấp</button>
        </div>
      </HopHoi>
    </>
  );
}
