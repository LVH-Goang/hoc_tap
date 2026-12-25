import { MaTaiKhoan } from "../thanh-phan/MaTaiKhoan";
import { ghiHanGoi } from "../luu-tru/goi-da-mua";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "react-router";
import { beGiuKhiXoaTaiKhoan } from "../luu-tru/hoc-thu";
import type { Be } from "../luu-tru/kieu-luu";
import { BAI, CAU_KHAC, CAU_TV } from "../noi-dung";
import { MAT_KHAU_TOI_THIEU, PHIEN_BAN_CHINH_SACH, type PhienPhuHuynh } from "../luu-tru/tai-khoan";
import { useTaiKhoan } from "../tai-khoan";
import { useDocTo } from "../thanh-phan/am-thanh";
import { Bt, CanPhien, DongLoi, DongThanhCong, LoiMuc, HopHoi, KhungPhuHuynh, ONhapChu, ONhapMatKhau, ThanhTrangThaiDongBo, cauLoiApi, cauLoiDangNhap, denOLoi, dungEmail, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { useVuon } from "../vuon";
import { CongPhuHuynh } from "./GocPhuHuynh";
import { tenKemLop } from "../thanh-phan/DauTrang";

/** Màn hình 10 (C13b): đổi email, mật khẩu, đồng bộ, tải và xoá dữ liệu, đăng xuất */
export function TaiKhoan() {
  return <CanPhien>{(p) => <CongPhuHuynh loiVe><NoiDung phien={p} /></CongPhuHuynh>}</CanPhien>;
}

const PHUT_DANG_NHAP_LAI = 5;

function NoiDung({ phien }: { phien: PhienPhuHuynh }) {
  return (
    <KhungPhuHuynh tieuDe="Tài khoản" moTa={<>Đang đăng nhập bằng <b className="email-hien">{phien.tenDangNhap ?? phien.email}</b></>} lop="tk">
      <Link className="nut chinh tk-ve" to="/">Về chọn bé</Link>
      <div className="tk-cot">
      <Muc ten="Hồ sơ các bé">
        <p>Thêm bé, sửa biệt danh, hình con{"\u00a0"}vật, lớp, hoặc xoá riêng một bé.</p>
        <Link className="nut" to="/ho-so-be">Mở hồ sơ các bé</Link>
      </Muc>
      {!phien.tenDangNhap && <PhanEmail />}
      <PhanMatKhau ten={phien.tenDangNhap} />
      {phien.tenDangNhap && <PhanMaKhoiPhuc ten={phien.tenDangNhap} />}
      <PhanDangXuat />
      </div>
      <div className="tk-cot">
      <PhanDongBo />
      <PhanDuLieu />
      <PhanNoiDung />
      <PhanGiongDoc />
      </div>
      <PhanXoa phien={phien} />
    </KhungPhuHuynh>
  );
}

function Muc({ ten, children }: { ten: string; children: ReactNode }) {
  return <section className="khung-ph" aria-label={ten}><h2>{ten}</h2>{children}</section>;
}

// ---------- Đổi email: gửi mã tới email mới rồi nhập mã ----------
function PhanEmail() {
  const { dv } = useTaiKhoan();
  const [buoc, datBuoc] = useState<"dong" | "email" | "ma" | "xong">("dong");
  const [moi, datMoi] = useState(""), [ma, datMa] = useState(""), [mkHt, datMkHt] = useState(""), [loiMkHt, datLoiMkHt] = useState("");
  const [loiO, datLoiO] = useState(""), [loiChung, datLoiChung] = useState("");
  const { dang, chay } = useDangXuLy();

  async function guiEmail(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const em = moi.trim();
    datLoiChung("");
    const lm = mkHt ? "" : "Gõ mật khẩu hiện tại nhé";
    datLoiMkHt(lm);
    if (!dungEmail(em)) datLoiO("Gõ email theo dạng ten@mail.com nhé"); else datLoiO("");
    if (!dungEmail(em) || lm) { denOLoi(e); return; }
    await chay(async () => {
      const r = await dv.doiEmail(em, mkHt);
      if (!r.ok) { if (r.loi === "SAI_THONG_TIN") datLoiMkHt(cauLoiDangNhap(r.loi, "dang-nhap")); else datLoiChung(cauLoiDangNhap(r.loi, "dang-ky")); return; }
      datMkHt("");
      datBuoc("ma");
    });
  }
  async function guiMa(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const m = ma.replace(/\s+/g, "");
    datLoiChung("");
    if (!m) { datLoiO("Gõ mã số có trong email mới nhé"); denOLoi(e); return; }
    datLoiO("");
    await chay(async () => {
      const r = await dv.xacMinhMa(moi.trim(), m, "doi-email");
      if (!r.ok) { if (r.loi === "SAI_THONG_TIN") datLoiO(cauLoiDangNhap(r.loi, "ma")); else datLoiChung(cauLoiDangNhap(r.loi, "ma")); return; }
      datBuoc("xong"); datMoi(""); datMa("");
    });
  }

  return (
    <Muc ten="Email đăng nhập">
      {buoc === "xong" && <DongThanhCong>Đã đổi email.</DongThanhCong>}
      {buoc === "email" && (
        <form onSubmit={guiEmail} noValidate aria-busy={dang} className="form-con">
          {loiChung && <LoiMuc>{loiChung}</LoiMuc>}
          <ONhapChu nhan="Email mới" type="email" name="email-moi" autoComplete="email" inputMode="email" autoCapitalize="none" spellCheck={false} value={moi} onChange={(e) => datMoi(e.target.value)} loi={loiO} />
          <ONhapMatKhau nhan="Mật khẩu hiện tại" name="mat-khau-hien-tai-email" value={mkHt} onChange={(e) => datMkHt(e.target.value)} loi={loiMkHt} goiY="Gõ lại để chắc chắn là bạn đang đổi email." />
          <button className="nut" disabled={dang}>{dang ? "Đang gửi…" : "Gửi mã tới email mới"}</button>
          <button type="button" className="nut phu" onClick={() => { datBuoc("dong"); datLoiO(""); datLoiChung(""); datLoiMkHt(""); datMkHt(""); }}>Huỷ</button>
        </form>
      )}
      {buoc === "ma" && (
        <form onSubmit={guiMa} noValidate aria-busy={dang} className="form-con">
          <p>Mã số đã gửi tới <b className="email-hien">{moi.trim()}</b>.</p>
          {loiChung && <LoiMuc>{loiChung}</LoiMuc>}
          <ONhapChu nhan="Mã số trong email mới" name="ma-doi-email" autoComplete="one-time-code" inputMode="numeric" autoCapitalize="none" spellCheck={false} value={ma} onChange={(e) => datMa(e.target.value)} loi={loiO} />
          <button className="nut" disabled={dang}>{dang ? "Đang kiểm tra…" : "Xác nhận đổi email"}</button>
          <button type="button" className="nut phu" onClick={() => { datBuoc("email"); datMa(""); datLoiO(""); datLoiChung(""); }}>Đổi email khác</button>
        </form>
      )}
      {(buoc === "dong" || buoc === "xong") && <button className="nut" onClick={() => datBuoc("email")}>Đổi email</button>}
    </Muc>
  );
}

// ---------- Đổi mật khẩu ----------
function PhanMatKhau({ ten }: { ten?: string }) {
  const [ma, datMa] = useState(""), [maLoi, datMaLoi] = useState(false);
  const { dv } = useTaiKhoan();
  const [mo, datMo] = useState(false), [mk, datMk] = useState(""), [mkHt, datMkHt] = useState(""), [loiMkHt, datLoiMkHt] = useState(""), [xong, datXong] = useState(false);
  const [loiMk, datLoiMk] = useState(""), [loiChung, datLoiChung] = useState("");
  const { dang, chay } = useDangXuLy();

  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    datLoiChung("");
    const lt = mk.length < MAT_KHAU_TOI_THIEU ? `Mật khẩu cần ít nhất ${MAT_KHAU_TOI_THIEU} ký tự (hiện có ${mk.length})` : "";
    const lh = mkHt ? "" : "Gõ mật khẩu hiện tại nhé";
    datLoiMk(lt); datLoiMkHt(lh);
    if (lt || lh) { denOLoi(e); return; }
    await chay(async () => {
      const r = await dv.doiMatKhau(mk, mkHt);
      if (!r.ok) {
        if (r.loi === "MAT_KHAU_YEU") datLoiMk(cauLoiDangNhap(r.loi));
        else if (r.loi === "SAI_THONG_TIN") datLoiMkHt(cauLoiDangNhap(r.loi, "dang-nhap"));
        else datLoiChung(cauLoiDangNhap(r.loi, "mat-khau"));
        return;
      }
      // Tài khoản dùng tên: mã khôi phục cũ có thể nằm chung chỗ với mật khẩu cũ, nên đổi mật khẩu là đổi luôn mã
      if (ten) { const m = await dv.xinMaKhoiPhuc(ten, mk); datMa(m.ok ? m.gt.maKhoiPhuc : ""); datMaLoi(!m.ok); }
      datXong(true); datMo(false); datMk(""); datMkHt("");
    });
  }
  return (
    <Muc ten="Mật khẩu">
      {xong && <DongThanhCong>Đã đổi mật khẩu.</DongThanhCong>}
      {ten && ma && <><p>Mã khôi phục cũng đổi theo, mã cũ hết dùng.</p><MaTaiKhoan ten={ten} ma={ma} /><button type="button" className="nut chinh" onClick={() => datMa("")}>Đã giữ mã</button></>}
      {maLoi && <DongLoi>Chưa đổi được mã khôi phục, mã cũ vẫn dùng được. Vào mục Mã khôi phục bên dưới để lấy mã mới nhé.</DongLoi>}
      {mo ? (
        <form onSubmit={gui} noValidate aria-busy={dang} className="form-con">
          {loiChung && <LoiMuc>{loiChung}</LoiMuc>}
          <ONhapMatKhau nhan="Mật khẩu hiện tại" name="mat-khau-hien-tai-doi" value={mkHt} onChange={(e) => datMkHt(e.target.value)} loi={loiMkHt} />
          <ONhapMatKhau nhan="Mật khẩu mới" moi name="mat-khau-moi" value={mk} onChange={(e) => datMk(e.target.value)} loi={loiMk} goiY={`Ít nhất ${MAT_KHAU_TOI_THIEU} ký tự.`} />
          <button className="nut" disabled={dang}>{dang ? "Đang lưu…" : "Lưu mật khẩu mới"}</button>
          <button type="button" className="nut phu" onClick={() => { datMo(false); datMk(""); datMkHt(""); datLoiMk(""); datLoiMkHt(""); datLoiChung(""); }}>Huỷ</button>
        </form>
      ) : <button className="nut" onClick={() => { datMo(true); datXong(false); }}>Đổi mật khẩu</button>}
    </Muc>
  );
}

// ---------- Mã khôi phục: làm mất thì lấy mã mới bằng mật khẩu đang dùng ----------
function PhanMaKhoiPhuc({ ten }: { ten: string }) {
  const { dv } = useTaiKhoan();
  const [mo, datMo] = useState(false), [mk, datMk] = useState(""), [loi, datLoi] = useState(""), [ma, datMa] = useState("");
  const { dang, chay } = useDangXuLy();
  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!mk) { datLoi("Gõ mật khẩu hiện tại nhé"); denOLoi(e); return; }
    datLoi("");
    await chay(async () => {
      const r = await dv.xinMaKhoiPhuc(ten, mk);
      if (r.ok) { datMa(r.gt.maKhoiPhuc); datMo(false); datMk(""); } else datLoi(cauLoiDangNhap(r.loi, "mat-khau"));
    });
  }
  return (
    <Muc ten="Mã khôi phục">
      {ma ? <><MaTaiKhoan ten={ten} ma={ma} /><button type="button" className="nut chinh" onClick={() => datMa("")}>Đã giữ mã</button></>
        : mo ? (
          <form onSubmit={gui} noValidate aria-busy={dang} className="form-con">
            <ONhapMatKhau nhan="Mật khẩu hiện tại" name="mat-khau-hien-tai-ma" value={mk} onChange={(e) => datMk(e.target.value)} loi={loi} goiY="Có mã mới thì mã cũ hết dùng." />
            <button className="nut" disabled={dang}>{dang ? "Đang tạo…" : "Tạo mã mới"}</button>
            <button type="button" className="nut phu" onClick={() => { datMo(false); datMk(""); datLoi(""); }}>Huỷ</button>
          </form>
        ) : <><p>Dùng để tự đặt mật khẩu mới khi quên. Làm mất mã thì lấy mã khác ở đây.</p><button className="nut" onClick={() => datMo(true)}>Lấy mã mới</button></>}
    </Muc>
  );
}

/** Bé học thử trên máy: chưa thuộc tài khoản này cũng không thuộc tài khoản khác, nên không tự lên máy chủ */
function useDocBeHocThu() {
  const { dv } = useTaiKhoan();
  const { kho } = useVuon();
  return async (): Promise<Be[]> => {
    const [ds, nay, khac] = await Promise.all([kho().dsBe(), dv.beCuaTaiKhoanNay(kho()), dv.beCuaTaiKhoanKhac(kho())]);
    return ds.filter((b) => !nay.some((x) => x.id === b.id) && !khac.some((x) => x.id === b.id));
  };
}
const tenCacBe = (ds: Be[]) => ds.map(tenKemLop).join(", ");

// ---------- Đồng bộ ----------
function PhanDongBo() {
  const { dv, dongBo } = useTaiKhoan();
  const { kho, lamMoi } = useVuon();
  const [dongY, datDongY] = useState<boolean | null>(null);
  const [chuaTung, datChuaTung] = useState(false); // chưa bao giờ đồng ý: phải qua màn chính sách, không ghi đồng ý bằng một nút
  const [hocThu, datHocThu] = useState<Be[]>([]);
  const docHocThu = useDocBeHocThu();
  useEffect(() => { let con = true; void docHocThu().then((ds) => { if (con) datHocThu(ds); }, () => {}); return () => { con = false; }; }, [dv]); // eslint-disable-line react-hooks/exhaustive-deps
  const [loi, datLoi] = useState(""), [xong, datXong] = useState("");
  const { dang, chay } = useDangXuLy();

  useEffect(() => {
    let con = true;
    void dv.dongYHienTai().then((r) => { if (con && r.ok) { datDongY(!!r.gt?.dongY); datChuaTung(!r.gt); } });
    return () => { con = false; };
  }, [dv]);

  const dongBoNgay = () => chay(async () => {
    datLoi(""); datXong("");
    const r = await dv.dongBoNgay(kho());
    if (!r.ok) { datLoi(cauLoiApi(r.loi)); return; }
    await lamMoi();
    datXong("Đã đồng bộ xong.");
  });
  const doiDongY = (v: boolean) => chay(async () => {
    datLoi(""); datXong("");
    const r = await dv.ghiDongY(PHIEN_BAN_CHINH_SACH, v);
    if (!r.ok) { datLoi(cauLoiApi(r.loi)); return; }
    datDongY(v);
    datXong(v ? "Đã bật lại đồng bộ." : "Đã dừng đồng bộ. Bé vẫn học trên máy này. Dữ liệu đã gửi trước đó vẫn nằm trên máy chủ cho đến khi xoá.");
  });

  return (
    <Muc ten="Đồng bộ">
      <ThanhTrangThaiDongBo trangThai={dongBo} />
      {dongBo.loai === "het-phien" && <Link className="nut" to="/dang-nhap">Đăng nhập lại</Link>}
      {loi && <LoiMuc>{loi}</LoiMuc>}
      {xong && <DongThanhCong>{xong}</DongThanhCong>}
      <button className="nut" disabled={dang || dongY === false} onClick={dongBoNgay}>{dang ? "Đang xử lý…" : "Đồng bộ ngay"}</button>
      {hocThu.length > 0 && <p>Bé {tenCacBe(hocThu)} đang học thử, chưa nằm trong tài khoản. <Link to={dongY ? "/chuyen-tien-do" : "/dong-y"}>Chuyển vào tài khoản</Link></p>}
      {chuaTung ? <Link className="nut" to="/dong-y">Xem chính sách và đồng ý</Link> : dongY === false
        ? <button className="nut" disabled={dang} onClick={() => doiDongY(true)}>Bật lại đồng bộ</button>
        : <button className="nut" disabled={dang || dongY === null} onClick={() => doiDongY(false)}>Dừng đồng bộ</button>}
    </Muc>
  );
}

// ---------- Nội dung chưa được người duyệt (C4) và giọng đọc (C8) ----------
function PhanNoiDung() {
  const { dsBe } = useVuon();
  const cacLop = [...new Set(dsBe.map((b) => b.lop))].sort();
  const chuaDuyet = new Set([...CAU_TV, ...CAU_KHAC].filter((c) => c.trangThai === "cho-duyet").map((c) => c.maBai));
  const ds = Object.values(BAI).filter((b) => cacLop.includes(b.lop) && (b.trangThai === "cho-duyet" || chuaDuyet.has(b.ma)));
  if (!ds.length) return null;
  return (
    <Muc ten="Bài học đang thử">
      <p>Bài có nhãn "Bản thử" chưa được giáo viên duyệt, có thể còn chỗ chưa đúng.</p>
      <details className="chinh-sach">
        <summary>Xem {ds.length} bài bản thử</summary>
        <ul className="ds-ban-thu">
          {ds.map((b) => <li key={b.ma}><span>{b.mon} lớp {b.lop}: {b.ten}</span><span className="nhan-thu">Bản thử</span></li>)}
        </ul>
      </details>
    </Muc>
  );
}

function PhanGiongDoc() {
  // Máy có giọng Việt thì không cần hướng dẫn
  if (useDocTo()) return null;
  return (
    <Muc ten="Giọng đọc tiếng Việt">
      <p>Máy này chưa có giọng đọc tiếng Việt tải sẵn nên nút nghe đang ẩn. Bố mẹ cài giọng rồi mở lại trang nhé.</p>
      <ul className="cach-cai">
        <li><b>Windows:</b> Cài đặt, Thời gian và ngôn ngữ, Lời nói, Thêm giọng nói, chọn Tiếng Việt.</li>
        <li><b>Android:</b> Cài đặt, tìm "Chuyển văn bản thành giọng nói", tải dữ liệu giọng Tiếng Việt.</li>
        <li><b>iPhone, iPad:</b> Cài đặt, Trợ năng, Nội dung được đọc, Giọng nói, Tiếng Việt.</li>
      </ul>
    </Muc>
  );
}

// ---------- Tải dữ liệu ----------
function PhanDuLieu() {
  const { dv } = useTaiKhoan();
  const [loi, datLoi] = useState(""), [xong, datXong] = useState("");
  const [dangTai, datDangTai] = useState(false);
  const tai = async () => {
    datLoi(""); datXong(""); datDangTai(true);
    try {
      const r = await dv.xuatDuLieu();
      if (!r.ok) { datLoi(cauLoiApi(r.loi)); return; }
      const blob = new Blob([JSON.stringify(r.gt, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob), a = document.createElement("a");
      a.href = url; a.download = "khu-vuon-cua-em-du-lieu.json"; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      datXong("Đã tải dữ liệu về máy, file tên khu-vuon-cua-em-du-lieu.json.");
    } finally { datDangTai(false); }
  };
  return (
    <Muc ten="Dữ liệu của gia đình">
      {loi && <LoiMuc>{loi}</LoiMuc>}
      {xong && <DongThanhCong>{xong}</DongThanhCong>}
      <button className="nut" disabled={dangTai} onClick={tai}>{dangTai ? "Đang chuẩn bị file…" : "Tải dữ liệu"}</button>
    </Muc>
  );
}

// ---------- Xoá toàn bộ: tách riêng ở cuối trang, khác hình thức bằng viền nét đứt và biểu tượng, không dùng màu đỏ ----------
function PhanXoa({ phien }: { phien: PhienPhuHuynh }) {
  const { dv } = useTaiKhoan();
  const { xoaDuLieuMay, kho } = useVuon();
  const di = useNavigate();
  const [hoi, datHoi] = useState(false), [chu, datChu] = useState(""), [mk, datMk] = useState(""), [loiHop, datLoiHop] = useState(""), [loiMk, datLoiMk] = useState("");
  const { dang, chay } = useDangXuLy();
  const canMatKhau = Date.now() / 1000 - phien.dangNhapLuc > PHUT_DANG_NHAP_LAI * 60;
  const dong = () => { datHoi(false); datChu(""); datMk(""); datLoiHop(""); datLoiMk(""); };
  const xoa = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    datLoiHop(""); datLoiMk("");
    if (chu.trim() !== "XOA") { datLoiHop("Gõ đúng ba chữ XOA (viết hoa, không dấu) để xác nhận"); return; }
    if (canMatKhau && !mk) { datLoiMk("Gõ lại mật khẩu để xác nhận"); return; }
    return chay(async () => {
      if (canMatKhau) {
        const d = await dv.dangNhap(phien.email, mk);
        if (!d.ok) { datLoiMk(cauLoiDangNhap(d.loi, "mat-khau")); return; }
      }
      // Hỏi "bé nào của tài khoản này" TRƯỚC khi xoá tài khoản: xoá xong là không còn phiên để phân biệt
      const giu = await beGiuKhiXoaTaiKhoan(dv, kho());
      const r = await dv.xoaGiaDinh("XOA");
      if (!r.ok) { datLoiHop(cauLoiApi(r.loi)); return; }
      try { await xoaDuLieuMay(giu); }
      catch {
        // Tài khoản đã xoá nên màn này không còn phiên để hiện: nhắn sang màn đăng nhập
        await dv.dangXuat(); ghiHanGoi(undefined);
        di("/dang-nhap", { replace: true, state: { nhan: "Tài khoản đã được xoá trên máy chủ, nhưng máy này không xoá được dữ liệu của bé. Hãy xoá dữ liệu trang web trong cài đặt trình duyệt." } });
        return;
      }
      await dv.dangXuat(); ghiHanGoi(undefined);
      di("/", { replace: true });
    });
  };
  return (
    <section className="khung-ph nguy-hiem" aria-label="Khu vực cần cẩn thận">
      <h2><Bt ten="canh-bao" co={26} />Khu vực cần cẩn thận</h2>
      <p>Xoá toàn bộ dữ liệu gia đình sẽ xoá tài khoản, mọi hồ{"\u00a0"}sơ bé và kết quả học. Xoá xong không lấy lại được.</p>
      <button className="nut nguy" onClick={() => datHoi(true)}><Bt ten="canh-bao" />Xoá toàn bộ dữ liệu gia{"\u00a0"}đình</button>
      <HopHoi mo={hoi} tieuDe="Xoá toàn bộ dữ liệu gia đình?" onDong={dong}>
        <form onSubmit={xoa} noValidate aria-busy={dang} className="form-con">
          <p>Tài khoản, mọi hồ sơ bé và toàn bộ kết quả học sẽ bị xoá khỏi máy chủ và khỏi máy này. Không khôi phục được. Nên bấm "Tải dữ liệu" trước. Bé học thử chưa chuyển vào tài khoản và bé của tài khoản khác đang giữ trên máy thì không bị xoá.</p>
          <ONhapChu nhan="Gõ chữ XOA để xác nhận" name="xac-nhan" autoComplete="off" autoCapitalize="characters" spellCheck={false} value={chu} onChange={(e) => datChu(e.target.value)} loi={loiHop} />
          {canMatKhau && <ONhapMatKhau nhan="Mật khẩu hiện tại" name="mat-khau-hien-tai" value={mk} onChange={(e) => datMk(e.target.value)} loi={loiMk} goiY="Đã lâu chưa đăng nhập, nên cần gõ lại mật khẩu cho an toàn." />}
          <div className="hang-nut doc">
            <button type="button" className="nut chinh" autoFocus onClick={dong}>Không xoá</button>
            <button className="nut nguy" disabled={dang || chu.trim() !== "XOA"}><Bt ten="canh-bao" />{dang ? "Đang xoá…" : "Xoá tất cả"}</button>
          </div>
        </form>
      </HopHoi>
    </section>
  );
}

// ---------- Đăng xuất ----------
function PhanDangXuat() {
  const { dv } = useTaiKhoan();
  const { xoaDuLieuMay, kho } = useVuon();
  const di = useNavigate();
  const [hoi, datHoi] = useState(false), [conChua, datConChua] = useState(0), [loiXoa, datLoiXoa] = useState("");
  const [hocThu, datHocThu] = useState<Be[]>([]);
  const docHocThu = useDocBeHocThu();
  const { dang, chay } = useDangXuLy();
  const dong = () => { datHoi(false); datConChua(0); datHocThu([]); datLoiXoa(""); };
  const chuyenHocThu = () => chay(async () => {
    const r = await dv.dongYHienTai();
    dong();
    di(r.ok && r.gt?.dongY ? "/chuyen-tien-do" : "/dong-y");
  });
  // Hai thứ phải hỏi riêng: phần chưa gửi (boChuaGui) rồi bé học thử (boHocThu). Đồng ý bỏ cái này không có nghĩa là đồng ý bỏ cái kia.
  const thoat = (xoa: boolean, boChuaGui = false, boHocThu = false) => chay(async () => {
    if (xoa && !boChuaGui) {
      // Đếm từ dòng thật trong kho (không tin bộ đếm trong bộ nhớ: tải lại trang, dừng đồng bộ, chưa đồng ý đều làm nó lệch).
      if ((await dv.demChuaGui(kho())) > 0) await dv.dongBoNgay(kho()); // thử gửi nốt một lần
      const n = await dv.demChuaGui(kho());
      if (n > 0) { datConChua(n); return; }
    }
    if (xoa && !boHocThu) {
      // Bé học thử không nằm trong tài khoản: xoá máy là mất hẳn, phải nói rõ
      const thu = await docHocThu();
      if (thu.length) { datConChua(0); datHocThu(thu); return; }
    }
    datLoiXoa("");
    if (xoa) {
      // Chưa xoá được thì vẫn giữ phiên: không đăng xuất rồi để phụ huynh tưởng máy đã sạch
      try { await xoaDuLieuMay((await dv.beCuaTaiKhoanKhac(kho())).map((b) => b.id)); }
      catch { datLoiXoa("Máy không ghi được dữ liệu nên chưa xoá được. Bạn vẫn đang đăng nhập, thử lại nhé."); return; }
    }
    await dv.dangXuat(); ghiHanGoi(undefined);
    di("/", { replace: true });
  });
  return (
    <Muc ten="Thoát khỏi máy này">
      <button className="nut" onClick={() => datHoi(true)}>Đăng xuất</button>
      <HopHoi mo={hoi} tieuDe={conChua > 0 ? "Còn phần chưa gửi lên tài khoản" : hocThu.length ? "Bé học thử chưa vào tài khoản" : "Xoá dữ liệu học trên máy này không?"} onDong={dong}>
        {loiXoa && <DongLoi>{loiXoa}</DongLoi>}
        {hocThu.length > 0 ? (
          <>
            <p>Bé {tenCacBe(hocThu)} chưa được chuyển vào tài khoản. Nếu xoá dữ liệu trên máy này, những gì bé đã học sẽ mất hẳn.</p>
            <div className="hang-nut doc">
              <button className="nut chinh" autoFocus onClick={chuyenHocThu}>Chuyển vào tài khoản</button>
              <button className="nut nguy" disabled={dang} onClick={() => thoat(true, true, true)}><Bt ten="canh-bao" />Vẫn xoá, bỏ dữ liệu của bé</button>
              <button className="nut phu" onClick={dong}>Ở lại</button>
            </div>
          </>
        ) : conChua > 0 ? (
          <>
            <p>Còn {conChua} phần học của bé chưa gửi lên tài khoản. Nếu xoá bây giờ, {conChua} phần này sẽ mất hẳn.</p>
            <div className="hang-nut doc">
              <button className="nut chinh" autoFocus onClick={dong}>Chờ gửi xong rồi hãy đăng xuất</button>
              <button className="nut nguy" disabled={dang} onClick={() => thoat(true, true)}><Bt ten="canh-bao" />Vẫn xoá, bỏ {conChua} phần chưa gửi</button>
            </div>
          </>
        ) : (
          <>
            <p>Dữ liệu trong tài khoản vẫn còn, đăng nhập lại là bé học tiếp được.</p>
            <p>Giữ dữ liệu trên máy thì ai dùng máy này sau cũng có thể thấy biệt danh và kết quả học của bé. Máy dùng chung thì nên chọn xoá. Bé của tài khoản khác đang giữ trên máy thì không bị xoá.</p>
            <div className="hang-nut doc">
              <button className="nut" autoFocus disabled={dang} onClick={() => thoat(false)}>Đăng xuất, giữ dữ liệu trên máy</button>
              <button className="nut nguy" disabled={dang} onClick={() => thoat(true)}><Bt ten="canh-bao" />{dang ? "Đang kiểm tra…" : "Đăng xuất và xoá dữ liệu trên máy"}</button>
              <button className="nut phu" disabled={dang} onClick={dong}>Ở lại</button>
            </div>
          </>
        )}
      </HopHoi>
    </Muc>
  );
}
