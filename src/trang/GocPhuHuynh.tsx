/**
 * Góc phụ huynh (C9): cổng mã PIN 4 số, menu, số phút học mỗi ngày, hướng dẫn bật giọng đọc tiếng Việt.
 * Cổng chỉ để bé không bấm nhầm, không phải bảo mật. Việc cần bảo vệ thật thì màn đó tự bắt đăng nhập.
 */
import { Fragment, useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import { Link, useLocation } from "react-router";
import type { Be } from "../luu-tru/kieu-luu";
import { BAT_THANH_TOAN } from "../luu-tru/bat-thanh-toan";
import type { BeDaThuong, DichVuThanhToan, QuyenDung, ThongBaoPh } from "../luu-tru/thanh-toan";
import { boPinDenHan, daDatPin, datLaiPinBangMa, datPin, hienMaKhoiPhuc, kiemTraPin, lucBoDuocPin, xinBoPin } from "../luu-tru/pin";
import { BAI, CAU_KHAC, CAU_TV } from "../noi-dung";
import { useTaiKhoan } from "../tai-khoan";
import { useDocTo, useGiong } from "../thanh-phan/am-thanh";
import { DauTrang, tenKemLop } from "../thanh-phan/DauTrang";
import { NhomChon } from "../thanh-phan/NhomChon";
import { PhViecCuaBe } from "../thanh-phan/PhViecCuaBe";
import { Bt, DongLoi, DongThanhCong, HopHoi, KhungPhuHuynh, ONhapChu, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { ConVat } from "../thanh-phan/Ve";
import { tenThang } from "../luyen-tap/thang-cham-hoc";
import { useVuon } from "../vuon";
import "./phu-huynh.css";

// ---------- Cổng ----------
/** Chỉ giữ trong bộ nhớ: tải lại trang hoặc rời khu phụ huynh thì khoá lại */
let daMo = false;
/** Số cổng đang hiện trên màn hình, để biết lúc nào đã rời khu phụ huynh */
let soCong = 0;

/** Vừa đăng nhập hoặc đặt mật khẩu xong: đã chứng minh là phụ huynh, không hỏi PIN chen ngang luồng đó */
export const moCongSauDangNhap = () => { daMo = true; };
/** Các màn trong luồng đăng nhập gọi hàm này để cổng vừa mở còn mở tới màn kế tiếp. Rời luồng (về chọn bé, về vườn) là khoá lại. */
export function useGiuCong() {
  useEffect(() => {
    soCong++;
    // Đợi một nhịp: chuyển giữa hai màn phụ huynh thì cổng mới đã hiện, không khoá
    return () => { soCong--; setTimeout(() => { if (!soCong) daMo = false; }, 0); };
  }, []);
}
export function GiuCong() { useGiuCong(); return null; }

/** Màn đủ rộng cho cột mục bên trái. Hẹp hơn thì các mục nằm ở trang Góc phụ huynh, màn con quay lại bằng thanh đầu trang. */
const RONG = "screen and (min-width: 1000px)";
export const useManRong = () => useSyncExternalStore((bao) => { const m = matchMedia(RONG); m.addEventListener("change", bao); return () => m.removeEventListener("change", bao); }, () => matchMedia(RONG).matches);

/**
 * Bọc màn hình phụ huynh: chưa nhập đúng PIN thì chỉ hiện cổng. `loiVe`: màn không có thanh đầu trang thì cổng tự có lối về cho bé; đưa hàm vào thì bé về đúng chỗ đang học.
 * `gon`: màn nằm trong luồng đăng ký (đồng ý, chuyển tiến độ), không có thanh đầu trang và cột mục để phụ huynh làm nốt một việc.
 */
export function CongPhuHuynh({ children, loiVe, gon }: { children: ReactNode; loiVe?: boolean | (() => void); gon?: boolean }) {
  const [mo, datMo] = useState(daMo);
  const [baoHuy, datBaoHuy] = useState(false);
  useGiuCong();
  const rong = useManRong(), { pathname } = useLocation();
  // Các tuyến /phu-huynh đã có thanh đầu trang (noi-phu-huynh.tsx); màn tài khoản, hồ sơ, gói thì đặt ở đây
  const dau = !gon && !pathname.startsWith("/phu-huynh") && <DauTrang ve={pathname.startsWith("/thanh-toan/") ? "/goi" : "/phu-huynh"} />;
  if (!mo) return <>{dau}<Cong loiVe={loiVe} onMo={(daHuyXinBo) => { daMo = true; datBaoHuy(daHuyXinBo); datMo(true); }} /></>;
  return <>
    {dau}
    {gon ? children : <div className="ph-khung">
      {rong && <CacMuc cot />}
      {children}
    </div>}
    <HopHoi mo={baoHuy} tieuDe="Yêu cầu bỏ mã PIN" onDong={() => datBaoHuy(false)}
      chan={<button type="button" className="nut chinh" autoFocus onClick={() => datBaoHuy(false)}>Đã hiểu</button>}>
      <p>{CAU_DA_HUY}</p>
    </HopHoi>
  </>;
}

type BuocCong = "doc" | "dat" | "ma" | "quen" | "mat";
const CAU_DA_HUY = "Có người đã xin bỏ mã PIN trên máy này. Yêu cầu đã được huỷ.";
const LOI_MAY = "Máy chưa đọc hoặc ghi được dữ liệu. Thử lại nhé.";
const LOI_DAT: Record<string, string> = { "khong-hop-le": "PIN gồm đúng 4 chữ số.", "sai-pin-cu": "PIN hiện tại chưa đúng.", "bi-khoa": "Nhập sai nhiều lần, đợi một phút rồi thử lại.", "sai-ma": "Mã khôi phục chưa đúng.", "chua-dat": "Chưa đặt PIN." };
const chiSo = (v: string) => v.replace(/\D/g, "").slice(0, 4);
const vietGio = (t: number) => { const d = new Date(t); return `${d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })} ngày ${d.getDate()}/${d.getMonth() + 1}`; };

function OPin({ nhan, ten, gt, doi }: { nhan: string; ten: string; gt: string; doi: (v: string) => void }) {
  return <ONhapChu className="o-pin" nhan={nhan} name={ten} type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={gt} onChange={(e) => doi(chiSo(e.target.value))} />;
}
/** Mã khôi phục, chỉ hiện một lần ngay sau khi đặt hoặc đổi PIN */
const MaKhoiPhuc = ({ ma }: { ma: string }) => <>
  <p>Hãy ghi mã khôi phục này ra giấy. Mã chỉ hiện một lần, dùng khi quên PIN.</p>
  <p className="ph-cau"><b className="ph-ma" aria-label={`Mã khôi phục ${ma.replace(/-/g, " ")}`}>{ma}</b></p>
</>;
const DangCho = ({ den }: { den: number }) => <p className="dong-bo" data-kieu="cho" role="status"><Bt ten="dong" /><span>Đang chờ bỏ mã PIN. Đặt được PIN mới từ <b>{vietGio(den)}</b>.</span></p>;

/** Cổng PIN 4 số: lần đầu đặt PIN và nhận mã khôi phục một lần; quên PIN thì nhập mã khôi phục; mất cả hai thì xin bỏ PIN và chờ 24 giờ. Chỉ để bé khỏi vào nhầm. */
function Cong({ onMo, loiVe }: { onMo: (daHuyXinBo: boolean) => void; loiVe?: boolean | (() => void) }) {
  const { kho } = useVuon();
  const [buoc, datBuoc] = useState<BuocCong | null>(null);
  const [pin, datPin_] = useState(""), [pin2, datPin2] = useState(""), [ma, datMa] = useState(""), [maMoi, datMaMoi] = useState("");
  const [loi, datLoi] = useState("");
  const [den, datDen] = useState<number | null>(null); // giờ bỏ được PIN của yêu cầu đang chờ
  const [vuaBo, datVuaBo] = useState(false);
  const { dang, chay } = useDangXuLy();
  const form = useRef<HTMLFormElement>(null);
  /** Hết 24 giờ chờ thì bỏ PIN cũ, rồi xem máy đã có PIN chưa */
  const xem = async () => {
    const bo = await boPinDenHan(kho());
    const [da, luc] = await Promise.all([daDatPin(kho()), lucBoDuocPin(kho())]);
    datVuaBo(bo); datDen(luc);
    return da;
  };
  useEffect(() => { xem().then((da) => datBuoc(da ? "doc" : "dat"), () => { datLoi(LOI_MAY); datBuoc("doc"); }); }, [kho]); // eslint-disable-line react-hooks/exhaustive-deps
  const sang = (b: BuocCong) => { datLoi(""); datPin_(""); datPin2(""); datMa(""); datBuoc(b); };
  /** Khoá nút khi đang làm; kho hỏng thì báo chứ không im lặng */
  const lam = (viec: () => Promise<void>) => chay(async () => { datLoi(""); try { await viec(); } catch { datLoi(LOI_MAY); } });
  const gui = (e: FormEvent) => {
    e.preventDefault();
    void lam(async () => {
      if (buoc === "doc") {
        const kq = await kiemTraPin(kho(), pin);
        if (kq.trangThai === "dung") return onMo(!!kq.daHuyXinBo);
        datPin_("");
        form.current?.querySelector("input")?.focus();
        if (kq.trangThai === "chua-dat") return sang("dat");
        return datLoi(kq.trangThai === "sai" ? `PIN chưa đúng. Còn ${kq.conLai} lần thử.` : `Nhập sai nhiều lần. Đợi ${kq.giayCho} giây rồi thử lại.`);
      }
      if (!/^\d{4}$/.test(pin)) return datLoi(LOI_DAT["khong-hop-le"]);
      if (buoc === "dat" && pin !== pin2) return datLoi("Hai lần nhập PIN chưa giống nhau.");
      const kq = buoc === "dat" ? await datPin(kho(), pin) : await datLaiPinBangMa(kho(), ma, pin);
      if (!kq.ok) return datLoi(LOI_DAT[kq.loi]);
      datMaMoi(hienMaKhoiPhuc(kq.maKhoiPhuc)); datBuoc("ma");
    });
  };
  const moMat = () => void lam(async () => { sang(await xem() ? "mat" : "dat"); });
  const xinBo = () => void lam(async () => { datDen(await xinBoPin(kho())); });
  const tieuDe = buoc === "dat" ? "Đặt mã PIN" : buoc === "quen" ? "Quên mã PIN" : buoc === "mat" ? "Mất cả mã khôi phục" : buoc === "ma" ? "Mã khôi phục" : "Nhập mã PIN";
  return (
    <KhungPhuHuynh tieuDe="Dành cho phụ huynh" moTa={tieuDe} lop="ph-vao ph-cong">
      <CongRao />
      <div className="khung-ph">
        {buoc === null && <p role="status">Đang mở…</p>}
        {buoc === "ma" && <>
          <MaKhoiPhuc ma={maMoi} />
          <button type="button" className="nut chinh" onClick={() => onMo(false)}>Đã ghi lại, mở góc phụ huynh</button>
        </>}
        {buoc === "mat" && <>
          {loi && <DongLoi>{loi}</DongLoi>}
          <p>Không còn PIN lẫn mã khôi phục thì vẫn đặt lại được, chỉ cần chờ 24{"\u00a0"}giờ. Tiến độ học của bé không mất.</p>
          <p>Thời gian chờ để phụ huynh kịp biết nếu bé bấm nhầm. Trong lúc chờ, nhập đúng PIN cũ là yêu cầu tự huỷ.</p>
          {den !== null ? <><DangCho den={den} /><p>Đến giờ đó, mở lại góc phụ huynh trên máy này để đặt PIN mới.</p></>
            : <button type="button" className="nut chinh" disabled={dang} onClick={xinBo}>{dang ? "Đang gửi…" : "Xin bỏ mã PIN"}</button>}
          <button type="button" className={den !== null ? "nut" : "nut phu"} onClick={() => sang("doc")}>Nhập lại PIN</button>
        </>}
        {(buoc === "doc" || buoc === "dat" || buoc === "quen") && <form ref={form} onSubmit={gui} noValidate className="form-con" aria-busy={dang}>
          {loi && <DongLoi>{loi}</DongLoi>}
          {buoc === "dat" && <p>{vuaBo ? "Đã hết 24 giờ chờ, mã PIN cũ được bỏ. Đặt PIN mới nhé." : "Đặt PIN 4 số để bé không vào nhầm góc phụ huynh."}</p>}
          {buoc === "doc" && den !== null && <DangCho den={den} />}
          {buoc === "quen" && <ONhapChu nhan="Mã khôi phục" name="ma-khoi-phuc" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={ma} onChange={(e) => datMa(e.target.value)} />}
          <OPin nhan={buoc === "doc" ? "Mã PIN 4 số" : "PIN mới (4 số)"} ten="pin" gt={pin} doi={datPin_} />
          {buoc === "dat" && <OPin nhan="Nhập lại PIN" ten="pin-lai" gt={pin2} doi={datPin2} />}
          <button className="nut chinh" disabled={dang}>{buoc === "doc" ? "Mở" : buoc === "dat" ? "Đặt PIN" : "Đặt PIN mới"}</button>
          {buoc === "doc" && <button type="button" className="nut phu" onClick={() => sang("quen")}>Quên PIN?</button>}
          {buoc === "quen" && <>
            <button type="button" className="nut phu" disabled={dang} onClick={moMat}>Mất cả mã khôi phục</button>
            <button type="button" className="nut phu" onClick={() => sang("doc")}>Nhập lại PIN</button>
          </>}
        </form>}
        <p className="ghi-chu">Mã PIN chỉ để bé khỏi vào nhầm, không phải bảo mật.</p>
        {loiVe && buoc !== "ma" && (typeof loiVe === "function" ? <button type="button" className="nut" onClick={loiVe}>Con bấm nhầm, quay lại học tiếp</button> : <Link className="nut phu" to="/">Về chọn bé</Link>)}
      </div>
    </KhungPhuHuynh>
  );
}

/** Cổng vườn: hai trụ, hàng rào và hoa, cùng kiểu nét với Ve.tsx */
const CongRao = () => (
  <svg className="ph-rao" viewBox="0 0 320 110" fill="none" stroke="#16211D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {[10, 40, 70, 232, 262, 292].map((x) => <path key={x} d={`M${x} 96V56l9-10 9 10v40z`} fill="#FFFEFA" />)}
    <path d="M10 70h78M232 70h78" />
    <path d="M102 98V46c0-48 116-48 116 0v52" fill="#A9D3BF" />
    <path d="M160 11v87M124 98V38M142 98V20M178 98V20M196 98V38M102 66h116" />
    <circle cx="150" cy="66" r="4" fill="#F6B73C" /><circle cx="170" cy="66" r="4" fill="#F6B73C" />
    {[[96, 40], [224, 40]].map(([x, y]) => <g key={x}>{[0, 72, 144, 216, 288].map((g) => <ellipse key={g} cx={x} cy={y - 9} rx="5" ry="7" fill="#FFFEFA" transform={`rotate(${g} ${x} ${y})`} />)}<circle cx={x} cy={y} r="5" fill="#F6B73C" /></g>)}
    <path d="M4 100c60-10 250-10 312 0" stroke="#125C45" strokeWidth="5" />
  </svg>
);

/** Hình của từng việc trong góc phụ huynh */
const VIEC = {
  "bao-cao": <><path d="M4 20h16" /><path d="M7 20v-6M12 20V5M17 20v-10" strokeWidth="3" /></>,
  phieu: <><path d="M6 3h9l4 4v14H6z" /><path d="M9 11h7M9 15h7" /></>,
  "du-lieu": <><path d="M4 15v5h16v-5" /><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5" /></>,
  "ho-so": <><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-8 12-8 12 0z" /><circle cx="17" cy="10" r="2.5" /><path d="M16.500 15c3 0 5 2 5 5h-3" /></>,
  "tai-khoan": <><circle cx="8" cy="12" r="4.5" /><path d="M12.500 12H21M17 12v4M21 12v3" /></>,
  gio: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.500 2" /></>,
  thuong: <><circle cx="12" cy="9" r="6" /><path d="M8.500 14L7 21l5-2.500L17 21l-1.500-7M10 9l1.500 1.500L14.500 7.500" /></>,
  goi: <><path d="M4 9h16v11H4zM3 5.500h18V9H3zM12 5.500V20" /><path d="M12 5.500c-1-3-5-3-5 0M12 5.500c1-3 5-3 5 0" /></>,
} as const;
const HinhViec = ({ ten }: { ten: keyof typeof VIEC }) => (
  <span className="ph-hinh" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{VIEC[ten]}</svg></span>
);

// ---------- Góc phụ huynh ----------
interface Props {
  /** Lưu hồ sơ một bé mà không đổi bé đang chọn (useVuon().luuBe có đổi nên không dùng được) */
  luuBeGiuChon: (be: Be) => Promise<void>;
  /** Có thì nhắc khi gói sắp hết. Không có (bản không bán gói, dịch vụ chưa nạp xong) thì không nhắc. */
  thanhToan?: DichVuThanhToan;
  /** Nơi đọc tin của ban quản trị; có cả khi web miễn phí */
  nguonTin?: DichVuThanhToan;
}

export function GocPhuHuynh(props: Props) {
  return <CongPhuHuynh><Menu {...props} /></CongPhuHuynh>;
}

/** Phiếu in lấy bài và câu hỏi của web: còn thứ chưa duyệt thì ghi "Bản thử" */
const CON_BAN_THU = [...Object.values(BAI), ...CAU_TV, ...CAU_KHAC].some((x) => x.trangThai === "cho-duyet");

type Muc = { den: string; ten: string; hinh: keyof typeof VIEC; phu: string; thu?: boolean };

/** Các mục của góc phụ huynh. `cot`: cột bên trái ở màn rộng, có mục đang mở; không thì là lưới ô ở trang Góc phụ huynh. */
function CacMuc({ cot }: { cot?: boolean }) {
  const { dv, phien } = useTaiKhoan();
  const { pathname } = useLocation();
  const dangMo = (den: string) => pathname === den || (den === "/goi" && (pathname === "/don-hang" || pathname.startsWith("/thanh-toan/")));
  const nhom: { ten: string; muc: Muc[] }[] = [
    { ten: "Việc học", muc: [
      { den: "/phu-huynh/bao-cao", ten: "Xem báo cáo học tập", hinh: "bao-cao", phu: "Thời gian học, bài đã vững, lỗi hay gặp" },
      { den: "/phu-huynh/phieu", ten: "In phiếu bài tập", hinh: "phieu", phu: "Phiếu A4 kèm trang đáp án", thu: CON_BAN_THU },
      ...(cot ? [{ den: "/phu-huynh", ten: "Giao bài và giờ học", hinh: "gio", phu: "" } as const] : []),
    ] },
    { ten: "Gia đình", muc: [
      ...(!dv.coBackend ? [] : phien ? [
        { den: "/ho-so-be", ten: "Hồ sơ của các bé", hinh: "ho-so", phu: "Thêm, sửa hoặc xoá bé" },
        { den: "/tai-khoan", ten: "Tài khoản", hinh: "tai-khoan", phu: "Email, mật khẩu, đồng bộ" },
        ...(BAT_THANH_TOAN ? [{ den: "/goi", ten: "Gói học", hinh: "goi", phu: "Giá, thời hạn, đơn đã mua" } as const, { den: "/thuong-thang", ten: "Thưởng tháng", hinh: "thuong", phu: "Bé chăm học được tặng 30 ngày" } as const] : []),
      ] as const : [{ den: "/dang-nhap", ten: "Đăng nhập tài khoản", hinh: "tai-khoan", phu: "Để bé học tiếp trên máy khác" }, ...(BAT_THANH_TOAN ? [{ den: "/goi", ten: "Gói học", hinh: "goi", phu: "Đăng nhập rồi chọn gói" } as const] : [])] as const),
      { den: "/phu-huynh/du-lieu", ten: "Sao lưu và xoá dữ liệu", hinh: "du-lieu", phu: "Cất file về máy, nhập lại hoặc xoá" },
    ] },
  ];
  return (
    <nav className={cot ? "ph-muc" : "ph-luoi"} aria-label="Việc của phụ huynh">
      {nhom.map((n) => (
        <Fragment key={n.ten}>
          {cot && <p className="nhan-hoa">{n.ten}</p>}
          {n.muc.map((m) => (
            <Link key={m.den} to={m.den} aria-current={cot && dangMo(m.den) ? "page" : undefined} aria-label={m.thu ? `${m.ten}, bản thử` : m.ten}>
              <HinhViec ten={m.hinh} />
              <span className="ph-ten-muc"><b>{giu(cot ? m.ten.replace("Xem báo", "Báo") : m.ten)}</b>{!cot && <small>{m.phu}</small>}{cot && m.thu && <span className="nhan-thu">Bản thử</span>}</span>
              {!cot && m.thu && <span className="nhan-thu">Bản thử</span>}
            </Link>
          ))}
        </Fragment>
      ))}
    </nav>
  );
}

/** Nhắc gói sắp hết hạn. Chỉ dựng khi đã đăng nhập nên khách không phát sinh lời gọi mạng nào; hỏi không được thì im lặng, màn Gói học sẽ báo. */
function NhacGoi({ thanhToan }: { thanhToan: DichVuThanhToan }) {
  const [q, datQ] = useState<QuyenDung | null>(null);
  useEffect(() => {
    let con = true;
    thanhToan.quyenDung().then((r) => { if (con && r.ok) datQ(r.gt); }, () => {});
    return () => { con = false; };
  }, [thanhToan]);
  if (!q?.sapHet || !q.hetHanLuc) return null;
  // Tính ở đây thay vì nhập từ GoiHoc.tsx: file đó kéo theo thanh-toan.css và làm đổi thứ tự CSS của cả web
  const het = new Date(q.hetHanLuc), con = Math.max(0, Math.ceil((het.getTime() - Date.now()) / 86_400_000));
  return (
    <section className="ph-ngang" aria-label="Nhắc gói sắp hết hạn">
      <p className="dong-bo ph-nhac" data-kieu="luu-y"><Bt ten="canh-bao" /><span><b>Gói sắp hết hạn.</b> {giu(`Còn ${con} ngày, đến ${het.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })}. Gói không tự gia hạn.`)}</span><Link className="nut nho" to="/goi">Mua tiếp</Link></p>
    </section>
  );
}

/** Tin của ban quản trị. Đóng tin nào thì máy này nhớ, không hiện lại. Hỏi không được thì im lặng. */
function TinBan({ nguon }: { nguon: DichVuThanhToan }) {
  const { kho } = useVuon();
  const [ds, datDs] = useState<ThongBaoPh[]>([]);
  useEffect(() => {
    let con = true;
    Promise.all([nguon.thongBao(), kho().docCaiDat(KHOA_TIN).catch(() => undefined)]).then(([r, da]) => { if (con && r.ok) datDs(r.gt.filter((x) => !(da ?? "").split(",").includes(x.id))); }, () => {});
    return () => { con = false; };
  }, [nguon, kho]);
  const dong = (id: string) => {
    datDs((c) => c.filter((x) => x.id !== id));
    void kho().docCaiDat(KHOA_TIN).then((da) => kho().luuCaiDat(KHOA_TIN, [id, ...(da ?? "").split(",").filter(Boolean)].slice(0, 20).join(","))).catch(() => {});
  };
  if (!ds.length) return null;
  return (
    <section className="ph-ngang ph-tin" aria-label="Tin của ban quản trị">
      {ds.map((x) => <div key={x.id} className="khung-ph"><div><h2>{x.tieuDe}</h2><p>{x.noiDung}</p></div><button type="button" className="nut nho" aria-label={`Đã đọc tin ${x.tieuDe}`} onClick={() => dong(x.id)}>Đã đọc</button></div>)}
    </section>
  );
}
const KHOA_TIN = "tinDaDoc";

/** Tin vui: bé nhà mình được thưởng tháng vừa rồi. Hỏi không được thì im lặng, màn Thưởng tháng sẽ báo. */
function TinThuong({ thanhToan }: { thanhToan: DichVuThanhToan }) {
  const [ds, datDs] = useState<BeDaThuong[]>([]);
  useEffect(() => {
    let con = true;
    thanhToan.thuongCuaToi().then((r) => { if (con && r.ok) datDs(r.gt.daTrao.filter((x) => x.cuaToi && x.moi)); }, () => {});
    return () => { con = false; };
  }, [thanhToan]);
  if (!ds.length) return null;
  return (
    <section className="ph-ngang" aria-label="Tin thưởng tháng">
      <p className="dong-bo ph-nhac" data-kieu="tot"><Bt ten="dung" /><span><b>Bé nhà mình được thưởng!</b> {giu(`${ds.map((x) => `${x.ten}, lớp ${x.lop}`).join("; ")}, ${tenThang(ds[0].thang).toLowerCase()}.`)}</span><Link className="nut nho" to="/thuong-thang">Xem</Link></p>
    </section>
  );
}

function Menu({ luuBeGiuChon, thanhToan, nguonTin }: Props) {
  const rong = useManRong();
  const { phien } = useTaiKhoan();
  return (
    <KhungPhuHuynh tieuDe="Góc phụ huynh" moTa="Xem bé học thế nào, giao bài, đặt giờ học và giữ dữ liệu của gia đình." lop="ph-goc">
      {nguonTin && phien && <TinBan key={`b-${phien.id}`} nguon={nguonTin} />}
      {thanhToan && phien && <NhacGoi key={phien.id} thanhToan={thanhToan} />}
      {thanhToan && phien && <TinThuong key={`t-${phien.id}`} thanhToan={thanhToan} />}
      {!rong && <CacMuc />}
      <SoPhut luuBeGiuChon={luuBeGiuChon} />
      <DoiPin />
      <GiongDoc />
      <GiongAnh />
    </KhungPhuHuynh>
  );
}

/** Đổi mã PIN. Vào đây ngay sau khi đăng nhập thì máy có thể chưa có PIN: khi đó là đặt lần đầu, không hỏi PIN cũ. */
function DoiPin() {
  const { kho } = useVuon();
  const [co, datCo] = useState<boolean | null>(null);
  const [mo, datMo] = useState(false), [maMoi, datMaMoi] = useState(""), [xong, datXong] = useState(false), [daHuy, datDaHuy] = useState(false);
  const [cu, datCu] = useState(""), [pin, datPin_] = useState(""), [pin2, datPin2] = useState(""), [loi, datLoi] = useState("");
  const { dang, chay } = useDangXuLy();
  useEffect(() => { let con = true; daDatPin(kho()).then((x) => { if (con) datCo(x); }, () => { if (con) datCo(true); }); return () => { con = false; }; }, [kho]);
  const dong = () => { datMo(false); datCu(""); datPin_(""); datPin2(""); datLoi(""); };
  const gui = (e: FormEvent) => {
    e.preventDefault();
    void chay(async () => {
      datLoi("");
      if (!/^\d{4}$/.test(pin)) return datLoi(LOI_DAT["khong-hop-le"]);
      if (pin !== pin2) return datLoi("Hai lần nhập PIN chưa giống nhau.");
      try {
        const dangXin = (await lucBoDuocPin(kho())) !== null;
        const kq = await datPin(kho(), pin, cu);
        if (!kq.ok) { if (kq.loi === "sai-pin-cu") datCu(""); return datLoi(LOI_DAT[kq.loi]); }
        dong(); datDaHuy(dangXin); datCo(true); datMaMoi(hienMaKhoiPhuc(kq.maKhoiPhuc));
      } catch { datLoi(LOI_MAY); }
    });
  };
  if (co === null) return null;
  const ten = co ? "Đổi mã PIN" : "Đặt mã PIN";
  return (
    <section className="khung-ph ph-doi-pin" aria-label="Mã PIN">
      <h2>Mã PIN</h2>
      {maMoi ? <>
        <DongThanhCong>Đã lưu PIN mới. Mã khôi phục cũ không dùng được nữa.</DongThanhCong>
        {daHuy && <p>{CAU_DA_HUY}</p>}
        <MaKhoiPhuc ma={maMoi} />
        <button type="button" className="nut" onClick={() => { datMaMoi(""); datXong(true); }}>Đã ghi lại</button>
      </> : mo ? <form className="form-con" onSubmit={gui} noValidate aria-busy={dang}>
        {loi && <DongLoi>{loi}</DongLoi>}
        {co && <OPin nhan="PIN hiện tại" ten="pin-cu" gt={cu} doi={datCu} />}
        <OPin nhan="PIN mới (4 số)" ten="pin-moi" gt={pin} doi={datPin_} />
        <OPin nhan="Nhập lại PIN mới" ten="pin-moi-lai" gt={pin2} doi={datPin2} />
        <button className="nut" disabled={dang}>{dang ? "Đang lưu…" : "Lưu PIN mới"}</button>
        <button type="button" className="nut phu" onClick={dong}>Huỷ</button>
      </form> : <>
        <p>{xong ? "PIN mới đã được dùng." : co ? "Đổi PIN khi bé đã biết PIN cũ. Đổi xong sẽ có mã khôi phục mới." : "Máy này chưa có PIN. Đặt PIN để bé không vào nhầm góc phụ huynh."}</p>
        <button type="button" className="nut" onClick={() => { datXong(false); datMo(true); }}>{ten}</button>
      </>}
    </section>
  );
}

function SoPhut({ luuBeGiuChon }: Props) {
  const { dsBe, kho, be: dangChon } = useVuon();
  const [chon, datChon] = useState("");
  const { dv } = useTaiKhoan();
  // Máy dùng chung: không sửa bé của tài khoản khác. null: chưa đọc xong.
  const [cuaNguoiKhac, datCuaNguoiKhac] = useState<string[] | null>(null);
  const [loiDoc, datLoiDoc] = useState(false), [lanDoc, datLanDoc] = useState(0);
  useEffect(() => {
    let con = true;
    // Đọc hỏng thì không biết bé nào của ai: không hiện bé nào, báo và cho thử lại
    void dv.beCuaTaiKhoanKhac(kho()).then((ds) => { if (con) { datCuaNguoiKhac(ds.map((b) => b.id)); datLoiDoc(false); } }, () => { if (con) datLoiDoc(true); });
    return () => { con = false; };
  }, [dv, dsBe, lanDoc]); // eslint-disable-line react-hooks/exhaustive-deps
  if (loiDoc) return (
    <section className="khung-ph ph-gio">
      <h2>Số phút học mỗi ngày</h2>
      <DongLoi>Máy chưa đọc được hồ sơ các bé nên chưa đặt giờ học được.</DongLoi>
      <button type="button" className="nut" onClick={() => datLanDoc((n) => n + 1)}>Thử lại</button>
    </section>
  );
  if (!cuaNguoiKhac) return null;
  const ds = dsBe.filter((b) => !cuaNguoiKhac.includes(b.id));
  const be = ds.find((b) => b.id === chon) ?? ds.find((b) => b.id === dangChon?.id) ?? ds[0];
  return <>
    {/* Một chỗ chọn bé cho cả ba thẻ: số phút, mục tiêu tuần, giao bài */}
    {be && ds.length > 1 && <section className="ph-ngang" aria-label="Bé đang xem"><NhomChon nhan="Chọn bé" giaTri={be.id} onChon={datChon}
      muc={ds.map((b) => ({ giaTri: b.id, noiDung: <><ConVat ma={b.conVat} co={36} />{tenKemLop(b)}</> }))} /></section>}
    <section className="khung-ph ph-gio">
      <h2>Số phút học mỗi ngày</h2>
      <p className="ghi-chu">Bấm là lưu ngay. Hết giờ, bé làm xong câu đang làm rồi được nhắc nghỉ.</p>
      {!be ? <p>Chưa có hồ sơ bé nào.</p> : <>
        <PhutCuaBe key={be.id} be={be} luu={luuBeGiuChon} motBe={ds.length === 1} />
        <LopCuaBe key={`lop-${be.id}`} be={be} luu={luuBeGiuChon} />
      </>}
    </section>
    {be && <PhViecCuaBe key={be.id} be={be} />}
  </>;
}

/** Đổi lớp khi bé lên lớp mới. Để ở đây chứ không ở màn của bé: lớp đã chọn lúc tạo hồ sơ, bé bấm nhầm là vườn đổi hết bài. */
function LopCuaBe({ be, luu }: { be: Be; luu: (be: Be) => Promise<void> }) {
  const [loi, datLoi] = useState("");
  const doi = (lop: Be["lop"]) => { if (lop === be.lop) return; datLoi(""); luu({ ...be, lop }).catch(() => datLoi(LOI_MAY)); };
  return (
    <div className="ph-lop">
      <h3>Bé lên lớp mới</h3>
      <p className="ghi-chu">Đổi lớp thì vườn hiện bài của lớp đó. Những gì bé đã học vẫn được giữ.</p>
      {loi && <DongLoi>{loi}</DongLoi>}
      <NhomChon nhan={`Lớp của ${be.bietDanh}`} giaTri={be.lop} onChon={doi} muc={([1, 2, 3, 4, 5] as const).map((l) => ({ giaTri: l, noiDung: `Lớp ${l}` }))} />
    </div>
  );
}

const MOC = [15, 30, 45, 60];
const KHONG_HAN = 0, TUY_CHINH = -1;

function PhutCuaBe({ be, luu, motBe }: { be: Be; luu: (be: Be) => Promise<void>; motBe: boolean }) {
  const phut = be.phutMoiNgay;
  const daLuu = phut === undefined ? "" : String(phut);
  const [go, datGo] = useState(daLuu);
  const [moTuy, datMoTuy] = useState(false);
  const [loi, datLoi] = useState("");
  const [xong, datXong] = useState(false);
  const lanLuu = useRef(0);
  const idGoiY = useId(), idLoi = useId();
  // Đồng bộ kéo số mới từ máy khác về thì ô đổi theo
  useEffect(() => { datGo(daLuu); }, [daLuu]);
  const tuy = moTuy || (phut !== undefined && !MOC.includes(phut));
  const saiSo = tuy && loi.startsWith("Nhập");

  const ghi = async (so: number | undefined) => {
    const lan = ++lanLuu.current;
    datLoi(""); datXong(false);
    const moi: Be = { ...be };
    if (so === undefined) delete moi.phutMoiNgay; else moi.phutMoiNgay = so;
    try {
      await luu(moi);
      if (lan === lanLuu.current) datXong(true);
    } catch { if (lan === lanLuu.current) datLoi("Chưa lưu được, thử lại nhé."); }
  };
  const chonMoc = (m: number) => {
    if (m === TUY_CHINH) { datMoTuy(true); datXong(false); return; }
    datMoTuy(false); datGo(m ? String(m) : "");
    void ghi(m || undefined);
  };
  const luuTuy = () => {
    const chu = go.trim(), so = Number(chu);
    if (!(/^\d+$/.test(chu) && so >= 1 && so <= 1440)) {
      datXong(false); datLoi("Nhập số nguyên từ 1 đến 1440."); return;
    }
    void ghi(so);
  };
  const gui = (e: FormEvent) => { e.preventDefault(); luuTuy(); };

  return (
    <form className="ph-phut" onSubmit={gui} noValidate>
      {/* Nhiều bé thì tên đã nằm trên thanh chọn bé */}
      {motBe && <div className="ph-be"><ConVat ma={be.conVat} co={48} /><b>{tenKemLop(be)}</b></div>}
      <NhomChon<number> lop="ph-moc" nhan={`Số phút mỗi ngày của ${tenKemLop(be)}`} onChon={chonMoc}
        giaTri={tuy ? TUY_CHINH : phut ?? KHONG_HAN}
        muc={[...MOC.map((m) => ({ giaTri: m, noiDung: `${m} phút` })), { giaTri: KHONG_HAN, noiDung: "Không giới hạn" }, { giaTri: TUY_CHINH, noiDung: "Tuỳ chỉnh" }]} />
      {tuy && <>
        <p className="ghi-chu" id={idGoiY}>Từ 1 đến 1440 phút</p>
        <div className="ph-hang">
          <ONhapChu nhan={`Phút mỗi ngày của ${be.bietDanh}`} value={go} inputMode="numeric" autoComplete="off" autoFocus={moTuy}
            aria-invalid={saiSo || undefined} aria-describedby={saiSo ? `${idGoiY} ${idLoi}` : idGoiY}
            onChange={(e) => { datGo(e.target.value); datXong(false); }}
            onBlur={() => { if (go.trim() && go.trim() !== daLuu) luuTuy(); }} />
          <button className="nut nho" type="submit" aria-label={`Lưu số phút cho bé ${tenKemLop(be)}`}>Lưu</button>
        </div>
      </>}
      <div className="ph-bao">
        {xong && <DongThanhCong>Đã lưu</DongThanhCong>}
        {loi && <DongLoi id={idLoi}>{loi}</DongLoi>}
      </div>
    </form>
  );
}

/** Chỉ hiện khi trình duyệt không có giọng Việt nằm trên máy (khi đó nút đọc to bị ẩn) */
function GiongDoc() {
  if (useDocTo()) return null;
  return (
    <section className="khung-ph ph-ngang">
      <h2>Bật giọng đọc tiếng Việt</h2>
      <p>Trình duyệt này chưa có giọng đọc tiếng Việt nên nút đọc to đang ẩn. Có thể thêm giọng trong cài đặt của máy:</p>
      <dl className="ph-giong">
        <div><dt>Điện thoại, máy tính bảng Android</dt>
        <dd>Cài đặt, tìm "Chuyển văn bản thành giọng nói", vào phần cài đặt dữ liệu giọng nói, tải Tiếng Việt.</dd></div>
        <div><dt>iPhone, iPad</dt>
        <dd>Cài đặt, Trợ năng, Nội dung được đọc, Giọng nói, chọn Tiếng Việt rồi tải một giọng.</dd></div>
        <div><dt>Máy tính Windows</dt>
        <dd>Cài đặt, Thời gian và ngôn ngữ, Ngôn ngữ và khu vực, thêm Tiếng Việt kèm phần giọng nói.</dd></div>
      </dl>
      <p className="ghi-chu">Tên các mục có thể khác đôi chút tuỳ máy, và có máy không có giọng Việt. Tải xong thì đóng hẳn trình duyệt rồi mở lại.</p>
    </section>
  );
}

/** C9c: máy không có giọng Tiếng Anh thì câu nghe được bỏ khỏi lượt, báo cho phụ huynh biết */
function GiongAnh() {
  if (useGiong().trangThai !== "khong") return null;
  return (
    <section className="ph-ngang" aria-label="Giọng Tiếng Anh">
      <p className="dong-bo" data-kieu="luu-y">Máy chưa có giọng đọc Tiếng Anh, nên bài Tiếng Anh tạm bỏ câu nghe. Thêm giọng English trong cài đặt giọng nói của máy rồi mở lại trình duyệt.</p>
    </section>
  );
}
