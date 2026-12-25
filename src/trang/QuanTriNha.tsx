import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { BAT_THANH_TOAN } from "../luu-tru/bat-thanh-toan";
import type { ChiTietNha, DonQuanTri } from "../luu-tru/thanh-toan";
import { useQuanTri } from "../thanh-toan";
import { DangTaiKhung, LoiTai, NhanDon, gioViet, ngayConLai, ngayViet, tien } from "../thanh-phan/GoiHoc";
import { DongLoi, DongThanhCong, ONhapChu, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { KhungQuanTri } from "./QuanTriKhung";
import { DsNhatKy, HopLyDo, useLoiQuanTri } from "./quan-tri-chung";
import "./thanh-toan.css";
import "./thuong.css";
import "./quan-tri.css";

/** Một nhà: liên hệ, gói, các bé (chỉ lớp và số lượt, không có tên bé), đơn, nhật ký; khoá, hoàn tiền, xoá. Đường dẫn: /quan-tri/nha/:giaDinhId */
export default function QuanTriNha() {
  const { giaDinhId = "" } = useParams();
  return <KhungQuanTri tieuDe="Chi tiết tài khoản" chiQuanTri>{() => <NoiDung key={giaDinhId} giaDinhId={giaDinhId} />}</KhungQuanTri>;
}

function NoiDung({ giaDinhId }: { giaDinhId: string }) {
  const qt = useQuanTri(), di = useNavigate(), xemLoi = useLoiQuanTri();
  const [d, datD] = useState<ChiTietNha | null>(null), [loi, datLoi] = useState(""), [xong, datXong] = useState(""), [loiVip, datLoiVip] = useState("");
  const [hoi, datHoi] = useState<"khoa" | "xoa" | null>(null), [hoan, datHoan] = useState<DonQuanTri | null>(null);
  const { dang, chay } = useDangXuLy();
  const tai = useCallback(async () => { datLoi(""); const r = await qt.chiTietNha(giaDinhId); if (r.ok) datD(r.gt); else datLoi(xemLoi(r.loi)); }, [qt, giaDinhId, xemLoi]);
  useEffect(() => { void tai(); }, [tai]);
  if (loi) return <LoiTai chu={loi} onThuLai={() => void tai()} />;
  if (!d) return <DangTaiKhung chu="Đang mở tài khoản…" />;

  const t = d.taiKhoan, con = t.goiHetHanLuc ? ngayConLai(t.goiHetHanLuc) : 0, daTra = d.don.filter((x) => x.trangThai === "da-tra" && !x.hoanLuc);
  const lam = async (viec: () => Promise<{ ok: boolean }>, cau: string) => { const r = await viec(); if (r.ok) { datHoi(null); datHoan(null); datXong(cau); await tai(); } };
  const doiVip = () => void chay(async () => {
    datLoiVip(""); const r = await qt.datVip(t.giaDinhId, !t.vip);
    if (r.ok) { datXong(t.vip ? "Đã bỏ VIP." : "Đã bật VIP. Nhà này học được mọi bài."); await tai(); } else datLoiVip(xemLoi(r.loi));
  });
  const moKhoa = () => void chay(async () => {
    datLoiVip(""); const r = await qt.datKhoa(t.id, false, "");
    if (r.ok) { datXong("Đã mở khoá. Phụ huynh đăng nhập lại được."); await tai(); } else datLoiVip(xemLoi(r.loi));
  });

  return (
    <div className="qb">
      <section className="khung-ph qb-dai nha-dau" aria-label="Tài khoản">
        <Link className="nha-ve" to="/quan-tri/tai-khoan">Về danh sách</Link>
        <div className="nha-ten"><h2>{t.ten}</h2>{t.khoa && <span className="nhan-don" data-kieu="khoa">Đang khoá</span>}{t.vip && <span className="nhan-don" data-kieu="luu-y">VIP</span>}</div>
        {xong && <DongThanhCong>{giu(xong)}</DongThanhCong>}
        <dl className="nha-tin">
          <div><dt>{t.tuDangKy ? "Tự đăng ký" : "Được cấp"}</dt><dd>{ngayViet(t.taoLuc)}</dd></div>
          <div><dt>Đăng nhập gần nhất</dt><dd>{d.dangNhapLuc ? gioViet(d.dangNhapLuc) : "Chưa lần nào"}</dd></div>
          <div><dt>Gói học</dt><dd>{t.goiHetHanLuc ? (con > 0 ? `Đến ${ngayViet(t.goiHetHanLuc)}, còn ${con} ngày` : `Hết hạn ${ngayViet(t.goiHetHanLuc)}`) : "Chưa có gói"}</dd></div>
        </dl>
        {loiVip && <DongLoi>{loiVip}</DongLoi>}
        <div className="tt-hang-nut">
          <button type="button" className="nut nho" disabled={dang} onClick={doiVip}>{t.vip ? "Bỏ VIP" : "Bật VIP"}</button>
          {BAT_THANH_TOAN && <Link className="nut nho" to="/quan-tri/don" state={{ giaDinhId: t.giaDinhId }}>Cấp gói</Link>}
          {t.khoa ? <button type="button" className="nut nho" disabled={dang} onClick={moKhoa}>Mở khoá</button> : <button type="button" className="nut nho" onClick={() => { datXong(""); datHoi("khoa"); }}>Khoá tài khoản</button>}
          <button type="button" className="nut nho nguy" onClick={() => { datXong(""); datHoi("xoa"); }}>Xoá tài khoản</button>
        </div>
      </section>

      <section className="khung-ph" aria-labelledby="nha-be">
        <h2 id="nha-be">Các bé</h2>
        {d.be.length ? <ul className="th-ds">{d.be.map((b, i) => <li key={i}><b>Bé {i + 1}, lớp {b.lop}</b><span>{b.luot30} lượt</span><span className="tt-nho">{b.hocLuc ? `Học gần nhất ${gioViet(b.hocLuc)}` : "Chưa có lượt học nào"}</span></li>)}</ul> : <p>Nhà này chưa có hồ sơ bé.</p>}
        <p className="bc-phu">{giu("Số lượt tính trong 30 ngày qua. Trang quản trị không hiện tên bé.")}</p>
      </section>
      {t.coTen ? <GhiChu key={`${t.ghiChu}|${t.lienHe}`} id={t.id} ghiChu={t.ghiChu} lienHe={t.lienHe} onXong={() => { datXong("Đã lưu ghi chú."); void tai(); }} />
        : <section className="khung-ph"><h2>Liên hệ</h2><p>{giu("Tài khoản này đăng nhập bằng email ở trên. Liên hệ phụ huynh qua email đó.")}</p></section>}

      <section className="khung-ph" aria-labelledby="nha-don">
        <h2 id="nha-don">Đơn hàng</h2>
        {d.don.length ? <ul className="nha-don">{d.don.map((x) => (
          <li key={x.id}>
            <div className="tt-bai-dau"><div><b>{x.tenGoi}, {tien(x.soTien)}</b><span className="tt-nho">{gioViet(x.taoLuc)}{x.maDon && `, ${x.maDon}`}</span></div>{x.hoanLuc ? <span className="nhan-don" data-kieu="tat">Đã hoàn tiền</span> : <NhanDon trangThai={x.trangThai} />}</div>
            {x.trangThai === "da-tra" && !x.hoanLuc && <button type="button" className="nut nho" onClick={() => { datXong(""); datHoan(x); }}>Hoàn tiền</button>}
          </li>
        ))}</ul> : <p>Chưa có đơn nào.</p>}
      </section>
      <section className="khung-ph" aria-labelledby="nha-nk">
        <h2 id="nha-nk">Quản trị đã làm</h2>
        {d.nhatKy.length ? <DsNhatKy ds={d.nhatKy} anVe /> : <p>Chưa có việc nào với nhà này.</p>}
      </section>

      <HopLyDo mo={hoi === "khoa"} tieuDe="Khoá tài khoản này?" nut="Khoá tài khoản" dangLam="Đang khoá…" viDu="Ví dụ: dùng chung tài khoản cho cả lớp, đã nhắc hai lần." onDong={() => datHoi(null)}
        onLam={async (ly) => { const r = await qt.datKhoa(t.id, true, ly); await lam(async () => r, "Đã khoá. Phụ huynh không đăng nhập được cho tới khi mở khoá."); return r; }}>
        <p><b>{t.ten}</b> bị đăng xuất khỏi mọi máy và không đăng nhập lại được. Dữ liệu của các bé vẫn còn, mở khoá là dùng tiếp.</p>
      </HopLyDo>
      <HopLyDo mo={hoi === "xoa"} nguy goTen={t.ten} tieuDe="Xoá hẳn tài khoản này?" nut="Xoá hẳn" dangLam="Đang xoá…" viDu="Ví dụ: phụ huynh nhắn xin xoá ngày 24/12." onDong={() => datHoi(null)}
        onLam={async (ly, ten) => { const r = await qt.xoaTaiKhoan(t.id, ten, ly); if (r.ok) di("/quan-tri/tai-khoan", { replace: true, state: { xong: `Đã xoá tài khoản ${t.ten}.` } }); return r; }}>
        <p>{giu(`Mất hết và không lấy lại được: ${d.be.length} hồ sơ bé, tiến độ học, ${d.don.length} đơn hàng.`)}</p>
        {daTra.length > 0 && <p className="tt-ghi">{giu(`Nhà này đã trả ${tien(daTra.reduce((a, x) => a + x.soTien, 0))}. Xoá rồi thì báo cáo tiền không còn khoản này, chỉ còn trong nhật ký.`)}</p>}
        <p>{giu("Chỉ muốn chặn tạm thì chọn Khoá tài khoản.")}</p>
      </HopLyDo>
      <HopLyDo mo={hoan !== null} tieuDe="Ghi nhận đã hoàn tiền?" nut="Đã hoàn tiền" dangLam="Đang ghi…" viDu="Ví dụ: phụ huynh xin hoàn trong 7 ngày đầu, đã chuyển trả." onDong={() => datHoan(null)}
        onLam={async (ly) => { const r = await qt.hoanTien(hoan!.id, ly); await lam(async () => r, "Đã ghi nhận hoàn tiền và trừ ngày của gói."); return r; }}>
        <p>Web không tự chuyển tiền. Hãy chuyển trả <b>{hoan && tien(hoan.soTien)}</b> cho phụ huynh trước, rồi ghi nhận ở đây.</p>
        <p>{giu("Những ngày chưa dùng của đơn này bị trừ khỏi gói.")}</p>
      </HopLyDo>
    </div>
  );
}

function GhiChu({ id, ghiChu, lienHe, onXong }: { id: string; ghiChu: string; lienHe: string; onXong: () => void }) {
  const qt = useQuanTri(), xemLoi = useLoiQuanTri();
  const [g, datG] = useState(ghiChu), [l, datL] = useState(lienHe), [loi, datLoi] = useState("");
  const { dang, chay } = useDangXuLy();
  const gui = (e: FormEvent) => { e.preventDefault(); void chay(async () => { datLoi(""); const r = await qt.suaGhiChu(id, g.trim(), l.trim()); if (r.ok) onXong(); else datLoi(xemLoi(r.loi)); }); };
  return (
    <form className="khung-ph" onSubmit={gui} aria-labelledby="nha-ghi">
      <h2 id="nha-ghi">Liên hệ và ghi chú</h2>
      <ONhapChu nhan="Số liên hệ" name="lien-he" autoComplete="off" maxLength={120} value={l} onChange={(e) => datL(e.target.value)} />
      <ONhapChu nhan="Ghi chú" name="ghi-chu" autoComplete="off" maxLength={120} goiY="Chỉ quản trị thấy. Không ghi thông tin của bé." value={g} onChange={(e) => datG(e.target.value)} />
      {loi && <DongLoi>{loi}</DongLoi>}
      <button className="nut" disabled={dang || (g.trim() === ghiChu && l.trim() === lienHe)}>{dang ? "Đang lưu…" : "Lưu"}</button>
    </form>
  );
}
