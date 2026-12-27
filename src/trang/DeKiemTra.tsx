/** Đề kiểm tra tự luyện (C9b): chọn đề, làm bài, nộp rồi mới chữa từng câu. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router";
import { CauTraLoi } from "../cau-hoi/CauTraLoi";
import type { CauHoi, TraLoi } from "../kieu";
import { docDauVao, ghiDauVao } from "../luu-tru/ke-hoach-ngay";
import { baiCuaDe, baiHongCuaDe, cacCau, chamDe, congGioDe, daTraLoi, docNhap, dongTraLoi, ghiKetQuaDe, ghiNhap, giayHoc, giuQuyenNop, loaiDeCuaMon, soCauDe, soPhutDe, taoDe, tenDe, coHinhThuc, MON_CO_DE, MON_DAU_VAO, type De, type HinhThuc, type LoaiDe, type MonDe } from "../luyen-tap/de-kiem-tra";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio, TEN_TRANG_THAI, trangThaiBai } from "../luyen-tap/luot";
import { BAI, chuDeCuaLop, monCuaBai } from "../noi-dung";
import { useDocTo } from "../thanh-phan/am-thanh";
import { ChuToan, DeBai } from "../thanh-phan/ChuToan";
import { ChuaCau } from "../thanh-phan/ChuaCau";
import { DaiTieuDe, HinhMon } from "../thanh-phan/DaiTieuDe";
import { BaiDoc } from "../thanh-phan/BaiDoc";
import { DauHoc } from "../thanh-phan/DauHoc";
import { DauVuon } from "../thanh-phan/DauVuon";
import { Hinh } from "../thanh-phan/Hinh";
import { NhomChon } from "../thanh-phan/NhomChon";
import { HopHoi } from "../thanh-phan/PhuHuynh";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, Cay, ConVat, Sao } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { useKhoaBai } from "../goi-hoc";
import { baiNenHoc } from "./bai-tiep";
import { monDangHoc, TEN_MON } from "./mon";
import { LoiVaoDeNhap } from "./DeNhapCuaBe";
import "./hoc.css";
import "./de-kiem-tra.css";

const LOI_NHAC = "Đề tự luyện, không phải đề chính thức.";

/** Tên đề hiển thị cho bé: đề theo bài dùng tên bài thật, không để mã bài */
const tenHienThi = (loai: LoaiDe, chuDe?: string) => (loai === "bai" ? `Đề bài: ${BAI[chuDe ?? ""]?.ten ?? chuDe}` : tenDe(loai, chuDe));

export function ChonDe() {
  const { be, td } = useBe();
  const chuyen = useNavigate();
  // Môn nằm trên địa chỉ: mở từ vườn môn nào thì ra đề môn đó, tải lại trang hay làm xong quay về vẫn đúng môn
  const [hoi, datHoi] = useSearchParams();
  const mon = hoi.get("mon") ?? monDangHoc(be, td);
  const [tinhGio, datTinhGio] = useState(be.lop >= 3);
  const [chonHinhThuc, datHinhThuc] = useState<HinhThuc | "ca-hai">("ca-hai");
  const [do_] = useState(() => docNhap(be.id, be.lop));
  const dangDo = do_ && !do_.daNop ? do_ : null;
  const [cho, datCho] = useState<{ loai: LoaiDe; chuDe?: string } | null>(null);
  const nghi = hetGio(be.phutMoiNgay, td, ngayCua(new Date()));
  const coMon = MON_CO_DE.filter((m) => baiCuaDe(be.lop, m, "nhanh").length);
  const monDung = coMon.find((m) => m === mon) ?? coMon[0] ?? "toan";
  const loaiCoSan = loaiDeCuaMon(monDung);
  const coBai = new Set(baiCuaDe(be.lop, monDung, "nhanh"));

  // Môn hay bài chưa đủ câu một hình thức thì không cho chọn hình thức đó
  const coHt = useMemo(() => (["trac-nghiem", "tu-luan"] as const).filter((h) => coHinhThuc(baiCuaDe(be.lop, monDung, "nhanh"), h)), [be.lop, monDung]);
  const hinhThuc = coHt.find((h) => h === chonHinhThuc);

  // Đã chọn hình thức thì khoá đề không đủ câu, không lặng lẽ đưa đề trộn
  const duCau = useMemo(() => {
    const nho = new Map<string, boolean>();
    return (loai: LoaiDe, chuDe?: string) => {
      if (!hinhThuc) return true;
      const k = `${loai}/${chuDe ?? ""}`;
      if (!nho.has(k)) nho.set(k, coHinhThuc(baiCuaDe(be.lop, monDung, loai, chuDe), hinhThuc));
      return nho.get(k)!;
    };
  }, [be.lop, monDung, hinhThuc]);

  // Mỗi lần bấm là một hạt giống mới, nên đề nào cũng là đề mới
  const batDau = (loai: LoaiDe, chuDe?: string) => {
    ghiNhap(be.id, taoDe(be.lop, monDung, loai, Date.now() % 1_000_000_000, tinhGio, chuDe, hinhThuc));
    chuyen("/de-kiem-tra/lam");
  };
  const chonDe = (loai: LoaiDe, chuDe?: string) => (dangDo ? datCho({ loai, chuDe }) : batDau(loai, chuDe));
  const moTa = (loai: LoaiDe) => { const n = soCauDe(be.lop, loai); const cau = hinhThuc ? `tối đa ${n} câu` : `${n} câu`; return tinhGio ? `${cau} · ${soPhutDe(n)} phút` : cau; };

  const theDo = dangDo && <section className="the-khoi dk-do">
    <div><b>Con đang làm dở: {tenHienThi(dangDo.loai, dangDo.chuDe)}</b><p>{TEN_MON[dangDo.mon]} · đã làm {chamDe(dangDo).filter((k) => k.co).length}/{dangDo.cau.length} câu</p></div>
    <Link className="nut chinh" to="/de-kiem-tra/lam">Làm tiếp</Link>
  </section>;
  const xemLai = do_?.daNop && <Link className="nut dk-xem-lai" to="/de-kiem-tra/lam"><BieuTuong ten="sach" />Xem lại đề vừa nộp</Link>;
  const nhomChuDe = chuDeCuaLop(be.lop, monDung).map((c) => ({ ten: c.ten, bai: c.bai.filter((b) => coBai.has(b.ma)) })).filter((c) => c.bai.length);

  return (
    <main className="trang san co-thanh khung-rong de-kt" data-lop={be.lop}>
      <DauVuon />
      {nghi ? <>
        {/* Hết giờ học: chỉ được làm nốt đề đã làm dở, không mở đề mới đè lên nó */}
        {dangDo?.traLoi.some((x) => x !== null) ? theDo : <div className="the-khoi"><HetGio veVuon /></div>}
        {xemLai}
      </> : <>
        <DaiTieuDe mon={monDung} lop="gon" nhan={`Lớp ${be.lop} · ${TEN_MON[monDung]}`} tieuDe="Đề kiểm tra" moTa={LOI_NHAC} />

        {theDo}
        {xemLai}

        <section className="the-khoi dk-chon-de" aria-labelledby="dk-ca">
          <h2 id="dk-ca">Chọn đề</h2>
          <div className="dk-tuy-chon">
            {coMon.length > 1 && <NhomChon nhan="Chọn môn" lop="dk-mon" giaTri={monDung} onChon={(m) => datHoi({ mon: m }, { replace: true })} muc={coMon.map((m) => ({ giaTri: m, noiDung: TEN_MON[m] }))} />}
            {coHt.length > 0 && <NhomChon nhan="Hình thức" lop="dk-mon" giaTri={hinhThuc ?? "ca-hai"} onChon={datHinhThuc} muc={[{ giaTri: "ca-hai" as const, noiDung: "Cả hai" }, ...coHt.map((h) => ({ giaTri: h, noiDung: h === "tu-luan" ? "Tự luận" : "Trắc nghiệm" }))]} />}
            <label className="dk-gat"><input type="checkbox" role="switch" checked={tinhGio} onChange={(e) => datTinhGio(e.target.checked)} /><span aria-hidden="true" />Tính giờ</label>
          </div>
          <div className="dk-loai">
            {(["nhanh", "giua-ki", "cuoi-ki"] as const).filter((l) => l === "nhanh" || loaiCoSan.includes(l)).map((loai) => (
              <button key={loai} type="button" className={loai === "nhanh" && !dangDo ? "nut cam" : "nut"} disabled={!duCau(loai)} onClick={() => chonDe(loai)}>
                <span><b>{tenDe(loai)}</b><small>{!duCau(loai) ? "Chưa đủ câu cho hình thức này" : loai === "nhanh" ? moTa(loai).replace(/^(tối đa )?\d+ câu · /, "") : `${loai === "giua-ki" ? "Nửa đầu chương trình" : "Cả năm học"} · ${moTa(loai)}`}</small></span>
                <BieuTuong ten="toi" co={24} />
              </button>
            ))}
          </div>
          {(MON_DAU_VAO as readonly string[]).includes(monDung) && <Link className="dk-vao" to="/kiem-tra-dau-vao"><span><b>Chưa biết nên học từ đâu?</b><small>Làm bài kiểm tra đầu vào, 10 câu</small></span><BieuTuong ten="toi" co={22} /></Link>}
          <p className="dk-moi"><Sao co={22} />Bấm lần nào cũng ra đề mới, câu khác nhau.</p>
        </section>

        <LoiVaoDeNhap lop={be.lop} />

        <section aria-labelledby="dk-bai" className="dk-theo-bai">
          <h2 id="dk-bai">Đề theo từng bài</h2>
          <div className="dk-cac-cd">
            {nhomChuDe.map((c, i) => (
              <section key={c.ten} className="the-khoi gon dk-cd" aria-labelledby={`dk-cd-${i}`}>
                <header>
                  <h3 id={`dk-cd-${i}`}>{c.ten}</h3>
                  {loaiCoSan.includes("chu-de") && <button type="button" className="nut nho" aria-label={`Đề cả chủ đề ${c.ten}, ${moTa("chu-de")}`} disabled={!duCau("chu-de", c.ten)} onClick={() => chonDe("chu-de", c.ten)}>Đề cả chủ đề</button>}
                </header>
                <ul>
                  {c.bai.map((b, k) => { const tt = trangThaiBai(td, b.ma); return (
                    <li key={b.ma}>
                      <button type="button" className="dk-bai" disabled={!duCau("bai", b.ma)} onClick={() => chonDe("bai", b.ma)}>
                        <span className="dk-o"><Cay trangThai={tt} giong={k % 3} co={30} /></span>
                        <span className="dk-chu"><b>{b.ten}</b><span className={tt === "moi" ? "an" : undefined}>{tt !== "moi" ? `${TEN_TRANG_THAI[tt]} · ` : ""}{duCau("bai", b.ma) ? "Làm đề bài này" : "Chưa đủ câu cho hình thức này"}</span></span>
                        <BieuTuong ten="toi" co={22} />
                      </button>
                    </li>
                  ); })}
                </ul>
              </section>
            ))}
          </div>
        </section>
      </>}
      {cho && <HopNho de="Bỏ đề đang làm dở?" loi="Đề mới sẽ thay đề cũ, các câu con đã chọn sẽ mất."
        chinh="Giữ đề cũ" lamChinh={() => datCho(null)} phu="Làm đề mới" lamPhu={() => batDau(cho.loai, cho.chuDe)} dong={() => datCho(null)} />}
    </main>
  );
}

/** Bài kiểm tra đầu vào (C9d): chọn môn rồi làm 10 câu, không tính giờ */
export function DauVao() {
  const { be, td } = useBe();
  const chuyen = useNavigate();
  const [do_] = useState(() => docNhap(be.id, be.lop));
  const [cho, datCho] = useState<MonDe | null>(null);
  const nghi = hetGio(be.phutMoiNgay, td, ngayCua(new Date()));
  const batDau = (mon: MonDe) => { ghiNhap(be.id, taoDe(be.lop, mon, "dau-vao", Date.now() % 1_000_000_000, false)); chuyen("/de-kiem-tra/lam"); };
  return (
    <main className="trang san co-thanh khung-rong de-kt" data-lop={be.lop}>
      <DauVuon />
      <DaiTieuDe lop="gon" nhan={`Lớp ${be.lop}`} tieuDe="Mình bắt đầu từ đâu?" moTa="Làm 10 câu ngắn để tìm bài hợp với con nhất." hinh={<div className="dk-ban-vui"><ConVat ma={be.conVat} co={150} /></div>} />
      {nghi ? <div className="the-khoi"><HetGio veVuon /></div> : <div className="bo-cot hai">
        <section className="the-khoi dv-chon" aria-labelledby="dv-mon">
          <h2 id="dv-mon">Chọn môn</h2>
          <ul>{MON_DAU_VAO.map((m) => <li key={m} data-mon={m}><button type="button" onClick={() => (do_ && !do_.daNop ? datCho(m) : batDau(m))}>
            <span className="dv-hinh"><HinhMon mon={m} /></span><span><b>{TEN_MON[m]}</b><small>10 câu, không tính giờ</small></span><BieuTuong ten="toi" co={24} />
          </button></li>)}</ul>
        </section>
        <aside className="the-khoi gon cot-phai dv-dan"><h3>Con nhớ nhé</h3>
          <ul><li>Câu nào chưa học thì bỏ qua.</li><li>{be.lop > 1 ? `Có vài câu của lớp ${be.lop - 1} để ôn lại.` : "Nghe đọc đề bằng nút hình cái loa."}</li><li>Đây không phải bài thi. Sai cũng không sao.</li></ul>
        </aside>
      </div>}
      {cho && <HopNho de="Bỏ đề đang làm dở?" loi="Bài mới sẽ thay đề cũ, các câu con đã chọn sẽ mất."
        chinh="Giữ đề cũ" lamChinh={() => { datCho(null); chuyen("/de-kiem-tra/lam"); }} phu="Làm bài đầu vào" lamPhu={() => batDau(cho)} dong={() => datCho(null)} />}
    </main>
  );
}

function HopNho({ de, loi, chinh, lamChinh, phu, lamPhu, dong }: { de: string; loi: string; chinh: string; lamChinh: () => void; phu: string; lamPhu: () => void; dong: () => void }) {
  const hop = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!hop.current?.open) hop.current?.showModal(); }, []);
  // Đóng hộp trước: trình duyệt trả focus về nút đã mở hộp, sau đó việc được chọn mới chuyển focus đi chỗ khác
  const roi = (viec: () => void) => () => { hop.current?.close(); viec(); };
  return (
    <dialog ref={hop} className="dk-hop cuon-dep" aria-labelledby="dk-hoi" onCancel={(e) => { e.preventDefault(); roi(dong)(); }}>
      <h2 id="dk-hoi">{de}</h2>
      <p>{loi}</p>
      <button type="button" className="nut chinh" autoFocus onClick={roi(lamChinh)}>{chinh}</button>
      <button type="button" className="nut" onClick={roi(lamPhu)}>{phu}</button>
    </dialog>
  );
}

export function LamDe() {
  const { be, td } = useBe();
  const [dau] = useState(() => docNhap(be.id, be.lop));
  // Đề chưa trả lời câu nào mà đã hết giờ học trong ngày thì không bắt đầu. Chỉ xét lúc mở: giờ đề được cộng dần khi đang làm
  const [nghi] = useState(() => !!dau && !dau.daNop && dau.traLoi.every((x) => x === null) && hetGio(be.phutMoiNgay, td, ngayCua(new Date())));
  if (!dau) return <Navigate to="/de-kiem-tra" replace />;
  if (nghi)
    return <main className="trang san co-thanh khung-rong de-kt" data-lop={be.lop}><DauVuon /><div className="the-khoi"><HetGio veVuon /></div></main>;
  return <MotDe key={dau.id} dau={dau} />;
}

const giayVietRa = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function MotDe({ dau }: { dau: De }) {
  const { be, capNhat, ghiTraLoi } = useBe();
  const [de, datDe] = useState(dau);
  const [hoi, datHoi] = useState(false);
  const [daBaoHetGio, datDaBao] = useState(false);
  const daNop = useRef(dau.daNop);
  const tieuDe = useRef<HTMLHeadingElement>(null), daySo = useRef<HTMLDivElement>(null), khu = useRef<HTMLDivElement>(null);
  const [phong, datPhong] = useState(false);
  const cau = useMemo(() => cacCau(dau), [dau]);
  useEffect(() => { ghiNhap(be.id, de); }, [be.id, de]);
  // Cộng giờ làm đề vào giới hạn phút kể cả khi chưa nộp: lúc đổi câu, ẩn thẻ hoặc rời màn hình
  const congGio = useRef(() => {});
  useEffect(() => {
    congGio.current = () => {
      const s = giayHoc(de);
      if (daNop.current || s <= (de.daCong ?? 0)) return;
      capNhat((td) => (td.beId === be.id ? congGioDe(td, de) : td));
      const moi = { ...de, daCong: s };
      ghiNhap(be.id, moi);
      datDe((d) => ({ ...d, daCong: s }));
    };
  });
  useEffect(() => {
    const an = () => { if (document.hidden) congGio.current(); };
    document.addEventListener("visibilitychange", an);
    return () => { document.removeEventListener("visibilitychange", an); congGio.current(); };
  }, []);
  // Chuyển câu thì đưa focus về đề bài, sau khi câu mới đã vẽ xong
  const [lanChuyen, datLanChuyen] = useState(0);
  useEffect(() => { if (lanChuyen) tieuDe.current?.focus({ preventScroll: true }); }, [lanChuyen]);
  // Hàng số câu vuốt ngang trên điện thoại: giữ câu đang làm ở giữa hàng, không cuộn cả trang
  useEffect(() => {
    const day = daySo.current, o = day?.querySelector<HTMLElement>("[aria-current]");
    if (day && o) day.scrollLeft += o.getBoundingClientRect().left - day.getBoundingClientRect().left - (day.clientWidth - o.clientWidth) / 2;
  }, [de.viTri, de.daNop]);
  // Đếm giây theo câu đang mở, không tính lúc chuyển sang tab khác
  useEffect(() => {
    if (de.daNop) return;
    const h = setInterval(() => { if (!document.hidden) datDe((d) => (d.daNop ? d : { ...d, giay: d.giay.map((g, i) => (i === d.viTri ? g + 0.5 : g)) })); }, 500);
    return () => clearInterval(h);
  }, [de.daNop]);

  const i = de.viTri, c = cau[i], n = cau.length;
  const doc = useDocTo(c.maBai);
  const co = cau.map((x, k) => daTraLoi(x, de.traLoi[k]));
  const soCo = co.filter(Boolean).length, thieu = n - soCo;
  const con = soPhutDe(n) * 60 - de.giay.reduce((a, b) => a + b, 0);
  const den = (k: number) => { congGio.current(); datDe((d) => ({ ...d, viTri: k })); datPhong(false); datLanChuyen((x) => x + 1); khu.current?.scrollIntoView({ block: "start", behavior: "instant" }); };
  const doi = (x: TraLoi | null) => datDe((d) => ({ ...d, traLoi: d.traLoi.map((cu, k) => (k === d.viTri ? x : cu)) }));
  const nop = () => {
    if (daNop.current) return;
    daNop.current = true;
    const xong = { ...de, daNop: true }, luc = new Date();
    ghiNhap(be.id, xong); // ghi trước: tải lại ngay lúc này cũng không chấm hai lần
    if (giuQuyenNop(xong.id)) {
      capNhat((td) => ghiKetQuaDe(td, xong, luc));
      for (const d of dongTraLoi(xong, luc)) ghiTraLoi(d);
      if (xong.loai === "dau-vao") {
        const cu = docDauVao(be.id);
        ghiDauVao(be.id, { lop: be.lop, ngay: ngayCua(luc), hong: { ...(cu?.lop === be.lop ? cu.hong : {}), [xong.mon]: baiHongCuaDe(xong) } });
      }
    }
    datHoi(false); datDe(xong); scrollTo(0, 0);
  };

  const hoiNop = () => (thieu ? datHoi(true) : nop());

  if (de.daNop) return <KetQuaDe de={de} />;
  const cuoi = i === n - 1, mon = monCuaBai(c.maBai), het = de.tinhGio && con <= 0;
  const docCau = () => doc?.([mon === "toan" ? c.de : c.de.replace(/…/g, " chỗ trống "), ...(c.dang === "noi" ? [...c.veTrai, ...c.luaChon] : c.dang === "chon" || c.dang === "sap-xep" ? c.luaChon : [])].join(". "));
  const phan = Array.from({ length: Math.ceil(n / CAU_MOI_PHAN) }, (_, k) => {
    const dau = k * CAU_MOI_PHAN, het = Math.min(n, dau + CAU_MOI_PHAN);
    return { dau, het, soCau: het - dau, daLam: co.slice(dau, het).filter(Boolean).length };
  });
  const oPhan = Math.floor(i / CAU_MOI_PHAN);
  const denPhan = (k: number) => { const p = phan[k], thieuO = co.slice(p.dau, p.het).indexOf(false); den(p.dau + Math.max(thieuO, 0)); };
  return (
    <main className="trang san co-thanh khung-rong de-kt dk-dang-lam lam-bai" data-lop={be.lop} data-mon={mon}>
      {/* Điện thoại: thanh đầu gọn thay cho đầu trang và menu đáy, để đủ chỗ cho bàn phím số. Nút × về vườn, đề đang làm vẫn được giữ */}
      <DauHoc nhanThoat="Nghỉ, về vườn" mon={TEN_MON[de.mon]} ten={tenHienThi(de.loai, de.chuDe)} />
      <DauVuon />
      <DaiTieuDe mon={de.mon} lop="gon" nhan={`Lớp ${de.lop} · ${TEN_MON[de.mon]}`} tieuDe={tenHienThi(de.loai, de.chuDe)} moTa={de.loai === "dau-vao" ? "Câu nào chưa học, con cứ bỏ qua nhé." : `${n} câu · ${soPhutDe(n)} phút · đề tự luyện`} />

      <div className="bo-cot ba dk-khu" ref={khu}>
        <nav className="cot-trai cot-dinh cuon-dep the-khoi gon dk-phan" aria-labelledby="dk-phan">
          <h2 id="dk-phan">Các phần của đề</h2>
          <ol>
            {phan.map((p, k) => <li key={k}><button type="button" aria-current={k === oPhan || undefined} data-xong={p.daLam === p.soCau || undefined} onClick={() => denPhan(k)}>
              <span className="dk-o-phan" aria-hidden="true">{p.daLam === p.soCau ? <BieuTuong ten="dung" co={22} /> : k + 1}</span>
              <span><b>Phần {k + 1}: câu {p.dau + 1}–{p.het}</b><small>{p.daLam} trên {p.soCau} câu đã làm</small></span>
            </button></li>)}
          </ol>
          <div className="dk-tien"><span className="vach" aria-hidden="true"><i style={{ width: `${(soCo / n) * 100}%` }} /></span><p>{soCo} trên {n} câu đã làm</p></div>
        </nav>

        <div className="cot-chinh dk-giua">
          {het && !daBaoHetGio && <div className="the-khoi gon dk-het" role="status">
            <div><b>Hết giờ rồi!</b><p>Con nộp bài, hoặc làm tiếp mà không tính giờ.</p></div>
            <div><button type="button" className="nut chinh nho" onClick={hoiNop}>Nộp bài ngay</button><button type="button" className="nut nho" onClick={() => { datDaBao(true); datDe((d) => ({ ...d, tinhGio: false })); datLanChuyen((x) => x + 1); }}>Làm tiếp</button></div>
          </div>}

          {c.baiDoc && <BaiDoc lop="the-khoi dk-bai-doc" bai={c.baiDoc} hinh={c.hinh} doc={doc} />}

          <form className="the-khoi dk-cau" data-hinh={(c.hinh && !c.baiDoc) || undefined} onSubmit={(e) => { e.preventDefault(); if (!cuoi) den(i + 1); }}>
            <div className="de-bai">
              <div className="dk-hang"><div><p className="dk-phan-nho">Phần {oPhan + 1} trên {phan.length} · {phan[oPhan].soCau} câu</p><p className="dk-cau-so">Câu {i + 1} trên {n}</p></div>{doc && <button type="button" className="nut-tron" aria-label="Đọc to" onClick={docCau}><BieuTuong ten="loa" /></button>}</div>
              <h2 ref={tieuDe} tabIndex={-1}><DeBai de={c.de} chu={mon !== "toan"} /></h2>
            </div>
            {c.hinh && !c.baiDoc && <div className="dk-hinh"><div className="o-hinh"><Hinh h={c.hinh} /></div><button type="button" className="nut nho dk-phong-to" onClick={() => datPhong(true)}><PhongTo /><span>Phóng to<span className="an"> hình</span></span></button></div>}
            <div className="vung-tra-loi"><TraLoiDe key={`${i}`} cau={c} giaTri={de.traLoi[i]} doi={doi} nutXong={cuoi ? "Nộp bài" : "Câu sau"} /></div>
            {/* Trong thẻ chỉ có Trước và Câu sau. Nút Nộp bài: máy tính ở cột Phòng thi, điện thoại ở thanh này */}
            <footer className="dk-chan">
              <button type="button" className="nut dk-lui" disabled={i === 0} onClick={() => den(i - 1)}><BieuTuong ten="lui" />Trước</button>
              <button type="button" className={cuoi || !thieu ? "nut chinh dk-nop-hep" : "nut dk-nop-hep"} onClick={hoiNop}>Nộp bài</button>
              {!cuoi ? <button key="toi" type="button" className={thieu ? "nut chinh" : "nut"} onClick={() => den(i + 1)}>Câu sau<BieuTuong ten="toi" /></button>
                : thieu ? <button key="thieu" type="button" className="nut dk-rong" onClick={() => den(co.indexOf(false))}>Đến câu chưa làm</button>
                  : <p className="dk-rong">Con đã làm hết các câu.</p>}
            </footer>
          </form>
        </div>

        <aside className="cot-phai cot-dinh cuon-dep the-khoi gon dk-phong" aria-label="Phòng thi">
          <h3 className="dk-rong">Phòng thi</h3>
          {de.tinhGio
            ? <button type="button" className="dk-gio" data-het={het || undefined} aria-label={`Còn ${giayVietRa(Math.max(con, 0))}. Bấm để tắt tính giờ`} onClick={() => datDe((d) => ({ ...d, tinhGio: false }))}>
              <Dong /><b>{giayVietRa(Math.max(con, 0))}</b><span>Tắt giờ</span></button>
            : <button type="button" className="dk-gio tat" onClick={() => datDe((d) => ({ ...d, tinhGio: true }))}><Dong /><span>Bật giờ</span></button>}
          <button type="button" className={`nut dk-rong${thieu ? "" : " chinh"}`} onClick={hoiNop}>Nộp bài</button>
          <ToanManHinh />
          <div className="dk-dau-so dk-rong"><h3>Các câu</h3><p>Đã làm {soCo}/{n}</p></div>
          <div ref={daySo} className="dk-so cuon-dep" role="group" aria-label={`Đã làm ${soCo} trên ${n} câu`}>
            {phan.map((p, k) => <div key={k}><p className="dk-rong">Phần {k + 1}</p><ol className="ds-so">
              {cau.slice(p.dau, p.het).map((_, x) => { const v = p.dau + x; return <li key={v}><button type="button" className="o-so" data-co={co[v] || undefined} aria-current={v === i ? "step" : undefined} aria-label={`Câu ${v + 1}, ${co[v] ? "đã làm" : "chưa làm"}`} onClick={() => den(v)}>{v + 1}</button></li>; })}
            </ol></div>)}
          </div>
        </aside>
      </div>
      <HopHoi mo={phong} tieuDe={`Hình của câu ${i + 1}`} onDong={() => datPhong(false)} chan={<button type="button" className="nut chinh" autoFocus onClick={() => datPhong(false)}>Đóng</button>}>
        {c.hinh && <div className="o-hinh dk-hinh-to"><Hinh h={c.hinh} /></div>}
      </HopHoi>
      {hoi && <HopNho de={`Còn ${thieu} câu chưa làm`} loi="Con muốn làm tiếp hay nộp bài luôn?"
        chinh="Làm tiếp" lamChinh={() => { datHoi(false); den(co.indexOf(false)); }} phu="Nộp luôn" lamPhu={nop} dong={() => datHoi(false)} />}
    </main>
  );
}

/** Đề xáo trộn nên chia phần theo thứ tự câu, không theo chủ đề */
const CAU_MOI_PHAN = 5;

const PhongTo = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.500 15.500L21 21M10.500 8v5M8 10.500h5" /></svg>;

/** Bật hoặc tắt toàn màn hình. Trình duyệt không hỗ trợ (iPhone) thì không hiện nút. */
function ToanManHinh() {
  const [dang, datDang] = useState(() => !!document.fullscreenElement);
  useEffect(() => {
    const doi = () => datDang(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", doi);
    return () => document.removeEventListener("fullscreenchange", doi);
  }, []);
  if (!document.fullscreenEnabled) return null;
  return <button type="button" className="nut dk-rong" onClick={() => { (dang ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => undefined); }}>
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={dang ? "M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" : "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"} /></svg>
    {dang ? "Thu nhỏ màn hình" : "Toàn màn hình"}
  </button>;
}

const Dong = () => <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" /></svg>;

/** Ô trả lời khi làm đề: không bao giờ tô đúng sai. */
function TraLoiDe({ cau, giaTri, doi, nutXong }: { nutXong: string; cau: CauHoi; giaTri: TraLoi | null; doi: (x: TraLoi | null) => void }) {
  // Ô sắp xếp chỉ nhớ các mảnh trong lúc đang mở: quay lại câu đã xếp thì hiện thứ tự cũ, muốn đổi thì xếp lại
  const [daXep, datDaXep] = useState(cau.dang === "sap-xep" && daTraLoi(cau, giaTri));
  if (daXep && Array.isArray(giaTri)) return (
    <div className="dk-da-xep">
      <p>Con đã xếp</p>
      <ol>{giaTri.map((x, i) => <li key={i}><ChuToan>{x}</ChuToan></li>)}</ol>
      <button type="button" className="nut nho" onClick={() => { doi(null); datDaXep(false); }}>Xếp lại</button>
    </div>
  );
  return <CauTraLoi cau={cau} giaTri={giaTri} doi={doi} khoa={false} nutXong={nutXong} />;
}

function KetQuaDe({ de }: { de: De }) {
  const { be, td } = useBe();
  const ket = useMemo(() => chamDe(de), [de]);
  const n = ket.length, dung = ket.filter((k) => k.dung).length, boTrong = ket.filter((k) => !k.co).length;
  const [chiSai, datChiSai] = useState(false);
  const tieuDe = useRef<HTMLHeadingElement>(null);
  useEffect(() => { tieuDe.current?.focus({ preventScroll: true }); }, []);
  const tyLe = dung / n;
  const khen = tyLe === 1 ? "Tuyệt vời! Con làm đúng hết." : tyLe >= 0.8 ? "Giỏi lắm!" : tyLe >= 0.5 ? "Con làm khá tốt rồi." : "Mình cùng xem lại từng câu nhé.";
  // Bài có nhiều câu chưa đúng nhất: việc nên làm tiếp
  const sai = new Map<string, number>();
  ket.forEach((k, i) => { if (!k.dung) sai.set(de.cau[i].maBai, (sai.get(de.cau[i].maBai) ?? 0) + 1); });
  const nen = [...sai].sort((a, b) => b[1] - a[1])[0]?.[0];
  const dauVao = de.loai === "dau-vao", hong = dauVao ? baiHongCuaDe(de) : [];
  const khoa = useKhoaBai();
  const batDau = dauVao ? BAI[hong.find((m) => !khoa(m)) ?? ""] ?? baiNenHoc(de.lop, td, de.mon, undefined, khoa) : null;
  return (
    <main className="trang san co-thanh khung-rong de-kt dk-ket" data-lop={be.lop} data-mon={de.mon}>
      <DauVuon />
      <DaiTieuDe mon={de.mon} lop="gon" refTieuDe={tieuDe} nhan={`Lớp ${de.lop} · ${TEN_MON[de.mon]}`} tieuDe={dauVao ? "Mình biết bắt đầu từ đâu rồi!" : khen} moTa={dauVao ? "Bài kiểm tra đầu vào chỉ để chọn bài hợp với con." : `${tenHienThi(de.loai, de.chuDe)} · ${LOI_NHAC}`}
        hinh={<div className="dk-ban-vui"><ConVat ma={be.conVat} co={150} /></div>} />

      <div className="bo-cot hai">
        <aside className="cot-phai cot-dinh cuon-dep the-khoi gon dk-tong" aria-label="Kết quả của đề">
          <p className="dk-so-diem"><b>{dung}/{n}</b><span>câu đúng</span></p>
          <ul className="dk-dem">
            <li data-kq="dung"><BieuTuong ten="dung" co={22} />{dung} câu đúng</li>
            {n - dung - boTrong > 0 && <li><BieuTuong ten="tim" co={22} />{n - dung - boTrong} câu chưa đúng</li>}
            {boTrong > 0 && <li><span className="dk-trong" aria-hidden="true" />{boTrong} câu bỏ trống</li>}
          </ul>
          {batDau ? <>
            <div className="dv-ket"><h2>Nên bắt đầu từ</h2><p>{batDau.ten}{batDau.lop < de.lop && <small>Bài của lớp {batDau.lop}, ôn lại cho chắc</small>}</p></div>
            <Link className="nut cam" to={`/bai/${batDau.ma}`}>Học bài này</Link>
            {hong.filter((m) => m !== batDau.ma).length > 0 && <details className="dv-con"><summary>{hong.filter((m) => m !== batDau.ma).length} bài học tiếp theo</summary><ol>{hong.filter((m) => m !== batDau.ma).map((m) => <li key={m}><Link to={`/bai/${m}`}>{BAI[m].ten}</Link></li>)}</ol></details>}
            <Link className="nut" to="/vuon">Về vườn</Link>
          </> : <Link className="nut chinh" to={`/de-kiem-tra?mon=${de.mon}`}>Làm đề khác</Link>}
          {!dauVao && nen && !khoa(nen) && <Link className="nut" to={`/bai/${nen}`}>Ôn bài: {BAI[nen]?.ten}</Link>}
        </aside>

        <div className="cot-chinh dk-xem">
      <div className="dk-chua-dau">
        <h2>Chữa từng câu</h2>
        {dung < n && <label className="dk-gat"><input type="checkbox" role="switch" checked={chiSai} onChange={(e) => datChiSai(e.target.checked)} /><span aria-hidden="true" />Chỉ câu chưa đúng</label>}
      </div>
      <ol className="dk-chua">
        {ket.map((k, i) => chiSai && k.dung ? null : (
          <li key={i} className="the-khoi" data-kq={k.dung ? "dung" : "chua"}>
            <header><span className="dk-dau">{k.dung ? <BieuTuong ten="dung" /> : <BieuTuong ten="tim" />}</span><h3>Câu {i + 1}</h3><span>{!k.co ? "Chưa làm" : k.cau.dang === "viet-cau" ? (k.dung ? "Đủ các phần máy kiểm được" : "Chưa đủ phần") : k.dung ? "Đúng" : "Chưa đúng"}</span></header>
            <ChuaCau cau={k.cau} traLoi={k.co ? k.traLoi : null} dung={k.dung} />
          </li>
        ))}
      </ol>
        </div>
      </div>
    </main>
  );
}
