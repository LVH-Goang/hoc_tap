import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { KetQuaApi } from "../luu-tru/tai-khoan";
import type { MayMoi, MayXacThuc, VaiTroQuanTri } from "../luu-tru/thanh-toan";
import { useQuanTri } from "../thanh-toan";
import { DangTaiKhung, LoiTai, ngayViet } from "../thanh-phan/GoiHoc";
import { MaQR } from "../thanh-phan/MaQR";
import { Bt, DongThanhCong, HopHoi, ONhapChu, denOLoi, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { KhungQuanTri } from "./QuanTriKhung";
import { useLoiQuanTri } from "./quan-tri-chung";
import "./thanh-toan.css";
import "./quan-tri.css";

/** Ứng dụng xác thực của người đang đăng nhập: thêm điện thoại mới, gỡ điện thoại cũ. Quản trị và giáo viên đều có. Đường dẫn: /quan-tri/ma-xac-thuc */
export default function QuanTriMaXacThuc() {
  return <KhungQuanTri tieuDe="Mã xác thực" moTa="Điện thoại dùng để lấy mã 6 số mỗi lần đăng nhập.">{() => <NoiDung />}</KhungQuanTri>;
}

const soMa = (v: string) => v.replace(/\D/g, "").slice(0, 6);
const OMa = ({ nhan, goiY, gt, doi, loi }: { nhan: string; goiY?: string; gt: string; doi: (v: string) => void; loi: string }) =>
  <ONhapChu nhan={nhan} goiY={goiY} name="ma-hai-lop" className="mx-ma" inputMode="numeric" autoComplete="one-time-code" spellCheck={false} value={gt} onChange={(e) => doi(soMa(e.target.value))} loi={loi} />;

/** Ba bước cài mã: quét, gõ mã đang hiện, xong. Dùng ở đây và ở màn đăng nhập khi cài lần đầu. */
export function CaiMa({ may, xacNhan, onXong, onHuy }: { may: MayMoi; xacNhan: (ma: string) => Promise<KetQuaApi<VaiTroQuanTri>>; onXong: (v: VaiTroQuanTri) => void; onHuy: () => void }) {
  const [ma, datMa] = useState(""), [loi, datLoi] = useState(""), [chep, datChep] = useState<"" | "xong" | "loi">("");
  const { dang, chay } = useDangXuLy(), xemLoi = useLoiQuanTri(), dau = useRef<HTMLHeadingElement>(null);
  useEffect(() => { dau.current?.focus(); }, []);
  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (ma.length !== 6) { datLoi("Gõ đủ 6 chữ số đang hiện trên điện thoại"); denOLoi(e); return; }
    await chay(async () => { datLoi(""); const r = await xacNhan(ma); if (r.ok) onXong(r.gt); else { datMa(""); datLoi(xemLoi(r.loi)); } });
  }
  return (
    <section className="khung-ph mx-cai" aria-labelledby="mx-tieu-de">
      <h2 id="mx-tieu-de" ref={dau} tabIndex={-1}>Cài mã cho {may.ten}</h2>
      <div className="mx-hai">
        <div className="tt-qr-ma"><MaQR noiDung={may.maQR} nhan="Mã QR để quét bằng ứng dụng xác thực" /></div>
        <ol className="mx-buoc">
          <li><b>Mở ứng dụng xác thực</b><span>{giu("Google Authenticator hoặc Microsoft Authenticator, tải miễn phí trên điện thoại.")}</span></li>
          <li><b>Quét mã QR này</b><span>Trong ứng dụng, bấm dấu cộng rồi chọn quét mã.</span>
            <details><summary>Không quét được?</summary><p>Chọn nhập khoá bằng tay rồi gõ:</p><code className="mx-khoa">{may.khoa.replace(/(.{4})(?=.)/g, "$1 ")}</code>
              <button type="button" className="nut nho" onClick={() => void navigator.clipboard.writeText(may.khoa).then(() => datChep("xong"), () => datChep("loi"))}><Bt ten={chep === "xong" ? "dung" : "chep"} co={20} />{chep === "xong" ? "Đã chép khoá" : "Chép khoá"}</button>
              {chep === "loi" && <p>Máy không cho chép. Gõ tay giúp nhé.</p>}</details></li>
          <li><b>Gõ mã đang hiện</b>
            <form onSubmit={(e) => void gui(e)} noValidate aria-busy={dang}>
              <OMa nhan="Mã 6 chữ số" gt={ma} doi={(v) => { datMa(v); datLoi(""); }} loi={loi} />
              <div className="hang-nut"><button className="nut chinh" disabled={dang}>{dang ? "Đang kiểm tra…" : "Xác nhận"}</button><button type="button" className="nut" disabled={dang} onClick={onHuy}>Bỏ, không cài</button></div>
            </form></li>
        </ol>
      </div>
      <p className="ghi-chu tt-ghi-nho"><Bt ten="canh-bao" co={20} /><span>{giu("Mã QR và khoá chỉ hiện lần này. Đừng chụp gửi cho ai.")}</span></p>
    </section>
  );
}

function NoiDung() {
  const qt = useQuanTri(), xemLoi = useLoiQuanTri();
  const [ds, datDs] = useState<MayXacThuc[] | null>(null), [loiTai, datLoiTai] = useState(""), [xong, datXong] = useState("");
  const [ten, datTen] = useState(""), [loiTen, datLoiTen] = useState(""), [may, datMay] = useState<MayMoi | null>(null);
  const [go, datGo] = useState<MayXacThuc | null>(null), [ma, datMa] = useState(""), [loiMa, datLoiMa] = useState("");
  const { dang, chay } = useDangXuLy();
  const tai = useCallback(async () => { datLoiTai(""); const r = await qt.dsMayXacThuc(); if (r.ok) datDs(r.gt); else datLoiTai(xemLoi(r.loi)); }, [qt, xemLoi]);
  useEffect(() => { void tai(); }, [tai]);

  async function them(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); datXong("");
    if (!ten.trim()) { datLoiTen("Đặt tên để sau này biết là máy nào"); denOLoi(e); return; }
    await chay(async () => { const r = await qt.themMay(ten.trim()); if (r.ok) datMay(r.gt); else datLoiTen(xemLoi(r.loi)); });
  }
  async function goBo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const x = go!;
    if (ma.length !== 6) { datLoiMa("Gõ đủ 6 chữ số"); denOLoi(e); return; }
    await chay(async () => { const r = await qt.goMay(x.id, ma); if (r.ok) { datGo(null); datXong(`Đã gỡ ${x.ten}. Mã trên máy đó không dùng được nữa.`); await tai(); } else { datMa(""); datLoiMa(xemLoi(r.loi)); } });
  }

  if (may) return <CaiMa may={may} xacNhan={(m) => qt.xacNhanMay(may, m)} onHuy={() => datMay(null)} onXong={() => { datXong(`Đã thêm ${may.ten}. Từ nay dùng được mã trên máy này.`); datMay(null); datTen(""); void tai(); }} />;
  return (
    <>
      <div className="tt-cot-ds">
        {xong && <DongThanhCong>{giu(xong)}</DongThanhCong>}
        {loiTai ? <LoiTai chu={loiTai} onThuLai={() => void tai()} /> : !ds ? <DangTaiKhung chu="Đang xem các điện thoại…" /> : <>
          {ds.length === 1 && <p className="dong-bo" data-kieu="luu-y"><Bt ten="canh-bao" /><span><b>Mới có một điện thoại.</b> {giu("Mất máy này là không vào được khu quản trị. Nên thêm một máy dự phòng.")}</span></p>}
          <ul className="tt-bai-ds" aria-label="Điện thoại đang dùng">{ds.map((x) => (
            <li key={x.id} className="khung-ph mx-may"><span className="mx-hinh" aria-hidden="true"><Bt ten="may-khac" co={26} /></span>
              <div><b>{x.ten}</b><span className="tt-nho">Thêm ngày {ngayViet(x.themLuc)}</span></div>
              {ds.length > 1 && <button type="button" className="nut nho" disabled={dang} aria-label={`Gỡ ${x.ten}`} onClick={() => { datGo(x); datMa(""); datLoiMa(""); datXong(""); }}>Gỡ</button>}
            </li>
          ))}</ul>
        </>}
      </div>
      <form className="khung-ph tt-cap" onSubmit={(e) => void them(e)} noValidate aria-busy={dang}>
        <h2>Thêm điện thoại</h2>
        <p>Đổi điện thoại thì thêm máy mới trước, rồi mới gỡ máy cũ.</p>
        <ONhapChu nhan="Tên điện thoại" goiY="Ví dụ: Điện thoại mới, Máy dự phòng" name="ten-may" autoComplete="off" maxLength={30} value={ten} onChange={(e) => { datTen(e.target.value); datLoiTen(""); }} loi={loiTen} />
        <button className="nut chinh" disabled={dang}>{dang && !go ? "Đang tạo mã…" : "Tiếp tục"}</button>
      </form>
      <HopHoi mo={!!go} tieuDe={go ? `Gỡ ${go.ten}?` : ""} onDong={() => { if (!dang) datGo(null); }}>
        <form className="tt-hop-khoan" onSubmit={(e) => void goBo(e)} noValidate aria-busy={dang}>
          <p>Gõ mã trên một điện thoại khác còn giữ, để chắc bạn vẫn đăng nhập được sau khi gỡ.</p>
          <OMa nhan="Mã trên điện thoại còn giữ" gt={ma} doi={(v) => { datMa(v); datLoiMa(""); }} loi={loiMa} />
          <div className="hang-nut doc"><button className="nut nguy" disabled={dang}>{dang ? "Đang gỡ…" : "Gỡ điện thoại này"}</button><button type="button" className="nut" disabled={dang} onClick={() => datGo(null)}>Để nguyên</button></div>
        </form>
      </HopHoi>
    </>
  );
}
