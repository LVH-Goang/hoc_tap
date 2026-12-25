import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import type { LoiApi } from "../luu-tru/tai-khoan";
import { DANG_TEN, suaTen } from "../luu-tru/ten-dang-nhap";
import type { LocTaiKhoan, MatKhauMoi, TaiKhoanPh } from "../luu-tru/thanh-toan";
import { useQuanTri } from "../thanh-toan";
import { DangTaiKhung, LoiTai, ngayViet } from "../thanh-phan/GoiHoc";
import { DongLoi, DongThanhCong, HopHoi, ONhapChu, cauLoiApi, denOLoi, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { KhungQuanTri } from "./QuanTriKhung";
import { HopLyDo, xuatExcel } from "./quan-tri-chung";
import { BAT_THANH_TOAN } from "../luu-tru/bat-thanh-toan";
import "./thanh-toan.css";

/**
 * Quản trị xem tài khoản phụ huynh, tích VIP (học hết, không cần mua gói), và cấp tài khoản mới: tên đăng nhập và mật khẩu, không cần email. Đường dẫn: /quan-tri/tai-khoan
 * Mật khẩu máy tạo, chỉ hiện một lần trong hộp ngay sau khi tạo hoặc đặt lại; đóng hộp là không xem lại được.
 */
export default function QuanTriTaiKhoan() {
  return <KhungQuanTri tieuDe="Tài khoản phụ huynh" moTa="Tìm, cấp, khoá, xoá tài khoản và tích VIP cho nhà được học hết." chiQuanTri>{() => <NoiDung />}</KhungQuanTri>;
}

function NoiDung() {
  const qt = useQuanTri(), di = useNavigate();
  const tu = useLocation().state as { loc?: LocTaiKhoan; xong?: string } | null;
  const [tim, datTim] = useState(""), [loc, datLoc] = useState<LocTaiKhoan>(tu?.loc ?? "tat-ca"), [xong, datXong] = useState(tu?.xong ?? "");
  const [xoa, datXoa] = useState<TaiKhoanPh | null>(null);
  const [ds, datDs] = useState<TaiKhoanPh[] | null>(null);
  const [loiTai, datLoiTai] = useState("");
  const [ten, datTen] = useState(""), [ghiChu, datGhiChu] = useState(""), [vip, datVip] = useState(false);
  const [loiTen, datLoiTen] = useState(""), [loiGui, datLoiGui] = useState("");
  const [vua, datVua] = useState<(MatKhauMoi & { datLai: boolean }) | null>(null);
  const [hoi, datHoi] = useState<TaiKhoanPh | null>(null), [loiHoi, datLoiHoi] = useState("");
  const [dangVip, datDangVip] = useState(""), [loiVip, datLoiVip] = useState<{ id: string; chu: string } | null>(null);
  const { dang, chay } = useDangXuLy();
  const luot = useRef(0);

  /** Hết phiên thì về màn đăng nhập; lỗi khác trả câu để hiện */
  const xemLoi = useCallback((l: LoiApi): string => {
    if (l.ma === "HET_PHIEN") { di("/quan-tri", { replace: true }); return ""; }
    return l.ma === "DU_LIEU_SAI" ? l.thongBao : cauLoiApi(l);
  }, [di]);

  const tai = useCallback(async (tu: string) => {
    const n = ++luot.current;
    const r = await qt.dsTaiKhoan(tu, loc);
    if (n !== luot.current) return; // đã gõ tiếp: bỏ kết quả cũ
    if (r.ok) { datDs(r.gt); datLoiTai(""); } else datLoiTai(xemLoi(r.loi));
  }, [qt, loc, xemLoi]);
  useEffect(() => { const h = setTimeout(() => void tai(tim), tim ? 300 : 0); return () => clearTimeout(h); }, [tai, tim]);

  async function tao(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    datLoiGui("");
    if (!DANG_TEN.test(ten)) { datLoiTen("Từ 3 đến 30 chữ, bắt đầu bằng chữ hoặc số"); denOLoi(e); return; }
    datLoiTen("");
    await chay(async () => {
      const r = await qt.taoTaiKhoan(ten, ghiChu.trim(), vip);
      if (!r.ok) { const c = xemLoi(r.loi); if (r.loi.ma === "DU_LIEU_SAI") datLoiTen(c); else datLoiGui(c); return; }
      datVua({ ...r.gt, datLai: false }); datTen(""); datGhiChu(""); datVip(false);
      await tai(tim);
    });
  }

  /** Tích là lưu ngay. Không lưu được thì ô trở về như cũ và báo ngay dưới dòng đó. */
  async function doiVip(t: TaiKhoanPh, moi: boolean) {
    const gan = (v: boolean) => datDs((d) => d && d.map((x) => (x.id === t.id ? { ...x, vip: v } : x)));
    datLoiVip(null); datDangVip(t.id); gan(moi);
    const r = await qt.datVip(t.giaDinhId, moi).catch(() => null);
    datDangVip("");
    if (!r?.ok) { gan(!moi); datLoiVip({ id: t.id, chu: r ? xemLoi(r.loi) : "Chưa lưu được. Thử lại nhé." }); }
  }

  async function datLai() {
    if (!hoi) return;
    datLoiHoi("");
    await chay(async () => {
      const r = await qt.datLaiMatKhau(hoi.id);
      if (!r.ok) { datLoiHoi(xemLoi(r.loi)); return; }
      datHoi(null); datVua({ ...r.gt, datLai: true });
    });
  }

  return (
    <>
      <div className="tt-cot-ds">
        <section className="khung-ph" aria-label="Tìm tài khoản">
          <ONhapChu nhan="Tìm theo tên, email hoặc ghi chú" type="search" name="tim" autoComplete="off" autoCapitalize="none" spellCheck={false} value={tim} onChange={(e) => datTim(e.target.value)} />
          <div className="nhom-chon qt-loc" role="group" aria-label="Lọc tài khoản">{LOC.map(([m, t]) => <button key={m} type="button" className="nut nho" aria-pressed={loc === m} onClick={() => datLoc(m)}>{t}</button>)}</div>
          {ds && ds.length > 0 && <div className="qt-dem"><span>{ds.length} tài khoản</span><button type="button" className="nut nho" onClick={() => xuatExcel("tai-khoan", bangExcel(ds))}>Tải về Excel</button></div>}
        </section>
        {xong && <DongThanhCong>{xong}</DongThanhCong>}
        {loiTai ? <LoiTai chu={loiTai} onThuLai={() => void tai(tim)} />
          : !ds ? <DangTaiKhung chu="Đang tải tài khoản…" />
          : ds.length === 0
            ? <section className="khung-ph tt-trong"><p><b>{tim.trim() || loc !== "tat-ca" ? "Không có tài khoản nào khớp." : "Chưa có tài khoản nào."}</b></p>{!tim.trim() && loc === "tat-ca" && <p>{giu("Gõ tên đăng nhập ở khung Cấp tài khoản mới để bắt đầu.")}</p>}</section>
            : (
              <ul className="tt-bai-ds" aria-label={`${ds.length} tài khoản`}>
                {ds.map((t) => (
                  <li key={t.id} className="khung-ph tt-bai" data-vip={t.vip || undefined}>
                    <div className="tt-bai-dau">
                      <div className="tt-ten-tk"><Link to={`/quan-tri/nha/${t.giaDinhId}`}>{t.ten}</Link>{(t.lienHe || t.ghiChu) && <span>{[t.lienHe, t.ghiChu].filter(Boolean).join(", ")}</span>}<span className="tt-nho">{t.tuDangKy ? "Tự đăng ký" : "Được cấp"} ngày {ngayViet(t.taoLuc)}{t.goiHetHanLuc && `, gói đến hết ${ngayViet(t.goiHetHanLuc)}`}</span></div>
                      <label className="tt-o-vip"><input type="checkbox" checked={t.vip} disabled={dangVip === t.id} aria-label={`VIP cho ${t.ten}`} onChange={(e) => void doiVip(t, e.target.checked)} /><span>VIP</span></label>
                    </div>
                    {loiVip?.id === t.id && <DongLoi>{loiVip.chu}</DongLoi>}
                    <div className="tt-hang-nut">
                      {t.khoa && <span className="nhan-don" data-kieu="khoa">Đang khoá</span>}
                      <Link className="nut nho" to={`/quan-tri/nha/${t.giaDinhId}`} aria-label={`Chi tiết ${t.ten}`}>Chi tiết</Link>
                      {t.coTen && <button type="button" className="nut nho" onClick={() => { datLoiHoi(""); datHoi(t); }}>Đặt lại mật khẩu</button>}
                      <Link className="nut nho" to="/quan-tri/don" state={{ giaDinhId: t.giaDinhId }}>Cấp gói</Link>
                      <button type="button" className="nut nho nguy" aria-label={`Xoá ${t.ten}`} onClick={() => { datXong(""); datXoa(t); }}>Xoá</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
      </div>

      <form className="khung-ph tt-cap" onSubmit={(e) => void tao(e)} noValidate aria-busy={dang}>
        <h2>Cấp tài khoản mới</h2>
        <ONhapChu nhan="Tên đăng nhập" name="ten-moi" autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={30}
          goiY="Chữ thường không dấu và số, ví dụ mebong3a." value={ten} onChange={(e) => { datTen(suaTen(e.target.value)); datLoiTen(""); }} loi={loiTen} />
        <ONhapChu nhan="Ghi chú (không bắt buộc)" name="ghi-chu" autoComplete="off" maxLength={120}
          goiY="Để nhớ là nhà nào, ví dụ mẹ Lan, Zalo. Không ghi thông tin của bé." value={ghiChu} onChange={(e) => datGhiChu(e.target.value)} />
        <label className="o-tich"><input type="checkbox" checked={vip} onChange={(e) => datVip(e.target.checked)} /><span>Cho học VIP<small>Mở mọi bài, không cần mua gói.</small></span></label>
        {loiGui && <DongLoi>{loiGui}</DongLoi>}
        <button className="nut chinh" disabled={dang}>{dang ? "Đang tạo…" : "Tạo tài khoản"}</button>
      </form>

      <HopHoi mo={hoi !== null} tieuDe="Đặt lại mật khẩu?" onDong={() => { if (!dang) datHoi(null); }}>
        <p>Mật khẩu cũ của <b>{hoi?.ten}</b> sẽ hết dùng được, các máy đang đăng nhập phải đăng nhập lại. Dữ liệu học của bé vẫn còn.</p>
        {hoi?.tuDangKy && <p>{hoi.lienHe ? <>Chỉ làm khi người nhắn đúng là <b>{hoi.lienHe}</b>, số phụ huynh ghi lúc đăng ký.</> : "Phụ huynh không ghi số liên hệ lúc đăng ký. Hỏi kỹ để chắc đúng chủ tài khoản, ví dụ biệt danh và lớp của các bé."}</p>}
        {loiHoi && <DongLoi>{loiHoi}</DongLoi>}
        <div className="hang-nut doc">
          <button type="button" className="nut chinh" autoFocus disabled={dang} onClick={() => void datLai()}>{dang ? "Đang đặt lại…" : "Đặt lại mật khẩu"}</button>
          <button type="button" className="nut" disabled={dang} onClick={() => datHoi(null)}>Để nguyên</button>
        </div>
      </HopHoi>
      <HopLyDo mo={xoa !== null} nguy goTen={xoa?.ten ?? ""} tieuDe="Xoá hẳn tài khoản này?" nut="Xoá hẳn" dangLam="Đang xoá…" viDu="Ví dụ: phụ huynh nhắn xin xoá ngày 24/12." onDong={() => datXoa(null)}
        onLam={async (ly, ten) => { const r = await qt.xoaTaiKhoan(xoa!.id, ten, ly); if (r.ok) { datXong(`Đã xoá tài khoản ${xoa!.ten}.`); datXoa(null); await tai(tim); } return r; }}>
        <p>{giu("Hồ sơ các bé, tiến độ học và đơn hàng của nhà này mất hết, không lấy lại được.")}</p>
        <p>{giu("Chỉ muốn chặn tạm thì mở Chi tiết rồi chọn Khoá tài khoản.")}</p>
      </HopLyDo>
      <HopGiao vua={vua} onDong={() => datVua(null)} />
    </>
  );
}

const LOC: [LocTaiKhoan, string][] = [["tat-ca", "Tất cả"], ...(BAT_THANH_TOAN ? [["con-goi", "Còn gói"], ["sap-het", "Sắp hết gói"], ["het-goi", "Hết gói"], ["chua-mua", "Chưa mua"]] as [LocTaiKhoan, string][] : []), ["vip", "VIP"], ["khoa", "Đang khoá"]];
const bangExcel = (ds: TaiKhoanPh[]) => [["Tên đăng nhập", "Số liên hệ", "Ghi chú", "Cách tạo", "Ngày tạo", "VIP", "Gói đến", "Trạng thái"],
  ...ds.map((t) => [t.ten, t.lienHe, t.ghiChu, t.tuDangKy ? "Tự đăng ký" : "Được cấp", ngayViet(t.taoLuc), t.vip ? "VIP" : "", ngayViet(t.goiHetHanLuc), t.khoa ? "Đang khoá" : "Đang dùng"])];

/** Hộp giao tài khoản: chép cả lời nhắn để dán vào Zalo cho phụ huynh */
function HopGiao({ vua, onDong }: { vua: (MatKhauMoi & { datLai: boolean }) | null; onDong: () => void }) {
  const [chep, datChep] = useState<"" | "xong" | "loi">("");
  useEffect(() => { datChep(""); }, [vua]);
  async function chepTin() {
    if (!vua) return;
    try {
      await navigator.clipboard.writeText(`Tài khoản Khu vườn của em\nTrang đăng nhập: ${location.origin}/dang-nhap\nTên đăng nhập: ${vua.ten}\nMật khẩu: ${vua.matKhau}\n${vua.maKhoiPhuc && `Mã khôi phục: ${vua.maKhoiPhuc} (giữ lại, để tự đặt mật khẩu mới khi quên)\n`}Đăng nhập xong, bố mẹ vào mục Tài khoản để đổi mật khẩu riêng.`);
      datChep("xong");
    } catch { datChep("loi"); }
  }
  return (
    <HopHoi mo={vua !== null} tieuDe={vua?.datLai ? "Mật khẩu mới" : "Đã tạo tài khoản"} onDong={onDong}>
      <dl className="tt-thong-tin tt-gon tt-giao">
        <div className="tt-dong"><dt>Tên đăng nhập</dt><dd>{vua?.ten}</dd></div>
        <div className="tt-dong"><dt>Mật khẩu</dt><dd>{vua?.matKhau}</dd></div>
        {vua?.maKhoiPhuc && <div className="tt-dong"><dt>Mã khôi phục</dt><dd>{vua.maKhoiPhuc}</dd></div>}
      </dl>
      <p><b>Chỉ hiện lần này.</b> Chép gửi phụ huynh trước khi đóng. Lỡ mất thì đặt lại mật khẩu mới.</p>
      {chep === "loi" && <DongLoi>Trình duyệt không cho chép. Bôi đen tên và mật khẩu ở trên để chép tay nhé.</DongLoi>}
      <div className="hang-nut doc">
        <button type="button" className="nut chinh" autoFocus onClick={() => void chepTin()}>{chep === "xong" ? "Đã chép" : "Chép tin gửi phụ huynh"}</button>
        <button type="button" className="nut" onClick={onDong}>Đóng</button>
      </div>
    </HopHoi>
  );
}
