import { useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import type { Lop } from "../kieu";
import { CON_VAT, ConVat, BieuTuong, Cay } from "../thanh-phan/Ve";
import { maMoi, type Be } from "../luu-tru/kieu-luu";
import { DangTai } from "../thanh-phan/TrangThai";
import { tenKemLop } from "../thanh-phan/DauTrang";
import { DongLoi } from "../thanh-phan/PhuHuynh";
import { useTaiKhoan } from "../tai-khoan";
import { useVuon } from "../vuon";
import "./chon-be.css";

export const TOI_DA_BE = 10; // máy chủ giới hạn 10 bé mỗi nhà
/** Bỏ khoảng trắng thừa ở đầu, cuối và giữa tên */
export const gonTen = (s: string) => s.trim().replace(/\s+/g, " ");
const chuanTen = (s: string) => gonTen(s).normalize("NFC").toLocaleLowerCase("vi");

/** Mây và mặt trời ở góc trời, đồi ở chân trang: cảnh chung của các màn chọn bé, tạo bé, Góc của em, góc phụ huynh */
export const MayTroi = () => <>
  <svg className="troi-goc trai" viewBox="396 66 128 62" aria-hidden="true"><path d="M420 92c0-22 30-28 40-10 14-14 44-4 40 16 20 0 22 26 2 26h-88c-22 0-20-32 6-32z" fill="#FCFEFA" /></svg>
  <svg className="troi-goc phai" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="42" fill="#F6B73C" /></svg>
</>;
export const DoiChan = () => (
  <svg className="chan-vuon" viewBox="0 0 1200 180" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 92C200 22 420 34 640 80s390 36 560-34v134H0z" fill="#8DBBA8" /><path d="M0 138C260 80 520 92 760 126s320 14 440-22v76H0z" fill="#5C9A82" />
  </svg>
);

/** Hình chọn sẵn khi thêm bé: hình chưa bé nào dùng, để không chọn sẵn đúng hình gây trùng */
export const hinhMacDinh = (ds: Be[]) => (CON_VAT.find((c) => !ds.some((b) => b.conVat === c.ma)) ?? CON_VAT[ds.length % CON_VAT.length]).ma;

/** Hai bé không được trùng cả tên lẫn hình. Trùng thì trả câu nhắc kèm một hình còn dùng được, không trùng thì trả "". */
export function cauTrungBe(ds: Be[], ten: string, conVat: string, boQuaId?: string): string {
  const khac = ds.filter((b) => b.id !== boQuaId);
  const trung = (t: string, ma: string) => khac.find((b) => b.conVat === ma && chuanTen(b.bietDanh) === chuanTen(t));
  const goiY = CON_VAT.find((c) => c.ma === conVat)!.bietDanh;
  const ban = trung(ten.trim() || goiY, conVat);
  if (!ban) return "";
  // Ưu tiên hình chưa bé nào dùng; hết thì lấy hình chưa đi với tên này
  const trong = CON_VAT.find((c) => !khac.some((b) => b.conVat === c.ma)) ?? CON_VAT.find((c) => !trung(ten.trim() || c.bietDanh, c.ma));
  const hinh = CON_VAT.find((c) => c.ma === conVat)!.ten;
  return `Đã có bé ${tenKemLop(ban)} dùng hình ${hinh} rồi. ${trong ? `Chọn hình khác nhé, ví dụ hình ${trong.ten}.` : "Đặt một biệt danh khác nhé."}`;
}

export function ChonBe() {
  const { dsBe, chonBe } = useVuon();
  const { dv, phien, san } = useTaiKhoan();
  const di = useNavigate();
  if (!dsBe.length) {
    // Chưa biết có backend hay không thì chờ, để máy mới đã có tài khoản không bị đưa nhầm sang tạo bé học thử
    if (!san) return <DangTai />;
    if (!dv.coBackend) return <Navigate to="/be-moi" replace />;
    return <Navigate to={phien ? "/ho-so-be" : "/gioi-thieu"} replace />;
  }
  return (
    <main className="trang chon-be" data-lop="1">
      <MayTroi />
      <Link className="nut phu nho goc-ph" data-lop="3" to="/phu-huynh">Phụ huynh</Link>
      <div className="dau-vuon">
        <span className="cay-chao" aria-hidden="true"><Cay trangThai="dang-luyen" co={40} /><Cay trangThai="vung" giong={2} co={50} /><Cay trangThai="moi" co={36} /></span>
        <p className="ten-vuon">Khu vườn của em</p>
      </div>
      <section className="bang-chon">
      <h1>Ai vào vườn hôm nay?</h1>
      <ul className="ds-be">
        {dsBe.map((b) => (
          <li key={b.id}><button className="the-be" onClick={async () => { await chonBe(b.id); di("/vuon"); }}>
            <ConVat ma={b.conVat} co={84} /><b>{b.bietDanh}</b><span>Lớp {b.lop}</span>
          </button></li>
        ))}
        <li><Link className="the-be them" to="/be-moi"><BieuTuong ten="cong" co={44} /><b>Thêm bé</b></Link></li>
      </ul>
      </section>
      <DoiChan />
    </main>
  );
}

export function BeMoi() {
  const { dsBe, luuBe } = useVuon();
  const di = useNavigate();
  const [conVat, datConVat] = useState(() => hinhMacDinh(dsBe));
  const [ten, datTen] = useState("");
  const [lop, datLop] = useState<Lop | null>(null);
  const [loiTrung, datLoiTrung] = useState(""), [loiLuu, datLoiLuu] = useState("");
  const dangLuu = useRef(false);
  const goiY = CON_VAT.find((c) => c.ma === conVat)!.bietDanh;
  // Đang lưu bé thứ mười thì danh sách đã đủ: không đổi sang màn "đủ bé" giữa lúc chuyển vào vườn
  if (dsBe.length >= TOI_DA_BE && !dangLuu.current) {
    return (
      <main className="trang be-moi nen-troi giua" data-lop="1">
        <MayTroi />
        <section className="the-trang">
          <Cay trangThai="vung" giong={2} co={80} />
          <h1>Vườn đã đủ {TOI_DA_BE} bạn</h1>
          <p>Mỗi nhà có tối đa {TOI_DA_BE} bé. Bố mẹ xoá bớt một bé trong góc phụ huynh rồi thêm nhé.</p>
          <Link className="nut chinh" to="/">Về chọn bé</Link>
          <Link className="nut phu nho loi-ph" data-lop="3" to="/phu-huynh">Phụ huynh</Link>
        </section>
        <DoiChan />
      </main>
    );
  }
  return (
    <main className="trang be-moi nen-troi" data-lop="1">
      <MayTroi />
      <form className="the-trang" onSubmit={async (e) => {
        e.preventDefault();
        if (!lop || dangLuu.current) return;
        const trung = cauTrungBe(dsBe, ten, conVat);
        datLoiTrung(trung); datLoiLuu("");
        if (trung) return;
        dangLuu.current = true;
        try { await luuBe({ id: maMoi(), bietDanh: gonTen(ten) || goiY, conVat, lop, amThanh: true }); }
        catch { dangLuu.current = false; datLoiLuu("Máy chưa lưu được. Con bấm lại nhé."); return; }
        di("/vuon");
      }}>
        <div className="chao">
          <span className="cay-chao" aria-hidden="true"><Cay trangThai="dang-luyen" co={52} /><Cay trangThai="vung" giong={2} co={64} /><Cay trangThai="moi" co={46} /></span>
          <h1>Khu vườn của em</h1>
        </div>
        <fieldset className="hang-con-vat"><legend>Con chọn bạn nào?</legend>
          <div>{CON_VAT.map((c) => <label key={c.ma}><input type="radio" name="con-vat" checked={conVat === c.ma} onChange={() => { datConVat(c.ma); datLoiTrung(""); }} /><span><ConVat ma={c.ma} co={62} /><span className="an">{c.ten}</span></span></label>)}</div>
        </fieldset>
        <fieldset className="hang-lop"><legend>Con học lớp mấy?</legend>
          <div>{([1, 2, 3, 4, 5] as Lop[]).map((l) => <label key={l}><input type="radio" name="lop" checked={lop === l} onChange={() => datLop(l)} /><span aria-label={`Lớp ${l}`}>{l}</span></label>)}</div>
        </fieldset>
        <label className="o-ten"><span>Biệt danh (không cần tên{"\u00a0"}thật)</span>
          <input value={ten} maxLength={20} placeholder={goiY} onChange={(e) => { datTen(e.target.value); datLoiTrung(""); }} autoComplete="off" /></label>
        {loiTrung && <DongLoi>{loiTrung}</DongLoi>}
        {loiLuu && <DongLoi>{loiLuu}</DongLoi>}
        <button className="nut chinh" disabled={!lop}>{lop ? "Vào vườn" : "Chọn lớp đã nhé"}</button>
        {dsBe.length > 0
          ? <Link className="nut phu" to="/">Quay lại</Link>
          // Máy chưa có bé nào: phụ huynh vẫn cần vào góc của mình, ví dụ để nhập file sao lưu
          : <Link className="nut phu nho loi-ph" data-lop="3" to="/phu-huynh">Phụ huynh</Link>}
      </form>
      <DoiChan />
    </main>
  );
}
