import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import type { Lop } from "../kieu";
import { TOI_DA_BE, maMoi, type Be } from "../luu-tru/kieu-luu";
import { useTaiKhoan } from "../tai-khoan";
import type { PhienPhuHuynh } from "../luu-tru/tai-khoan";
import { Bt, CanPhien, DongLoi, DongThanhCong, HopHoi, KhungPhuHuynh, ONhapChu, ONhapMatKhau, cauLoiDangNhap, denOLoi, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { DangTai } from "../thanh-phan/TrangThai";
import { CON_VAT, ConVat } from "../thanh-phan/Ve";
import { useVuon } from "../vuon";
import { CongPhuHuynh, useManRong } from "./GocPhuHuynh";
import { tenKemLop } from "../thanh-phan/DauTrang";
import { cauTrungBe, gonTen, hinhMacDinh } from "./ChonBe";

const PHUT_DANG_NHAP_LAI = 5;

/** Màn hình 8 (C13b): thêm, sửa, xoá bé. Chỉ ghi qua useVuon (luuBe, xoaBe). */
export function HoSoBe() {
  return <CanPhien>{(p) => <CongPhuHuynh loiVe><NoiDung phien={p} /></CongPhuHuynh>}</CanPhien>;
}

function NoiDung({ phien }: { phien: PhienPhuHuynh }) {
  const { dsBe: beTrenMay, luuBe, luuBeGiuChon, xoaBe, kho, lamMoi } = useVuon();
  const { dv } = useTaiKhoan();
  // Máy dùng chung: bé của tài khoản khác không hiện ở đây, để không bị sửa hay xoá nhầm. null: chưa đọc xong.
  const [cuaNguoiKhac, datCuaNguoiKhac] = useState<string[] | null>(null);
  const [loiDoc, datLoiDoc] = useState(false), [lanDoc, datLanDoc] = useState(0);
  useEffect(() => {
    let con = true;
    // Đọc hỏng thì không biết bé nào của ai: không hiện bé nào, báo và cho thử lại
    void dv.beCuaTaiKhoanKhac(kho()).then((ds) => { if (con) { datCuaNguoiKhac(ds.map((b) => b.id)); datLoiDoc(false); } }, () => { if (con) datLoiDoc(true); });
    return () => { con = false; };
  }, [dv, beTrenMay, lanDoc]); // eslint-disable-line react-hooks/exhaustive-deps
  const dsBe = beTrenMay.filter((b) => !cuaNguoiKhac?.includes(b.id));
  // Máy này có thể chưa có bé nào của tài khoản (mở thẳng địa chỉ, máy mới): kéo bé từ máy chủ về rồi mới hiện danh sách.
  // Chưa đồng ý hoặc mất mạng thì dongBoNgay trả lỗi, và danh sách giữ nguyên những gì có trên máy.
  useEffect(() => { let con = true; void dv.dongBoNgay(kho()).then(() => { if (con) void lamMoi(); }).catch(() => {}); return () => { con = false; }; }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // "moi": đang thêm bé; Be: đang sửa bé đó; null: đang xem danh sách (dòng `mo` bên dưới tự mở form thêm khi chưa có bé nào).
  // Không khởi tạo "moi" theo dsBe lúc mở: bé từ máy chủ có thể về sau, lúc đó phải hiện danh sách chứ không kẹt ở form thêm.
  const [dangLam, datDangLam] = useState<"moi" | Be | null>(null);
  const [xoa, datXoa] = useState<Be | null>(null);
  const [daLuu, datDaLuu] = useState("");
  const [loiXoa, datLoiXoa] = useState("");
  const [mk, datMk] = useState(""), [loiMk, datLoiMk] = useState("");
  const { dang, chay } = useDangXuLy();
  const rong = useManRong();
  // Xoá bé là xoá cả trên máy chủ: đăng nhập đã lâu thì phải gõ lại mật khẩu (như màn Tài khoản)
  const canMatKhau = Date.now() / 1000 - phien.dangNhapLuc > PHUT_DANG_NHAP_LAI * 60;
  const dongXoa = () => { if (dang) return; datXoa(null); datMk(""); datLoiMk(""); datLoiXoa(""); };

  const luu = async (b: Be) => { await (dangLam && dangLam !== "moi" ? luuBeGiuChon(b) : luuBe(b)); datDaLuu(`Đã lưu bé ${tenKemLop(b)}.`); datDangLam(null); };

  // Đang gõ dở trong form thì giữ form, không thay bằng màn báo lỗi
  if (loiDoc && !dangLam) return (
    <KhungPhuHuynh tieuDe="Hồ sơ của các bé">
      <div className="khung-ph">
        <DongLoi>Máy chưa đọc được hồ sơ các bé. Dữ liệu của bé không bị thay đổi.</DongLoi>
        <button type="button" className="nut chinh" onClick={() => datLanDoc((n) => n + 1)}>Thử lại</button>
      </div>
    </KhungPhuHuynh>
  );
  if (!cuaNguoiKhac && !dangLam) return <DangTai />;
  const mo = dangLam ?? (dsBe.length ? null : "moi"); // xoá hết bé thì quay lại form thêm bé
  if (mo) {
    return <FormBe key={typeof mo === "string" ? "moi" : mo.id} be={mo === "moi" ? null : mo} dsBe={beTrenMay} onLuu={luu}
      onHuy={dsBe.length ? () => datDangLam(null) : undefined} />;
  }
  return (
    <KhungPhuHuynh tieuDe="Hồ sơ của các bé" moTa="Thêm, sửa hoặc xoá bé. Biệt danh không cần là tên thật.">
      <div className="khung-ph hs-ds">
        {daLuu && <DongThanhCong>{daLuu}</DongThanhCong>}
        <ul className="ds-be-ph ds-ho-so">
          {dsBe.map((b) => (
            <li key={b.id}>
              <ConVat ma={b.conVat} co={64} />
              <span className="ten-ph"><b>{tenKemLop(b)}</b></span>
              <button className="nut nho" onClick={() => { datDaLuu(""); datDangLam(b); }} aria-label={`Sửa bé ${tenKemLop(b)}`}>Sửa</button>
              <button className="nut nho nguy" onClick={() => { datLoiXoa(""); datXoa(b); }} aria-label={`Xoá bé ${tenKemLop(b)}`}>Xoá</button>
            </li>
          ))}
        </ul>
        <div className="hs-chan">
        <button className="nut" disabled={dsBe.length >= TOI_DA_BE} onClick={() => { datDaLuu(""); datDangLam("moi"); }}>Thêm bé</button>
        {dsBe.length >= TOI_DA_BE && <p className="ghi-chu">Mỗi nhà có tối đa {TOI_DA_BE} bé.</p>}
        <Link className="nut chinh" to="/">Xong, chọn bé để học</Link>
        {/* Màn rộng đã có mục Tài khoản ở cột bên trái */}
        {!rong && <Link className="nut phu" to="/tai-khoan">Tài khoản</Link>}
        </div>
      </div>
      <HopHoi mo={!!xoa} tieuDe={`Xoá bé ${xoa ? tenKemLop(xoa) : ""}?`} onDong={dongXoa}>
        <p>Bé và mọi dữ liệu học của bé (bài đã học, kết quả, ngày ôn) sẽ bị xoá khỏi máy này ngay. Trong tài khoản, dữ liệu sẽ được xoá ngay khi đồng bộ được. Nếu đang mất mạng hoặc đã dừng đồng bộ thì sẽ xoá sau. Nếu phiên đăng nhập đã hết thì có thể chỉ xoá được trên máy này: bé còn hiện lại sau khi đăng nhập thì xoá thêm một lần. Không khôi phục được.</p>
        {loiXoa && <DongLoi>{loiXoa}</DongLoi>}
        <form className="form-con" noValidate aria-busy={dang} onSubmit={(e) => { e.preventDefault(); void chay(async () => {
            if (!xoa) return;
            datLoiXoa(""); datLoiMk("");
            const ten = tenKemLop(xoa);
            if (canMatKhau) {
              if (!mk) { datLoiMk("Gõ lại mật khẩu để xác nhận"); return; }
              const d = await dv.dangNhap(phien.email, mk);
              if (!d.ok) { datLoiMk(cauLoiDangNhap(d.loi, "mat-khau")); return; }
            }
            // Máy không ghi được thì bé vẫn còn: giữ hộp hỏi và báo, không coi là đã xoá
            try { await xoaBe(xoa.id); } catch { datLoiXoa(`Máy không ghi được dữ liệu nên chưa xoá được bé ${ten} trên máy này. Thử lại nhé.`); return; }
            // Phiên đã hết (và không vừa gõ lại mật khẩu) thì có thể không có lệnh xoá nào được xếp: không hứa sẽ xoá sau
            datDaLuu(!canMatKhau && dv.trangThaiDongBo().loai === "het-phien" ? `Đã xoá bé ${ten} khỏi máy này. Phiên đăng nhập đã hết: đăng nhập lại, nếu bé còn hiện thì xoá thêm một lần.` : navigator.onLine ? `Đã xoá bé ${ten} khỏi máy này. Trong tài khoản sẽ xoá ngay khi đồng bộ được.` : `Đã xoá bé ${ten} khỏi máy này. Máy đang không có mạng nên trong tài khoản sẽ xoá khi có mạng trở lại.`);
            datXoa(null); datMk("");
          }); }}>
          {canMatKhau && <ONhapMatKhau nhan="Mật khẩu hiện tại" name="mat-khau-xoa-be" value={mk} onChange={(e) => datMk(e.target.value)} loi={loiMk} goiY="Đã lâu chưa đăng nhập, nên cần gõ lại mật khẩu cho an toàn." />}
          <div className="hang-nut doc">
            <button type="button" className="nut chinh" autoFocus onClick={dongXoa}>Giữ bé lại</button>
            <button className="nut nguy" disabled={dang}><Bt ten="canh-bao" />{dang ? "Đang xoá…" : "Xoá bé và dữ liệu học"}</button>
          </div>
        </form>
      </HopHoi>
    </KhungPhuHuynh>
  );
}

function FormBe({ be, dsBe, onLuu, onHuy }: { be: Be | null; dsBe: Be[]; onLuu: (b: Be) => Promise<void>; onHuy?: () => void }) {
  const [conVat, datConVat] = useState(() => be?.conVat ?? hinhMacDinh(dsBe));
  const [ten, datTen] = useState(be?.bietDanh ?? "");
  const [lop, datLop] = useState<Lop | null>(be?.lop ?? null);
  const [loiTen, datLoiTen] = useState(""), [loiLop, datLoiLop] = useState("");
  const [loiTrung, datLoiTrung] = useState(""), [loiLuu, datLoiLuu] = useState("");
  const { dang, chay } = useDangXuLy();
  const goiY = CON_VAT.find((c) => c.ma === conVat)!.bietDanh;

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const t = gonTen(ten);
    const lt = t.length >= 1 && t.length <= 20 ? "" : "Biệt danh cần từ 1 đến 20 chữ";
    const ll = lop ? "" : "Chọn lớp của bé nhé";
    datLoiTen(lt); datLoiLop(ll);
    // Sửa mà giữ nguyên tên và hình thì không xét, để bé đã trùng từ trước vẫn đổi được lớp
    const doi = !be || be.conVat !== conVat || be.bietDanh !== t;
    const trung = !lt && doi ? cauTrungBe(dsBe, t, conVat, be?.id) : "";
    datLoiTrung(trung);
    if (lt || ll) { denOLoi(e); return; }
    if (trung) return;
    datLoiLuu("");
    await chay(async () => {
      try { await onLuu({ ...be, id: be?.id ?? maMoi(), bietDanh: t, conVat, lop: lop!, amThanh: be?.amThanh ?? true }); }
      catch { datLoiLuu("Máy không ghi được dữ liệu nên chưa lưu được bé. Thử lại nhé."); }
    });
  }

  return (
    <KhungPhuHuynh tieuDe={be ? `Sửa hồ sơ bé ${tenKemLop(be)}` : "Thêm bé"}>
      <div className="be-moi khung-ph">
        <form onSubmit={gui} noValidate aria-busy={dang}>
          <fieldset className="hang-con-vat"><legend>Hình con vật của bé</legend>
            <div>{CON_VAT.map((c) => <label key={c.ma}><input type="radio" name="con-vat" checked={conVat === c.ma} onChange={() => { datConVat(c.ma); datLoiTrung(""); }} /><span><ConVat ma={c.ma} co={56} /><span className="an">{c.ten}</span></span></label>)}</div>
          </fieldset>
          <fieldset className="hang-lop" aria-describedby={loiLop ? "loi-lop" : undefined}><legend>Bé học lớp mấy?</legend>
            <div>{([1, 2, 3, 4, 5] as Lop[]).map((l) => <label key={l}><input type="radio" name="lop" checked={lop === l} onChange={() => datLop(l)} aria-invalid={loiLop ? true : undefined} /><span aria-label={`Lớp ${l}`}>{l}</span></label>)}</div>
            {loiLop && <DongLoi id="loi-lop">{loiLop}</DongLoi>}
          </fieldset>
          <ONhapChu nhan="Biệt danh (không cần tên thật)" value={ten} maxLength={20} placeholder={goiY} autoComplete="off"
            onChange={(e) => { datTen(e.target.value); datLoiTrung(""); }} loi={loiTen} goiY="Từ 1 đến 20 chữ." />
          {loiTrung && <DongLoi>{loiTrung}</DongLoi>}
          {loiLuu && <DongLoi>{loiLuu}</DongLoi>}
          <div className="hs-chan">
          <button className="nut chinh" disabled={dang}>{dang ? "Đang lưu…" : "Lưu"}</button>
          {onHuy && <button type="button" className="nut phu" disabled={dang} onClick={onHuy}>Huỷ</button>}
          </div>
        </form>
      </div>
    </KhungPhuHuynh>
  );
}
