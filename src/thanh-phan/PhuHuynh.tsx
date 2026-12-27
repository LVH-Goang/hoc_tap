/**
 * Thành phần dùng chung cho các màn hình phụ huynh (C13b): khung trang gọn, ô nhập có nhãn và lỗi ngay dưới ô,
 * hộp hỏi, dòng trạng thái đồng bộ, câu báo lỗi. Cùng màu và chữ với khu vườn, ít hình hơn.
 */
import { BAT_THANH_TOAN } from "../luu-tru/bat-thanh-toan";
import { LIEN_HE } from "../luu-tru/ten-dang-nhap";
import { useEffect, useId, useRef, useState, type FormEvent, type InputHTMLAttributes, type ReactNode } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import type { LoiApi, LoiDangNhap, PhienPhuHuynh, TrangThaiDongBo } from "../luu-tru/tai-khoan";
import { useTaiKhoan } from "../tai-khoan";
import { DangTai } from "./TrangThai";
import { Cay } from "./Ve";

/** Biểu tượng nét đơn giản, cùng kiểu nét với Ve.tsx (viền tròn đầu, dùng màu chữ hiện tại) */
const DUONG = {
  "canh-bao": <><circle cx="12" cy="12" r="9" /><path d="M12 7.500v5.500M12 16.300v.1" strokeWidth="3" /></>,
  toi: <path d="M9 5l7 7-7 7" />,
  dung: <path d="M5 13l4.500 4.500L19 7" strokeWidth="3.200" />,
  mat: <><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" /><circle cx="12" cy="12" r="3" /></>,
  "mat-gach": <><path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z" /><circle cx="12" cy="12" r="3" /><path d="M4 4l16 16" /></>,
  mang: <><path d="M3 9a14 14 0 0118 0M6 12.500a9 9 0 0112 0M9 16a4 4 0 016 0M12 19.500v.1" /><path d="M4 4l16 16" /></>,
  "dong-bo": <><path d="M20 8a8 8 0 00-14-2M4 4v4h4M4 16a8 8 0 0014 2M20 20v-4h-4" /></>,
  chep: <><rect x="8.500" y="8.500" width="12" height="12" rx="2.500" /><path d="M15.500 8.500V6A2.500 2.500 0 0013 3.500H6A2.500 2.500 0 003.500 6v7A2.500 2.500 0 006 15.500h2.500" /></>,
  dong: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  tat: <><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></>,
  "may-khac": <><rect x="2.500" y="4.500" width="13" height="10" rx="2" /><path d="M5 19h7M9 14.500V19" /><rect x="14" y="10" width="7.500" height="11" rx="2" fill="var(--the)" /><path d="M17.700 18v.1" /></>,
} as const;
export function Bt({ ten, co = 22 }: { ten: keyof typeof DUONG; co?: number }) {
  return <svg width={co} height={co} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{DUONG[ten]}</svg>;
}

// ---------- Giữ từ ghép và số tiền trên một dòng ----------
/** Không dùng cho câu test tìm bằng biểu thức chính quy (dấu cách không ngắt làm biểu thức không khớp). */
const TU_GHEP_PH = /(dữ liệu|tài khoản|đăng xuất|hết hạn|mã mới|thời gian|tiến độ|chuyên môn|hồ sơ|con vật|học thử|\d{1,3}(?: \d{3})+(?: đ(?!\p{L}))?)/giu;
export const giu = (s: string) => s.replace(TU_GHEP_PH, (t) => t.replaceAll(" ", "\u00a0"));

// ---------- Câu báo lỗi ----------
export const CAU_MAT_MANG = "Chưa có mạng, thử lại khi có mạng";

/** Mỗi loại lỗi một câu riêng, ngắn, nhẹ nhàng. "ngu" cho biết đang ở màn hình nào, để câu đúng việc. */
export function cauLoiDangNhap(loi: LoiDangNhap, ngu: "dang-nhap" | "dang-ky" | "ma" | "mat-khau" = "dang-nhap"): string {
  switch (loi) {
    case "SAI_THONG_TIN":
      if (ngu === "dang-nhap") return "Tên hoặc mật khẩu chưa đúng";
      if (ngu === "ma") return "Mã chưa đúng hoặc đã hết hạn. Kiểm tra lại, hoặc gửi mã mới nhé.";
      if (ngu === "mat-khau") return "Mật khẩu chưa đúng. Thử gõ lại nhé.";
      return "Chưa tạo được tài khoản với thông tin này. Kiểm tra tên và mật khẩu rồi thử lại nhé.";
    case "TEN_DA_CO": return "Tên này đã có người dùng. Thêm vài chữ hoặc số nhé, ví dụ năm sinh của bố mẹ.";
    case "EMAIL_CHUA_XAC_MINH": return "Email này chưa được xác minh. Nhập mã số trong thư để xác minh nhé.";
    case "MAT_KHAU_YEU": return "Mật khẩu này dễ đoán. Thử một mật khẩu dài hơn, khác với mật khẩu thường dùng.";
    case "BI_KHOA": return `Tài khoản này đang bị khoá. ${LIEN_HE ? `Nhắn ${LIEN_HE}` : "Liên hệ người quản lý trang"} để biết lý do.`;
    case "QUA_NHIEU": return "Đã thử nhiều lần quá. Đợi vài phút rồi thử lại nhé.";
    case "MAT_MANG": return CAU_MAT_MANG;
    case "LOI_MAY_CHU": return "Máy chủ đang bận. Nội dung đã nhập vẫn còn, thử lại sau ít phút nhé.";
  }
}
export function cauLoiApi(loi: LoiApi): string {
  if (loi.thuLai) return CAU_MAT_MANG;
  switch (loi.ma) {
    case "HET_PHIEN": return "Phiên đăng nhập đã hết. Đăng nhập lại rồi làm tiếp nhé.";
    case "KHONG_CO_QUYEN": return "Tài khoản này chưa được phép làm việc này.";
    case "CHUA_DONG_Y": return "Cần đồng ý lưu dữ liệu trước nhé.";
    case "DU_LIEU_SAI": return "Thông tin chưa đúng, kiểm tra lại giúp mình nhé.";
    case "QUA_NHIEU": return "Gửi nhiều lần quá. Đợi một lát rồi thử lại nhé.";
    case "HET_GOI": return "Gói học đã hết hạn.";
    case "SAI_SO_TIEN": return "Số tiền chưa khớp.";
    case "LOI_MAY_CHU": return "Máy chủ đang bận. Thử lại sau ít phút nhé.";
  }
}

/** Dòng báo lỗi: chữ rõ kèm biểu tượng, không dùng màu đỏ để chê */
export function DongLoi({ children, id }: { children: ReactNode; id?: string }) {
  return <p className="loi-nhap" role="alert" id={id}><Bt ten="canh-bao" /><span>{typeof children === "string" ? giu(children) : children}</span></p>;
}
/** Câu mất mạng chỉ hiện một chỗ: khi máy đang tắt mạng thì dòng báo chung ở đầu trang đã nói rồi */
export function LoiMuc({ children }: { children: string }) {
  if (children === CAU_MAT_MANG && !navigator.onLine) return null;
  return <DongLoi>{children}</DongLoi>;
}
export function DongThanhCong({ children }: { children: ReactNode }) {
  return <p className="thanh-cong" role="status"><Bt ten="dung" /><span>{children}</span></p>;
}

// ---------- Khung trang, ô nhập ----------
export const TabTaiKhoan = ({ dang }: { dang: "dang-nhap" | "dang-ky" }) => <nav className="tk-tab" aria-label="Đăng nhập hoặc đăng ký">
  <Link to="/dang-nhap" aria-current={dang === "dang-nhap" ? "page" : undefined}>Đăng nhập</Link>
  <Link to="/dang-ky" aria-current={dang === "dang-ky" ? "page" : undefined}>Đăng ký</Link>
</nav>;
export function KhungPhuHuynh({ tieuDe, moTa, children, lop = "", ve }: { tieuDe: string; moTa?: ReactNode; children: ReactNode; lop?: string; ve?: string }) {
  return (
    <main className={`trang phu-huynh ${lop}`} data-lop="3">
      <header className="dau-ph"><Cay trangThai="dang-luyen" co={44} /><div><h1>{giu(tieuDe)}</h1>{moTa && <p className="mo-ta">{moTa}</p>}</div></header>
      {children}
      {/* Màn rộng không có thanh đầu trang: lối quay lại nằm trong thẻ */}
      {ve && <Link className="nut phu ph-cong-ve" to={ve}>Quay lại</Link>}
    </main>
  );
}

/** Màn hình cần có phiên: chưa kiểm tra xong thì chờ, không có phiên thì về đăng nhập */
/** Màn hình đang định mở thì phải đăng nhập. Đăng nhập, đăng ký xong và về tới màn chọn bé thì main.tsx đưa trở lại đây. Tải lại trang thì quên. */
let henVe: string | null = null;
export function layHenVe(): string | null { const h = henVe; henVe = null; return h; }

export function CanPhien({ children, veLai }: { children: (p: PhienPhuHuynh) => ReactNode; veLai?: string }) {
  const { phien, san } = useTaiKhoan();
  if (!san) return <DangTai />;
  if (!phien) { if (veLai) henVe = veLai; return <Navigate to="/dang-nhap" replace />; }
  return <>{children(phien)}</>;
}

type ThuocTinhO = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & { nhan: string; loi?: string; goiY?: string };
export function ONhapChu({ nhan, loi, goiY, className, ...ruot }: ThuocTinhO) {
  const id = useId(), idLoi = `${id}-loi`, idGoiY = `${id}-goi-y`;
  const mo = [goiY && idGoiY, loi && idLoi].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`o-nhap ${className ?? ""}`}>
      <label htmlFor={id}>{nhan}</label>
      {goiY && <p className="goi-y-nhap" id={idGoiY}>{goiY}</p>}
      <input id={id} aria-invalid={loi ? true : undefined} aria-describedby={mo} {...ruot} />
      {loi && <DongLoi id={idLoi}>{loi}</DongLoi>}
    </div>
  );
}

/** Ô mật khẩu: cho dán, dùng được trình quản lý mật khẩu, có nút hiện chữ đã gõ */
export function ONhapMatKhau({ nhan, loi, goiY, moi, ...ruot }: Omit<ThuocTinhO, "type" | "autoComplete"> & { moi?: boolean }) {
  const [hien, datHien] = useState(false);
  const id = useId(), idLoi = `${id}-loi`, idGoiY = `${id}-goi-y`;
  const mo = [goiY && idGoiY, loi && idLoi].filter(Boolean).join(" ") || undefined;
  return (
    <div className="o-nhap">
      <label htmlFor={id}>{nhan}</label>
      {goiY && <p className="goi-y-nhap" id={idGoiY}>{goiY}</p>}
      <div className="hang-mat-khau">
        <input id={id} type={hien ? "text" : "password"} autoComplete={moi ? "new-password" : "current-password"} autoCapitalize="none" spellCheck={false}
          aria-invalid={loi ? true : undefined} aria-describedby={mo} {...ruot} />
        <button type="button" className="mat-mk" aria-label={hien ? "Ẩn chữ" : "Hiện chữ"} title={hien ? "Ẩn chữ" : "Hiện chữ"} onClick={() => datHien(!hien)}><Bt ten={hien ? "mat-gach" : "mat"} /></button>
      </div>
      {loi && <DongLoi id={idLoi}>{loi}</DongLoi>}
    </div>
  );
}

export function OTich({ nhan, checked, onChange, children }: { nhan: ReactNode; checked: boolean; onChange: (v: boolean) => void; children?: ReactNode }) {
  return (
    <label className="o-tich"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /><span>{nhan}{children}</span></label>
  );
}

/** Khoá nút khi đang xử lý, không cho gửi hai lần */
export function useDangXuLy() {
  const [dang, datDang] = useState(false);
  const ref = useRef(false);
  const chay = async (viec: () => Promise<void>) => {
    if (ref.current) return;
    ref.current = true; datDang(true);
    try { await viec(); } finally { ref.current = false; datDang(false); }
  };
  return { dang, chay };
}

/** Đưa con trỏ tới ô lỗi đầu tiên sau khi bấm gửi */
export function denOLoi(e: FormEvent<HTMLFormElement>) {
  const f = e.currentTarget;
  requestAnimationFrame(() => f.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}

/**
 * Đi tới màn hình khác nhưng chờ phiên đăng nhập có trong ngữ cảnh (các route cần phiên chỉ có khi đã có phiên).
 * `canKhoiPhuc`: chờ đến khi phiên là phiên khôi phục mật khẩu.
 */
export function useDiSauKhiCoPhien() {
  const { phien } = useTaiKhoan();
  const di = useNavigate();
  const [dich, datDich] = useState<{ den: string; canKhoiPhuc?: boolean; state?: unknown } | null>(null);
  useEffect(() => {
    if (!dich) return;
    if (dich.den === "/dang-nhap" || (phien && (!dich.canKhoiPhuc || phien.khoiPhucMatKhau))) di(dich.den, { replace: true, state: dich.state });
  }, [dich, phien, di]);
  return (den: string, canKhoiPhuc?: boolean, state?: unknown) => datDich({ den, canKhoiPhuc, state });
}

export function dungEmail(s: string) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim()); }

// ---------- Hộp hỏi ----------
/**
 * Khung chung của mọi hộp thoại: tiêu đề (và `dau`) cố định ở trên, `chan` cố định ở dưới, chỉ phần thân cuộn.
 * Không có `chan` thì hàng nút `.hang-nut` cuối thân tự dính đáy (xem kieu-dang.css).
 * Esc, focus vào hộp khi mở, trả focus khi đóng và nền phía sau bị khoá đều do <dialog> + showModal() lo.
 */
export function HopHoi({ mo, tieuDe, onDong, dau, chan, children }: { mo: boolean; tieuDe: string; onDong: () => void; dau?: ReactNode; chan?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (mo && !d.open) d.showModal();
    if (!mo && d.open) d.close();
  }, [mo]);
  return (
    <dialog ref={ref} className="hop-hoi" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onDong(); }}>
      {mo && <div className="trong-hop">
        <div className="dau-hop"><h2 id={id}>{giu(tieuDe)}</h2>{dau}</div>
        <div className="than-hop cuon-dep">{children}</div>
        {chan && <div className="chan-hop">{chan}</div>}
      </div>}
    </dialog>
  );
}

// ---------- Trạng thái đồng bộ ----------
type MoTa = { nhan: string; cau: string; kieu: "tot" | "cho" | "luu-y" | "tat"; bt: keyof typeof DUONG };
function gio(lanCuoi: string) {
  const d = new Date(lanCuoi);
  return Number.isNaN(d.getTime()) ? lanCuoi : d.toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" });
}
/** Viết trạng thái đồng bộ bằng lời dễ hiểu cho mọi loại */
export function moTaDongBo(t: TrangThaiDongBo): MoTa {
  switch (t.loai) {
    case "chua-cau-hinh": return { nhan: "Chưa nối tài khoản", cau: "Bản này chưa nối tài khoản, tiến độ của bé chỉ lưu trên máy này.", kieu: "tat", bt: "tat" };
    case "chua-dang-nhap": return { nhan: "Chưa đăng nhập", cau: "Chưa đăng nhập nên tiến độ của bé chỉ lưu trên máy này.", kieu: "tat", bt: "tat" };
    case "chua-dong-y": return { nhan: "Chưa bật đồng bộ", cau: "Chưa đồng ý lưu dữ liệu vào tài khoản nên tiến độ của bé chỉ lưu trên máy này.", kieu: "tat", bt: "tat" };
    case "het-phien": return { nhan: "Cần đăng nhập lại", cau: "Phiên đăng nhập đã hết. Đăng nhập lại để tiếp tục đồng bộ. Bé vẫn học bình thường.", kieu: "luu-y", bt: "canh-bao" };
    case "cho-mang": return t.conLai ? { nhan: "Đang chờ gửi", cau: `${t.conLai} phần đang chờ gửi, sẽ tự gửi khi có mạng.`, kieu: "cho", bt: "mang" } : { nhan: "Chưa cần gửi", cau: "Không có phần nào cần gửi lên tài khoản lúc này.", kieu: "cho", bt: "mang" };
    case "dang-gui": return { nhan: "Đang gửi", cau: `Đang gửi ${t.conLai} phần lên tài khoản.`, kieu: "cho", bt: "dong-bo" };
    case "da-dong-bo": return { nhan: "Đã đồng bộ", cau: t.tuChoi ? `Lần cuối lúc ${gio(t.lanCuoi)}. ${t.tuChoi} phần máy chủ chưa nhận được, vẫn còn trên máy này.` : `Mọi thứ đã lên tài khoản, lần cuối lúc ${gio(t.lanCuoi)}.`, kieu: t.tuChoi ? "luu-y" : "tot", bt: t.tuChoi ? "canh-bao" : "dung" };
    case "loi": return { nhan: "Chưa gửi được", cau: `Chưa gửi được, ${t.conLai} phần đang chờ. Máy sẽ tự thử lại, bé vẫn học bình thường.`, kieu: "luu-y", bt: "canh-bao" };
  }
}
export function ThanhTrangThaiDongBo({ trangThai }: { trangThai: TrangThaiDongBo }) {
  const m = moTaDongBo(trangThai);
  return <p className="dong-bo" data-kieu={m.kieu} role="status"><Bt ten={m.bt} /><span><b>{m.nhan}.</b> {giu(m.cau)}</span></p>;
}

// ---------- Chính sách dữ liệu ----------
/** Nói đúng theo những gì code thật lưu. Dùng ở màn Đăng ký và màn Đồng ý. */
export function ChinhSachDuLieu() {
  return (
    <div className="chinh-sach-noi-dung">
      <p className="ghi-chu">Bản thử, chờ người có chuyên môn pháp lý xem.</p>
      <dl>
        <dt>Lưu ngay khi tạo tài khoản</dt>
        <dd>{giu("Tên đăng nhập (hoặc email) và mật khẩu của phụ huynh, thêm số liên hệ nếu phụ huynh có ghi. Những thứ này được lưu trước bước đồng ý. Để chặn đăng ký hàng loạt, máy chủ giữ mã băm của địa chỉ mạng trong một ngày.")}</dd>
        <dt>Lưu thêm sau khi phụ huynh đồng ý</dt>
        <dd>{giu("Biệt danh, lớp và hình con vật của bé. Việc học của bé: bài đã làm, từng câu trả lời (kể cả đáp án bé gõ hoặc chọn), câu đúng hay sai, thời gian từng câu, giờ làm bài, mã nhận diện của máy, và bản chụp tiến độ (ngày cần ôn, bài đã vững). Không cần tên thật, ngày sinh, ảnh hay địa chỉ.")}</dd>
        <dt>Để làm gì</dt>
        <dd>{giu("Để bé học tiếp trên máy khác, ôn lại câu sai đúng ngày và để phụ huynh xem báo cáo. Không quảng cáo, không công cụ theo dõi.")}</dd>
        {BAT_THANH_TOAN && <><dt>Khi mua gói học</dt>
        <dd>{giu("Máy chủ lưu đơn hàng (gói, số tiền, giờ tạo, giờ trả), mã giao dịch ngân hàng báo về và hạn dùng gói. Không lưu số thẻ hay thông tin đăng nhập ngân hàng. Xoá tài khoản thì đơn hàng và hạn gói cũng bị xoá.")}</dd></>}
        {BAT_THANH_TOAN && <><dt>Thưởng tháng</dt>
        <dd>{giu("Mặc định bé không tham gia. Phụ huynh bật thì bé có một mã 4 số. Nếu bé được thưởng, các phụ huynh khác thấy biệt danh, mã và lớp của bé. Ban quản trị thấy số ngày học, tên tài khoản (hoặc email) và số liên hệ của phụ huynh để chọn và báo tin. Tắt đi hoặc dừng đồng bộ thì các nhà khác không thấy bé nữa.")}</dd></>}
        <dt>Khi báo một câu sai</dt>
        <dd>{giu("Chỉ khi phụ huynh bấm gửi: câu hỏi, đáp án, câu trả lời của bé và lời phụ huynh viết. Người soạn bài không thấy tên bé hay tên nhà.")}</dd>
        <dt>Dừng đồng bộ</dt>
        <dd>{giu("Phụ huynh có thể dừng bất cứ lúc nào. Dữ liệu đã gửi trước đó vẫn nằm trên máy chủ cho đến khi được xoá.")}</dd>
        <dt>Xoá thế nào</dt>
        <dd>{giu("Vào mục Tài khoản. Ở đó có \"Hồ sơ các bé\" để xoá riêng một bé, nút tải dữ liệu về và nút xoá toàn bộ dữ liệu gia đình. Xoá xong không khôi phục được.")}</dd>
        <dt>Điều chưa quyết định</dt>
        <dd>{giu("Dữ liệu còn trong bản sao lưu bao lâu sau khi xoá, và máy chủ đặt ở nước nào, chưa được quyết định. Việc này đang chờ người có chuyên môn pháp lý.")}</dd>
      </dl>
    </div>
  );
}

/** Chọn bé của tài khoản khác còn trên máy dùng chung */
export function HopBeTaiKhoanKhac({ ds, dang, onXoa, onGiu }: { ds: { id: string; bietDanh: string; lop: number }[]; dang: boolean; onXoa: () => void; onGiu: () => void }) {
  return (
    <HopHoi mo={ds.length > 0} tieuDe="Máy này còn dữ liệu học của tài khoản khác" onDong={onGiu}>
      <p>Những bé này không thuộc tài khoản đang đăng nhập:</p>
      <ul className="ds-be-ph">{ds.map((b) => <li key={b.id}><span className="ten-ph"><b>{b.bietDanh}</b><span>Lớp {b.lop}</span></span></li>)}</ul>
      <p>Dữ liệu của các bé này sẽ không được chuyển vào tài khoản mới.</p>
      <div className="hang-nut doc">
        <button className="nut chinh" autoFocus disabled={dang} onClick={onGiu}>Giữ trên máy, chỉ học thử</button>
        <button className="nut nguy" disabled={dang} onClick={onXoa}><Bt ten="canh-bao" />{dang ? "Đang xoá…" : "Xoá dữ liệu đó khỏi máy này"}</button>
      </div>
    </HopHoi>
  );
}
