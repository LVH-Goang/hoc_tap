/**
 * Góc phụ huynh (C9): cổng mã PIN 4 số, menu, số phút học mỗi ngày, hướng dẫn bật giọng đọc tiếng Việt.
 * Cổng chỉ để bé không bấm nhầm, không phải bảo mật. Việc cần bảo vệ thật thì màn đó tự bắt đăng nhập.
 */
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router";
import type { Be } from "../luu-tru/kieu-luu";
import { daDatPin, datLaiPinBangMa, datPin, hienMaKhoiPhuc, kiemTraPin } from "../luu-tru/pin";
import { BAI, CAU_KHAC, CAU_TV } from "../noi-dung";
import { useTaiKhoan } from "../tai-khoan";
import { useDocTo, useGiong } from "../thanh-phan/am-thanh";
import { tenKemLop } from "../thanh-phan/DauTrang";
import { NhomChon } from "../thanh-phan/NhomChon";
import { DongLoi, DongThanhCong, KhungPhuHuynh, ONhapChu } from "../thanh-phan/PhuHuynh";
import { ConVat } from "../thanh-phan/Ve";
import { useVuon } from "../vuon";
import "./phu-huynh.css";

// ---------- Cổng ----------
/** Chỉ giữ trong bộ nhớ: tải lại trang hoặc rời khu phụ huynh thì khoá lại */
let daMo = false;
/** Số cổng đang hiện trên màn hình, để biết lúc nào đã rời khu phụ huynh */
let soCong = 0;

/** Bọc màn hình phụ huynh: chưa chọn đúng số thì chỉ hiện cổng */
export function CongPhuHuynh({ children }: { children: ReactNode }) {
  const [mo, datMo] = useState(daMo);
  useEffect(() => {
    soCong++;
    // Đợi một nhịp: chuyển giữa hai màn phụ huynh thì cổng mới đã hiện, không khoá
    return () => { soCong--; setTimeout(() => { if (!soCong) daMo = false; }, 0); };
  }, []);
  if (mo) return <>{children}</>;
  return <Cong onMo={() => { daMo = true; datMo(true); }} />;
}

type BuocCong = "doc" | "dat" | "ma" | "quen";
const LOI_DAT: Record<string, string> = { "khong-hop-le": "PIN gồm đúng 4 chữ số.", "sai-pin-cu": "PIN cũ chưa đúng.", "bi-khoa": "Nhập sai nhiều lần, đợi một lát rồi thử lại.", "sai-ma": "Mã khôi phục chưa đúng.", "chua-dat": "Chưa đặt PIN." };

/** Cổng PIN 4 số: lần đầu đặt PIN và nhận mã khôi phục một lần; quên PIN thì nhập mã khôi phục. Chỉ để bé khỏi vào nhầm. */
function Cong({ onMo }: { onMo: () => void }) {
  const { kho } = useVuon();
  const [buoc, datBuoc] = useState<BuocCong | null>(null);
  const [pin, datPin_] = useState(""), [pin2, datPin2] = useState(""), [ma, datMa] = useState(""), [maMoi, datMaMoi] = useState("");
  const [loi, datLoi] = useState("");
  useEffect(() => { daDatPin(kho()).then((da) => datBuoc(da ? "doc" : "dat"), () => datBuoc("doc")); }, [kho]);
  const chiSo = (v: string) => v.replace(/\D/g, "").slice(0, 4);
  const gui = async (e: FormEvent) => {
    e.preventDefault(); datLoi("");
    if (buoc === "doc") {
      const kq = await kiemTraPin(kho(), pin);
      if (kq.trangThai === "dung") return onMo();
      datPin_("");
      datLoi(kq.trangThai === "sai" ? `PIN chưa đúng. Còn ${kq.conLai} lần thử.` : kq.trangThai === "bi-khoa" ? `Nhập sai nhiều lần. Đợi ${kq.giayCho} giây rồi thử lại.` : LOI_DAT["chua-dat"]);
      return;
    }
    if (!/^\d{4}$/.test(pin)) return datLoi(LOI_DAT["khong-hop-le"]);
    if (buoc === "dat" && pin !== pin2) return datLoi("Hai lần nhập PIN chưa giống nhau.");
    const kq = buoc === "dat" ? await datPin(kho(), pin) : await datLaiPinBangMa(kho(), ma, pin);
    if (!kq.ok) return datLoi(LOI_DAT[kq.loi]);
    datMaMoi(hienMaKhoiPhuc(kq.maKhoiPhuc)); datBuoc("ma");
  };
  const tieuDe = buoc === "dat" ? "Đặt mã PIN" : buoc === "quen" ? "Quên mã PIN" : buoc === "ma" ? "Mã khôi phục" : "Nhập mã PIN";
  return (
    <KhungPhuHuynh tieuDe="Dành cho phụ huynh" moTa={tieuDe} lop="ph-cong">
      <div className="khung-ph">
        <CongRao />
        {buoc === null && <p role="status">Đang mở…</p>}
        {buoc === "ma" && <>
          <p>Hãy ghi mã khôi phục này ra giấy. Mã chỉ hiện một lần, dùng khi quên PIN.</p>
          <p className="ph-cau"><b className="ph-ma" aria-label={`Mã khôi phục ${maMoi.replace(/-/g, " ")}`}>{maMoi}</b></p>
          <button type="button" className="nut chinh" onClick={onMo}>Đã ghi lại, mở góc phụ huynh</button>
        </>}
        {(buoc === "doc" || buoc === "dat" || buoc === "quen") && <form onSubmit={(e) => void gui(e)} noValidate className="form-con">
          {loi && <DongLoi>{loi}</DongLoi>}
          {buoc === "dat" && <p>Đặt PIN 4 số để bé không vào nhầm góc phụ huynh.</p>}
          {buoc === "quen" && <ONhapChu nhan="Mã khôi phục" name="ma-khoi-phuc" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={ma} onChange={(e) => datMa(e.target.value)} />}
          <ONhapChu nhan={buoc === "doc" ? "Mã PIN 4 số" : "PIN mới (4 số)"} name="pin" type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={(e) => datPin_(chiSo(e.target.value))} />
          {buoc === "dat" && <ONhapChu nhan="Nhập lại PIN" name="pin-lai" type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin2} onChange={(e) => datPin2(chiSo(e.target.value))} />}
          <button className="nut chinh">{buoc === "doc" ? "Mở" : buoc === "dat" ? "Đặt PIN" : "Đặt PIN mới"}</button>
          {buoc === "doc" && <button type="button" className="nut phu" onClick={() => { datLoi(""); datBuoc("quen"); }}>Quên PIN?</button>}
          {buoc === "quen" && <button type="button" className="nut phu" onClick={() => { datLoi(""); datBuoc("doc"); }}>Nhập lại PIN</button>}
        </form>}
        <p className="ghi-chu">Mã PIN chỉ để bé khỏi vào nhầm, không phải bảo mật.</p>
      </div>
    </KhungPhuHuynh>
  );
}

/** Cổng vườn: hai trụ, hàng rào và hoa, cùng kiểu nét với Ve.tsx */
const CongRao = () => (
  <svg className="ph-rao" viewBox="0 0 320 110" fill="none" stroke="#17324D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {[10, 40, 70, 232, 262, 292].map((x) => <path key={x} d={`M${x} 96V56l9-10 9 10v40z`} fill="#FCFEFA" />)}
    <path d="M10 70h78M232 70h78" />
    <path d="M102 98V46c0-48 116-48 116 0v52" fill="#CFE3DA" />
    <path d="M160 11v87M124 98V38M142 98V20M178 98V20M196 98V38M102 66h116" />
    <circle cx="150" cy="66" r="4" fill="#F6B73C" /><circle cx="170" cy="66" r="4" fill="#F6B73C" />
    {[[96, 40], [224, 40]].map(([x, y]) => <g key={x}>{[0, 72, 144, 216, 288].map((g) => <ellipse key={g} cx={x} cy={y - 9} rx="5" ry="7" fill="#FDEBC8" transform={`rotate(${g} ${x} ${y})`} />)}<circle cx={x} cy={y} r="5" fill="#F6B73C" /></g>)}
    <path d="M4 100c60-10 250-10 312 0" stroke="#1F6F54" strokeWidth="5" />
  </svg>
);

/** Hình của từng việc trong góc phụ huynh */
const VIEC = {
  "bao-cao": <><path d="M4 20h16" /><path d="M7 20v-6M12 20V5M17 20v-10" strokeWidth="3" /></>,
  phieu: <><path d="M6 3h9l4 4v14H6z" /><path d="M9 11h7M9 15h7" /></>,
  "du-lieu": <><path d="M4 15v5h16v-5" /><path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5" /></>,
  "ho-so": <><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-8 12-8 12 0z" /><circle cx="17" cy="10" r="2.5" /><path d="M16.500 15c3 0 5 2 5 5h-3" /></>,
  "tai-khoan": <><circle cx="8" cy="12" r="4.5" /><path d="M12.500 12H21M17 12v4M21 12v3" /></>,
  goi: <><path d="M4 9h16v11H4zM3 5.500h18V9H3zM12 5.500V20" /><path d="M12 5.500c-1-3-5-3-5 0M12 5.500c1-3 5-3 5 0" /></>,
} as const;
const HinhViec = ({ ten }: { ten: keyof typeof VIEC }) => (
  <span className="ph-hinh" aria-hidden="true"><svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{VIEC[ten]}</svg></span>
);

// ---------- Góc phụ huynh ----------
interface Props {
  /** Lưu hồ sơ một bé mà không đổi bé đang chọn (useVuon().luuBe có đổi nên không dùng được) */
  luuBeGiuChon: (be: Be) => Promise<void>;
}

export function GocPhuHuynh(props: Props) {
  return <CongPhuHuynh><Menu {...props} /></CongPhuHuynh>;
}

/** Phiếu in lấy bài và câu hỏi của web: còn thứ chưa duyệt thì ghi "Bản thử" */
const CON_BAN_THU = [...Object.values(BAI), ...CAU_TV, ...CAU_KHAC].some((x) => x.trangThai === "cho-duyet");

function Menu({ luuBeGiuChon }: Props) {
  const { dv, phien } = useTaiKhoan();
  return (
    <KhungPhuHuynh tieuDe="Góc phụ huynh" lop="ph-goc">
      <nav className="khung-ph" aria-label="Việc của phụ huynh">
        <Link className="nut chinh" to="/phu-huynh/bao-cao"><HinhViec ten="bao-cao" />Xem báo cáo học tập</Link>
        <Link className="nut" to="/phu-huynh/phieu"><HinhViec ten="phieu" />In phiếu bài tập{CON_BAN_THU && <span className="nhan-thu">Bản thử</span>}</Link>
        <Link className="nut" to="/phu-huynh/du-lieu"><HinhViec ten="du-lieu" />Sao lưu và xoá dữ liệu</Link>
        {dv.coBackend && (phien
          ? <><Link className="nut" to="/ho-so-be"><HinhViec ten="ho-so" />Hồ sơ của các bé</Link><Link className="nut" to="/tai-khoan"><HinhViec ten="tai-khoan" />Tài khoản</Link><Link className="nut" to="/goi"><HinhViec ten="goi" />Gói học</Link></>
          : <Link className="nut" to="/dang-nhap"><HinhViec ten="tai-khoan" />Đăng nhập tài khoản</Link>)}
      </nav>
      <SoPhut luuBeGiuChon={luuBeGiuChon} />
      <GiongDoc />
      <GiongAnh />
    </KhungPhuHuynh>
  );
}

function SoPhut({ luuBeGiuChon }: Props) {
  const { dsBe, kho, be: dangChon } = useVuon();
  const [chon, datChon] = useState("");
  const { dv } = useTaiKhoan();
  // Máy dùng chung: không sửa bé của tài khoản khác. null: chưa đọc xong.
  const [cuaNguoiKhac, datCuaNguoiKhac] = useState<string[] | null>(null);
  useEffect(() => {
    let con = true;
    void dv.beCuaTaiKhoanKhac(kho()).then((ds) => { if (con) datCuaNguoiKhac(ds.map((b) => b.id)); }, () => { if (con) datCuaNguoiKhac([]); });
    return () => { con = false; };
  }, [dv, dsBe]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!cuaNguoiKhac) return null;
  const ds = dsBe.filter((b) => !cuaNguoiKhac.includes(b.id));
  const be = ds.find((b) => b.id === chon) ?? ds.find((b) => b.id === dangChon?.id) ?? ds[0];
  return (
    <section className="khung-ph">
      <h2>Số phút học mỗi ngày</h2>
      <p className="ghi-chu">Bấm là lưu ngay. Hết giờ, bé làm xong câu đang làm rồi được nhắc nghỉ.</p>
      {!be ? <p>Chưa có hồ sơ bé nào.</p> : <>
        {ds.length > 1 && <NhomChon nhan="Chọn bé" giaTri={be.id} onChon={datChon}
          muc={ds.map((b) => ({ giaTri: b.id, noiDung: <><ConVat ma={b.conVat} co={36} />{tenKemLop(b)}</> }))} />}
        <PhutCuaBe key={be.id} be={be} luu={luuBeGiuChon} motBe={ds.length === 1} />
      </>}
    </section>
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
    <section className="khung-ph">
      <h2>Bật giọng đọc tiếng Việt</h2>
      <p>Trình duyệt này chưa có giọng đọc tiếng Việt nên nút đọc to đang ẩn. Có thể thêm giọng trong cài đặt của máy:</p>
      <dl className="ph-giong">
        <dt>Điện thoại, máy tính bảng Android</dt>
        <dd>Cài đặt, tìm "Chuyển văn bản thành giọng nói", vào phần cài đặt dữ liệu giọng nói, tải Tiếng Việt.</dd>
        <dt>iPhone, iPad</dt>
        <dd>Cài đặt, Trợ năng, Nội dung được đọc, Giọng nói, chọn Tiếng Việt rồi tải một giọng.</dd>
        <dt>Máy tính Windows</dt>
        <dd>Cài đặt, Thời gian và ngôn ngữ, Ngôn ngữ và khu vực, thêm Tiếng Việt kèm phần giọng nói.</dd>
      </dl>
      <p className="ghi-chu">Tên các mục có thể khác đôi chút tuỳ máy, và có máy không có giọng Việt. Tải xong thì đóng hẳn trình duyệt rồi mở lại.</p>
    </section>
  );
}

/** C9c: máy không có giọng Tiếng Anh thì câu nghe được bỏ khỏi lượt, báo cho phụ huynh biết */
function GiongAnh() {
  if (useGiong().trangThai !== "khong") return null;
  return (
    <section className="khung-ph">
      <p className="dong-bo" data-kieu="luu-y">Máy chưa có giọng đọc Tiếng Anh, nên bài Tiếng Anh tạm bỏ câu nghe. Thêm giọng English trong cài đặt giọng nói của máy rồi mở lại trình duyệt.</p>
    </section>
  );
}
