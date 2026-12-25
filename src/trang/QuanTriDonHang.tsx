import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { LoiXuLyKhoan, type DonQuanTri, type Goi, type TrangThaiDon } from "../luu-tru/thanh-toan";
import { useQuanTri, useThanhToan } from "../thanh-toan";
import { DangTaiKhung, LoiTai, NhanDon, gioViet, tenTrangThaiDon, ngayViet, tien } from "../thanh-phan/GoiHoc";
import { Bt, DongLoi, DongThanhCong, HopHoi, ONhapChu, cauLoiApi, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { KhungQuanTri } from "./QuanTriKhung";
import { xuatExcel } from "./quan-tri-chung";
import "./thanh-toan.css";

/**
 * Màn hình 17 (C13b): quản trị, đơn hàng và gói. Đơn chờ xử lý, cấp hoặc gia hạn gói kèm lý do bắt buộc.
 * Chỉ vai trò quản trị vào được; giáo viên bị đưa về trang nội dung. Không hiện kết quả học của bé.
 * Đường dẫn đề xuất: /quan-tri/don
 */
export default function QuanTriDonHang() {
  return <KhungQuanTri tieuDe="Đơn hàng và gói" moTa="Xử lý đơn chờ, cấp hoặc gia hạn gói cho gia đình." chiQuanTri>{() => <NoiDung />}</KhungQuanTri>;
}

const TRANG_THAI: TrangThaiDon[] = ["da-tra", "cho-tra", "cho-kiem-tra", "het-han"];
const bangExcel = (ds: DonQuanTri[]) => [["Lúc", "Mã đơn", "Gói", "Số tiền (đồng)", "Trạng thái", "Mã giao dịch", "Gói đến", "Hoàn tiền", "Mã gia đình"],
  ...ds.map((d) => [gioViet(d.taoLuc), d.maDon ?? "", d.tenGoi, d.soTien, d.daXuLy ? "Đã xử lý" : tenTrangThaiDon(d.trangThai), d.maGiaoDich ?? "", ngayViet(d.goiHetHanLuc), ngayViet(d.hoanLuc), d.giaDinhId])];
const LY_DO_TOI_THIEU = 10;
/** Mã gia đình là UUID dài: hiện đầu mã cho dễ nhìn, đủ mã nằm trong thuộc tính title và ô nhập */
const ngan = (id: string) => (id.length > 13 ? `${id.slice(0, 8)}…` : id);

/** Mã đơn và mã giao dịch để dò sao kê: chạm vào là chọn cả mã, chép được */
function MaDoSaoKe({ d }: { d: DonQuanTri }) {
  if (!d.maDon && !d.maGiaoDich) return null;
  return (
    <dl className="tt-do-ma">
      {d.maDon && <div><dt>{d.khongGanDon ? "Mã đơn nhận được" : "Mã đơn"}</dt><dd className="tt-ma-don">{d.maDon}</dd></div>}
      {d.maGiaoDich && <div><dt>Mã giao dịch</dt><dd className="tt-ma-don">{d.maGiaoDich}</dd></div>}
    </dl>
  );
}

/** Tiền đã nhận nhưng chưa biết của nhà nào: không cấp gói từ đây, chỉ hướng dẫn dò đơn rồi đánh dấu đã xử lý */
function KhoanLa({ d, onXuLy }: { d: DonQuanTri; onXuLy: () => void }) {
  return (
    <li className="khung-ph tt-bai tt-khoan-la" data-xong={d.daXuLy || undefined}>
      <div className="tt-bai-dau">
        <div>
          <h2>Khoản tiền không khớp đơn nào</h2>
          <span className="tt-nho">Nhận lúc {gioViet(d.taoLuc)}</span>
        </div>
        {d.daXuLy ? <span className="nhan-don" data-kieu="tot"><Bt ten="dung" co={20} />Đã xử lý</span> : <NhanDon trangThai={d.trangThai} />}
      </div>
      <p><span className="tt-nho">Số tiền nhận được</span><b className="tt-so-tien">{tien(d.soTien)}</b></p>
      <MaDoSaoKe d={d} />
      {d.lyDoChoKiemTra && !d.daXuLy && <p className="tt-ghi"><b>Vì sao chờ kiểm tra: </b>{giu(d.lyDoChoKiemTra)}</p>}
      {!d.daXuLy && (
        <>
          <ol className="tt-tim-don">
            <li>{giu("Dò mã giao dịch và giờ nhận trong sao kê để biết ai chuyển.")}</li>
            <li>{giu("Bỏ chọn “Chỉ hiện đơn cần xử lý”, tìm đơn đúng của nhà đó rồi cấp gói từ đơn ấy.")}</li>
            <li>{giu("Quay lại đây đánh dấu khoản này đã xử lý.")}</li>
          </ol>
          <div className="tt-hang-nut"><button type="button" className="nut nho" disabled={!d.maGiaoDich} onClick={onXuLy}>Đánh dấu đã xử lý</button></div>
        </>
      )}
    </li>
  );
}

function NoiDung() {
  const qt = useQuanTri();
  const tt = useThanhToan();
  const di = useNavigate();
  const [chiCho, datChiCho] = useState(true);
  const [tatCa, datDs] = useState<DonQuanTri[] | null>(null), [tim, datTim] = useState(""), [loc, datLoc] = useState<TrangThaiDon | "da-hoan" | "">("");
  const [dsGoi, datDsGoi] = useState<Goi[]>([]);
  const [loiTai, datLoiTai] = useState("");
  // Từ màn Tài khoản bấm "Cấp gói": điền sẵn mã gia đình
  const [giaDinh, datGiaDinh] = useState((useLocation().state as { giaDinhId?: string } | null)?.giaDinhId ?? ""), [goiId, datGoiId] = useState(""), [lyDo, datLyDo] = useState("");
  const [loiGd, datLoiGd] = useState(""), [loiLyDo, datLoiLyDo] = useState(""), [loiGui, datLoiGui] = useState("");
  const [hoi, datHoi] = useState(false);
  const [xong, datXong] = useState("");
  const [khoan, datKhoan] = useState<DonQuanTri | null>(null);
  const [lyDoKhoan, datLyDoKhoan] = useState(""), [loiKhoan, datLoiKhoan] = useState("");
  const oLyDoKhoan = useRef<HTMLTextAreaElement>(null);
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

  // Bộ lọc chỉ dùng khi xem tất cả; đơn cần xử lý luôn hiện đủ
  const k = tim.trim().toLowerCase().replace(/\s+/g, "");
  const ds = tatCa && (chiCho ? tatCa : tatCa.filter((d) => (!loc || (loc === "da-hoan" ? !!d.hoanLuc : d.trangThai === loc && !d.hoanLuc)) && (!k || `${d.maDon ?? ""}|${(d.maDon ?? "").replace("-", "")}|${d.maGiaoDich ?? ""}|${d.giaDinhId}`.toLowerCase().includes(k))));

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

  function moKhoan(d: DonQuanTri) { datKhoan(d); datLyDoKhoan(""); datLoiKhoan(""); datXong(""); }

  async function xuLyKhoan(e: FormEvent) {
    e.preventDefault();
    if (!khoan?.maGiaoDich) return;
    const ma = khoan.maGiaoDich, ly = lyDoKhoan.trim();
    if (ly.length < LY_DO_TOI_THIEU) {
      datLoiKhoan(`Ghi lý do ít nhất ${LY_DO_TOI_THIEU} chữ cái, để nhật ký sau này còn hiểu`);
      oLyDoKhoan.current?.focus();
      return;
    }
    datLoiKhoan("");
    await chay(async () => {
      try { await qt.xuLyKhoan(ma, ly); } catch (l) {
        if (!(l instanceof LoiXuLyKhoan)) { datLoiKhoan("Chưa đánh dấu được. Thử lại sau ít phút nhé."); return; }
        if (l.loi.ma === "HET_PHIEN") { di("/quan-tri", { replace: true }); return; }
        datLoiKhoan(cauLoiApi(l.loi));
        return;
      }
      datKhoan(null);
      datXong(`Đã đánh dấu xử lý khoản ${tien(khoan.soTien)}, mã giao dịch ${ma}.`);
      await tai();
    });
  }

  return (
    <>
      <div className="tt-cot-ds">
      <div className="tt-tin-chung">{xong && <DongThanhCong>{giu(xong)}</DongThanhCong>}</div>

      <section className="khung-ph tt-loc" aria-label="Lọc đơn">
        <label className="o-tich"><input type="checkbox" checked={chiCho} onChange={(e) => { datChiCho(e.target.checked); datDs(null); }} /><span>Chỉ hiện đơn cần xử lý</span></label>
        {!chiCho && <>
          <div className="goi-hai">
            <ONhapChu nhan="Tìm mã đơn hoặc mã giao dịch" type="search" name="tim-don" autoComplete="off" autoCapitalize="none" spellCheck={false} value={tim} onChange={(e) => datTim(e.target.value)} />
            <div className="o-nhap"><label htmlFor="tt-loc-tt">Trạng thái</label><select id="tt-loc-tt" value={loc} onChange={(e) => datLoc(e.target.value as typeof loc)}>
              <option value="">Tất cả</option>{TRANG_THAI.map((t) => <option key={t} value={t}>{tenTrangThaiDon(t)}</option>)}<option value="da-hoan">Đã hoàn tiền</option></select></div>
          </div>
          {ds && ds.length > 0 && <div className="qt-dem"><span>{ds.length} đơn và khoản tiền</span><button type="button" className="nut nho" onClick={() => xuatExcel("don-hang", bangExcel(ds))}>Tải về Excel</button></div>}
        </>}
      </section>

      {loiTai ? <LoiTai chu={loiTai} onThuLai={() => void tai()} />
        : !ds ? <DangTaiKhung chu="Đang tải đơn…" />
        : ds.length === 0
          ? <section className="khung-ph tt-trong"><p><b>{chiCho ? "Không có đơn hoặc khoản tiền nào cần xử lý." : tatCa?.length ? "Không có đơn nào khớp." : "Chưa có đơn hoặc khoản tiền nào."}</b></p></section>
          : (
            <ul className="tt-bai-ds" aria-label={`${ds.length} đơn và khoản tiền`}>
              {ds.map((d) => d.khongGanDon ? <KhoanLa key={d.id} d={d} onXuLy={() => moKhoan(d)} /> : (
                <li key={d.id} className="khung-ph tt-bai">
                  <div className="tt-bai-dau">
                    <div><b>{d.tenGoi}, {tien(d.soTien)}</b><span className="tt-nho">Gia đình <span title={d.giaDinhId}>{ngan(d.giaDinhId)}</span>, tạo lúc {gioViet(d.taoLuc)}</span></div>
                    {d.hoanLuc ? <span className="nhan-don" data-kieu="tat">Đã hoàn tiền</span> : <NhanDon trangThai={d.trangThai} />}
                  </div>
                  <MaDoSaoKe d={d} />
                  {d.lyDoChoKiemTra && <p className="tt-ghi"><b>Vì sao chờ kiểm tra: </b>{giu(d.lyDoChoKiemTra)}</p>}
                  {d.goiHetHanLuc && !d.hoanLuc && <p className="tt-nho">Gói đến hết {ngayViet(d.goiHetHanLuc)}</p>}
                  <div className="tt-hang-nut"><button type="button" className="nut nho" onClick={() => chonDon(d)}>Cấp gói cho gia đình này</button><Link className="nut nho" to={`/quan-tri/nha/${d.giaDinhId}`}>{d.trangThai === "da-tra" && !d.hoanLuc ? "Xem nhà, hoàn tiền" : "Xem nhà này"}</Link></div>
                </li>
              ))}
            </ul>
          )}

      </div>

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

      <HopHoi mo={khoan !== null} tieuDe="Đánh dấu khoản tiền đã xử lý?" onDong={() => { if (!dang) datKhoan(null); }}>
        <form className="tt-hop-khoan" onSubmit={(e) => void xuLyKhoan(e)} noValidate>
          <dl className="tt-thong-tin tt-gon">
            <div className="tt-dong"><dt>Số tiền nhận được</dt><dd>{khoan && tien(khoan.soTien)}</dd></div>
            <div className="tt-dong"><dt>Mã giao dịch</dt><dd className="tt-ma-don">{khoan?.maGiaoDich}</dd></div>
          </dl>
          <div className="o-nhap">
            <label htmlFor="tt-ly-do-khoan">Lý do (bắt buộc)</label>
            <p className="goi-y-nhap" id="tt-ly-do-khoan-goi-y">{giu("Ví dụ: ghi sai mã đơn, đã cấp gói tháng cho nhà chuyển tiền.")}</p>
            <textarea id="tt-ly-do-khoan" ref={oLyDoKhoan} rows={3} maxLength={500} autoFocus value={lyDoKhoan} onChange={(e) => { datLyDoKhoan(e.target.value); datLoiKhoan(""); }}
              aria-required="true" aria-invalid={loiKhoan ? true : undefined} aria-describedby={`tt-ly-do-khoan-goi-y${loiKhoan ? " tt-ly-do-khoan-loi" : ""}`} />
            {loiKhoan && <DongLoi id="tt-ly-do-khoan-loi">{loiKhoan}</DongLoi>}
          </div>
          <p>{giu("Việc này không mở gói cho ai và được ghi vào nhật ký kèm tên bạn.")}</p>
          <div className="hang-nut doc">
            <button className="nut chinh" disabled={dang}>{dang ? "Đang lưu…" : "Đã xử lý xong"}</button>
            <button type="button" className="nut" disabled={dang} onClick={() => datKhoan(null)}>Chưa xử lý</button>
          </div>
        </form>
      </HopHoi>
    </>
  );
}
