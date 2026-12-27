import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import type { Lop } from "../kieu";
import { saoCon } from "../luyen-tap/trang-tri";
import { DaiTieuDe } from "../thanh-phan/DaiTieuDe";
import { LoiTaiKhoan } from "../thanh-phan/LoiTaiKhoan";
import { BieuTuong, Cay, CON_VAT, ConVat, MAU, Sao } from "../thanh-phan/Ve";
import { TOI_DA_BE, maMoi, type Be } from "../luu-tru/kieu-luu";
import { DangTai } from "../thanh-phan/TrangThai";
import { tenKemLop } from "../thanh-phan/DauTrang";
import { DongLoi } from "../thanh-phan/PhuHuynh";
import { useTaiKhoan } from "../tai-khoan";
import { useVuon } from "../vuon";
import "./chon-be.css";
import { GiuCong } from "./GocPhuHuynh";

/** Bỏ khoảng trắng thừa ở đầu, cuối và giữa tên */
export const gonTen = (s: string) => s.trim().replace(/\s+/g, " ");
const chuanTen = (s: string) => gonTen(s).normalize("NFC").toLocaleLowerCase("vi");

const NET = { stroke: MAU.muc, strokeWidth: 3.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const CAM = "#F97B4F", VANG = "#FBDF93", XANH = "#8CC8F0", LUC = "#2E8B69";
const canh = (n: number) => Array.from({ length: n }, (_, i) => (360 * i) / n);
/** Chồng sách và cây bút chì: chân hình chung của các dải tiêu đề ở màn chọn bé, tạo bé, Góc của em */
const SACH_BUT = <>
  <rect x="60" y="282" width="290" height="48" rx="9" fill={CAM} /><path d="M350 292H86c-9 7-9 21 0 28h264zM104 306h228" fill={MAU.nen} />
  <rect x="86" y="236" width="236" height="46" rx="9" fill={LUC} /><path d="M86 246h212c9 7 9 19 0 26H86zM104 259h180" fill={MAU.nen} />
  <g transform="rotate(8 32 330)"><path d="M20 224h24v106H20z" fill={VANG} /><path d="M20 224l12-30 12 30z" fill={MAU.nen} /><path d="M28 204l4-10 4 10z" fill={MAU.muc} /><path d="M20 312h24v18H20z" fill={CAM} /></g>
</>;
/** Khu vườn mọc trên chồng sách */
export const HinhVuon = () => <svg viewBox="0 0 480 330" {...NET} aria-hidden="true">
  {SACH_BUT}
  <g fill="none" stroke={MAU.la} strokeWidth="8"><path d="M205 152V58M182 152c-2-30-18-40-46-50M230 152c2-34 24-44 54-56" /></g>
  <path d="M205 136c-8-24-28-30-46-24 4 20 22 32 46 24zM205 118c4-24 24-32 44-26-2 22-22 34-44 26z" fill={LUC} />
  <path d="M112 64l11 11 12-18 12 18 11-11v20c0 15-9 23-23 23s-23-8-23-23z" fill={CAM} />
  {canh(10).map((g) => <ellipse key={g} cx="205" cy="18" rx="9.500" ry="15" fill={MAU.sao} transform={`rotate(${g} 205 46)`} />)}<circle cx="205" cy="46" r="16" fill={MAU.dat} />
  {canh(8).map((g) => <ellipse key={g} cx="288" cy="70" rx="8" ry="13" fill={MAU.nen} transform={`rotate(${g} 288 92)`} />)}<circle cx="288" cy="92" r="11" fill={MAU.sao} />
  <path d="M152 172h106l-12 64h-82z" fill={XANH} /><rect x="140" y="148" width="130" height="26" rx="7" fill={XANH} />
  <path d="M376 306l-28-44M337 268l22-14" fill="none" strokeWidth="7" /><path d="M388 262c0-24 50-24 50 0M450 278c26 0 26 40 0 40" fill="none" strokeWidth="6" /><path d="M374 262h78l4 68h-86z" fill={VANG} />
</svg>;
/** Bạn vật bé chọn đang ngồi trên chồng sách */
export const HinhBan = ({ ma }: { ma: string }) => <svg viewBox="0 0 400 330" {...NET} aria-hidden="true">
  {SACH_BUT}
  <g transform="translate(102 58) scale(3.200)" strokeWidth="1.500">{(CON_VAT.find((c) => c.ma === ma) ?? CON_VAT[0]).ve}</g>
</svg>;

/** Thanh đầu của các màn chưa vào vườn: tên web bên trái, lối nhỏ cho phụ huynh bên phải */
export const DauNgoai = ({ children }: { children?: ReactNode }) => (
  <div className="cb-dau" data-lop="3"><p className="cb-ten"><Cay trangThai="vung" giong={2} co={34} />Khu vườn của em</p><div className="cb-loi">{children}<LoiTaiKhoan /></div></div>
);
/** Màn tạo bé không có thanh đầu trang: lối của phụ huynh nằm trong dải chào */
const LoiNguoiLon = () => <div className="cb-loi cb-trong-dai"><Link className="nut nho cb-ph" to="/phu-huynh">Phụ huynh</Link><LoiTaiKhoan /></div>;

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

/** Số sao còn lại của từng bé trên máy này. Đọc không được bé nào thì thẻ của bé đó không ghi sao. */
function useSaoCacBe(dsBe: Be[]) {
  const { docTienDoBe } = useVuon();
  const doc = useRef(docTienDoBe);
  const [sao, datSao] = useState<Record<string, number>>({});
  useEffect(() => {
    let con = true;
    (async () => {
      const kq: Record<string, number> = {};
      for (const b of dsBe) try { kq[b.id] = saoCon(await doc.current(b.id)); } catch { /* bỏ qua bé này */ }
      if (con) datSao(kq);
    })();
    return () => { con = false; };
  }, [dsBe]);
  return sao;
}

/** Ba điều web làm, dạng nhãn trong dải chào (ẩn ở màn hẹp) */
export const DiemNhan = () => <ul className="cb-diem">
  {["10 câu mỗi lượt", "Chấm và giải thích ngay", "Ôn lại câu sai"].map((c) => <li key={c}><BieuTuong ten="dung" co={18} />{c}</li>)}
</ul>;

export function ChonBe() {
  const { dsBe, chonBe } = useVuon();
  const { dv, phien, san } = useTaiKhoan();
  const di = useNavigate();
  const sao = useSaoCacBe(dsBe);
  if (!dsBe.length) {
    // Chưa biết có backend hay không thì chờ, để máy mới đã có tài khoản không bị đưa nhầm sang tạo bé học thử
    if (!san) return <DangTai />;
    if (!dv.coBackend) return <Navigate to="/be-moi" replace />;
    // Vừa đăng nhập mà chưa có bé: giữ cổng mở để không hỏi PIN chen ngang trước màn thêm bé
    return <><GiuCong /><Navigate to={phien ? "/ho-so-be" : "/gioi-thieu"} replace /></>;
  }
  return (
    <main className="trang khung-rong chon-be" data-lop="1">
      {/* Màn của bé: không có thanh đầu trang. Phụ huynh vào góc của mình từ hồ sơ bé trong vườn. */}
      <div className="cb-hai">
        <DaiTieuDe lop="cb-bang" tieuDe="Ai vào vườn hôm nay?" moTa="Con chạm vào bạn của mình nhé." hinh={<HinhVuon />}><DiemNhan /></DaiTieuDe>
        <ul className="cb-ds" data-so={Math.min(dsBe.length + 1, 5)}>
          {dsBe.map((b) => (
            <li key={b.id}><button className="cb-be" onClick={async () => { await chonBe(b.id); di("/vuon"); }}>
              <span className="cb-anh"><ConVat ma={b.conVat} co={120} /></span>
              <b>{b.bietDanh}</b>
              <span className="cb-nhan"><span className="nhan-vien">Lớp {b.lop}</span>{sao[b.id] !== undefined && <span className="nhan-vien" data-kieu="luu-y"><Sao co={22} />{sao[b.id]}<span className="an"> sao</span></span>}</span>
            </button></li>
          ))}
          <li><Link className="cb-be cb-them" to="/be-moi"><span className="cb-cong"><BieuTuong ten="cong" co={40} /></span><b>Thêm bé</b></Link></li>
        </ul>
      </div>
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
  // Đang lưu bé cuối cùng thì danh sách đã đủ: không đổi sang màn "đủ bé" giữa lúc chuyển vào vườn
  if (dsBe.length >= TOI_DA_BE && !dangLuu.current) {
    return (
      <main className="trang khung-rong be-moi" data-lop="1">
        <DaiTieuDe lop="cb-du" tieuDe={`Vườn đã đủ ${TOI_DA_BE} bạn`} moTa={`Mỗi nhà có tối đa ${TOI_DA_BE} bé. Bố mẹ xoá bớt một bé trong góc phụ huynh rồi thêm nhé.`} hinh={<HinhVuon />}>
          <Link className="nut chinh" to="/">Về chọn bé</Link><LoiNguoiLon />
        </DaiTieuDe>
      </main>
    );
  }
  return (
    <main className="trang khung-rong be-moi" data-lop="1">

      
      <div className="cb-hai">
        <DaiTieuDe lop="cb-bang" tieuDe="Chào bạn mới!" moTa="Chọn ba điều rồi vào vườn học nhé." hinh={<HinhBan ma={conVat} />}>
          {/* Máy chưa có bé nào: phụ huynh vẫn cần vào góc của mình, ví dụ để nhập file sao lưu */}
          {dsBe.length === 0 && <LoiNguoiLon />}
        </DaiTieuDe>
        <form className="the-khoi" onSubmit={async (e) => {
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
          <fieldset className="hang-con-vat"><legend>Con chọn bạn nào?</legend>
            <div>{CON_VAT.map((c) => <label key={c.ma}><input type="radio" name="con-vat" checked={conVat === c.ma} onChange={() => { datConVat(c.ma); datLoiTrung(""); }} /><span><ConVat ma={c.ma} co={72} /><span className="ten-vat">{c.ten}</span></span></label>)}</div>
          </fieldset>
          <fieldset className="hang-lop"><legend>Con học lớp mấy?</legend>
            <div>{([1, 2, 3, 4, 5] as Lop[]).map((l) => <label key={l}><input type="radio" name="lop" checked={lop === l} onChange={() => datLop(l)} /><span aria-label={`Lớp ${l}`}><span className="chu-lop">Lớp</span><b>{l}</b></span></label>)}</div>
          </fieldset>
          <label className="o-ten"><span>Biệt danh (không cần tên{"\u00a0"}thật)</span>
            <input value={ten} maxLength={20} placeholder={goiY} onChange={(e) => { datTen(e.target.value); datLoiTrung(""); }} autoComplete="off" /></label>
          {loiTrung && <DongLoi>{loiTrung}</DongLoi>}
          {loiLuu && <DongLoi>{loiLuu}</DongLoi>}
          <div className="cb-chan">
            {dsBe.length > 0 && <Link className="nut" to="/">Quay lại</Link>}
            <button className="nut chinh" disabled={!lop}>{lop ? "Vào vườn" : "Chọn lớp đã nhé"}</button>
          </div>
        </form>
      </div>
    </main>
  );
}
