/**
 * Đề do chủ dự án nhập, phần của bé: danh sách đề đúng lớp và làm đề (làm lần lượt, nộp rồi mới chữa).
 * Đề này chỉ để làm thử: không ghi sao, ôn tập hay số câu; chỉ cộng giờ học để giới hạn phút mỗi ngày vẫn đúng.
 * Bài làm dở giữ trong sessionStorage của tab: rời màn hay tải lại không mất, nộp rồi thì xoá.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { CauTraLoi } from "../cau-hoi/CauTraLoi";
import type { Lop, TraLoi } from "../kieu";
import type { DeDaLuu } from "../luu-tru/de-nhap";
import { dichVuDeNhap } from "../luu-tru/de-nhap-supabase";
import { cham } from "../luyen-tap/cham";
import { congGioDe, daTraLoi, giayHoc, type De } from "../luyen-tap/de-kiem-tra";
import type { DeNhap } from "../luyen-tap/de-nhap";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio } from "../luyen-tap/luot";
import { monCuaBai } from "../noi-dung";
import { useTaiKhoan } from "../tai-khoan";
import { useDocTo } from "../thanh-phan/am-thanh";
import { BaiDoc } from "../thanh-phan/BaiDoc";
import { DeBai } from "../thanh-phan/ChuToan";
import { ChuaCau } from "../thanh-phan/ChuaCau";
import { DaiTieuDe, HinhMon } from "../thanh-phan/DaiTieuDe";
import { DauHoc } from "../thanh-phan/DauHoc";
import { DauVuon } from "../thanh-phan/DauVuon";
import { HopHoi } from "../thanh-phan/PhuHuynh";
import { DangTai, HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, ConVat } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { TEN_MON } from "./mon";
import "./hoc.css";
import "./de-kiem-tra.css";

interface BaiDangLam { traLoi: (TraLoi | null)[]; viTri: number; giay: number[]; daCong: number; daNop: boolean }
const khoaLam = (beId: string, id: string) => `de-nhap-lam:${beId}:${id}`;
function docLam(khoa: string): BaiDangLam | null {
  try {
    const x = JSON.parse(sessionStorage.getItem(khoa) ?? "null") as BaiDangLam | null;
    return x && Array.isArray(x.traLoi) && Array.isArray(x.giay) ? x : null;
  } catch { return null; }
}
/** Nộp rồi thì xoá; tab không cho ghi thì vẫn làm bài được, chỉ là tải lại sẽ mất */
function ghiLam(khoa: string, lam: BaiDangLam) {
  try { if (lam.daNop) sessionStorage.removeItem(khoa); else sessionStorage.setItem(khoa, JSON.stringify(lam)); } catch { /* bỏ qua */ }
}

/** Đợi phiên tài khoản đọc xong rồi mới hỏi; phiên đổi thì hỏi lại. Chưa đăng nhập thì dịch vụ tự trả [] mà không gọi mạng. */
function useDeNhap(lop: Lop) {
  const { phien, san } = useTaiKhoan();
  const [ds, datDs] = useState<DeDaLuu[] | null>(null), [loi, datLoi] = useState(false), [lan, datLan] = useState(0);
  const ai = phien?.id;
  useEffect(() => {
    if (!san) return;
    let con = true;
    datDs(null); datLoi(false);
    if (!dichVuDeNhap) { datDs([]); return; }
    dichVuDeNhap.danhSach(lop).then((x) => { if (con) datDs(x); }, () => { if (con) datLoi(true); });
    return () => { con = false; };
  }, [lop, san, ai, lan]);
  return { ds, loi, taiLai: useCallback(() => datLan((x) => x + 1), []) };
}

/** Lối vào ở màn Đề kiểm tra: chỉ hiện khi có đề; đang tải hay lỗi thì không hiện gì */
export function LoiVaoDeNhap({ lop }: { lop: Lop }) {
  const { ds } = useDeNhap(lop);
  if (!ds?.length) return null;
  return <Link className="the-khoi dk-nhap-vao" to="/de-kiem-tra/de-nhap">
    <span><b>Đề thêm cho lớp {lop}</b><small>{ds.length} đề đang chờ con</small></span><BieuTuong ten="toi" co={24} />
  </Link>;
}

export function DanhSachDeNhap() {
  const { be } = useBe();
  const chuyen = useNavigate();
  const { ds, loi, taiLai } = useDeNhap(be.lop);
  return (
    <main className="trang san co-thanh khung-rong de-kt" data-lop={be.lop}>
      <DauVuon />
      <DaiTieuDe lop="gon" nhan={`Lớp ${be.lop}`} tieuDe="Đề thêm" moTa="Làm xong, con nộp bài rồi xem lại từng câu." hinh={<div className="dk-ban-vui"><ConVat ma={be.conVat} co={150} /></div>} />
      {loi ? <div className="the-khoi dk-nhap-bao" role="alert"><p>Chưa mở được danh sách đề.</p><button type="button" className="nut chinh" onClick={taiLai}>Thử lại</button></div>
        : !ds ? <DangTai />
        : !ds.length ? <div className="the-khoi dk-nhap-bao"><p>Chưa có đề nào cho lớp {be.lop}.</p></div>
        : <section className="the-khoi dv-chon" aria-labelledby="dn-chon">
          <h2 id="dn-chon">Chọn đề</h2>
          <ul>{ds.map((d) => <li key={d.id} data-mon={d.mon}><button type="button" onClick={() => chuyen(`/de-kiem-tra/de-nhap/${d.id}`)}>
            <span className="dv-hinh"><HinhMon mon={d.mon} /></span><span><b>{d.ten}</b><small>{TEN_MON[d.mon]} · {d.soCau} câu</small></span><BieuTuong ten="toi" co={24} />
          </button></li>)}</ul>
        </section>}
      <Link className="nut dk-xem-lai" to="/de-kiem-tra"><BieuTuong ten="lui" />Đề kiểm tra</Link>
    </main>
  );
}

export function LamDeNhap() {
  const { id = "" } = useParams();
  const { be, td } = useBe();
  const { phien, san } = useTaiKhoan();
  const [de, datDe] = useState<DeNhap | "mat" | "loi" | null>(null), [lan, datLan] = useState(0);
  // Hết giờ học thì không mở đề mới; đề đã làm dở vẫn được làm nốt, như Đề kiểm tra
  const [nghi] = useState(() => hetGio(be.phutMoiNgay, td, ngayCua(new Date())) && !docLam(khoaLam(be.id, id))?.traLoi.some((x) => x !== null));
  const ai = phien?.id;
  useEffect(() => {
    if (!san || nghi) return;
    let con = true;
    datDe(null);
    if (!dichVuDeNhap) { datDe("mat"); return; }
    dichVuDeNhap.layDe(id).then((x) => { if (con) datDe(x && x.lop === be.lop ? x : "mat"); }, () => { if (con) datDe("loi"); });
    return () => { con = false; };
  }, [id, san, ai, lan, nghi, be.lop]);

  if (!nghi && de && typeof de === "object") return <MotDeNhap key={id} id={id} de={de} />;
  return (
    <main className="trang san co-thanh khung-rong de-kt" data-lop={be.lop}>
      <DauVuon />
      {nghi ? <div className="the-khoi"><HetGio veVuon /></div>
        : de === null ? <DangTai />
        : <div className="the-khoi dk-nhap-bao" role="alert">
          <p>{de === "mat" ? "Đề này không còn nữa." : "Chưa mở được đề. Con thử lại nhé."}</p>
          {de === "loi" && <button type="button" className="nut chinh" onClick={() => datLan(lan + 1)}>Thử lại</button>}
          <Link className={de === "mat" ? "nut chinh" : "nut"} to="/de-kiem-tra/de-nhap">Chọn đề khác</Link>
        </div>}
    </main>
  );
}

function MotDeNhap({ id, de }: { id: string; de: DeNhap }) {
  const { be, td, capNhat } = useBe();
  const n = de.cau.length, khoa = khoaLam(be.id, id);
  const moi = (): BaiDangLam => ({ traLoi: de.cau.map(() => null), viTri: 0, giay: de.cau.map(() => 0), daCong: 0, daNop: false });
  const [lam, datLam] = useState<BaiDangLam>(() => { const x = docLam(khoa); return x && x.traLoi.length === n && x.giay.length === n && x.viTri >= 0 && x.viTri < n ? x : moi(); });
  const { traLoi, viTri: i, daNop } = lam;
  const [hoi, datHoi] = useState(false), [lanChuyen, datLanChuyen] = useState(0);
  const tieuDe = useRef<HTMLHeadingElement>(null), khu = useRef<HTMLDivElement>(null), daySo = useRef<HTMLDivElement>(null);
  useEffect(() => { ghiLam(khoa, lam); }, [khoa, lam]);
  // Cộng giờ làm vào giới hạn phút kể cả khi chưa nộp: lúc đổi câu, ẩn thẻ, rời màn hay nộp
  const congGio = useRef(() => {});
  useEffect(() => {
    congGio.current = () => {
      const bai = { giay: lam.giay, daCong: lam.daCong } as De, s = giayHoc(bai);
      if (lam.daNop || s <= lam.daCong) return;
      capNhat((t) => (t.beId === be.id ? congGioDe(t, bai) : t));
      ghiLam(khoa, { ...lam, daCong: s });
      lam.daCong = s; // gọi lại trước khi vẽ lại cũng không cộng hai lần
      datLam((x) => ({ ...x, daCong: s }));
    };
  });
  useEffect(() => {
    const an = () => { if (document.hidden) congGio.current(); };
    document.addEventListener("visibilitychange", an);
    return () => { document.removeEventListener("visibilitychange", an); congGio.current(); };
  }, []);
  // Đếm giây theo câu đang mở, không tính lúc chuyển sang tab khác
  useEffect(() => {
    if (daNop) return;
    const h = setInterval(() => { if (!document.hidden) datLam((x) => (x.daNop ? x : { ...x, giay: x.giay.map((g, k) => (k === x.viTri ? g + 0.5 : g)) })); }, 500);
    return () => clearInterval(h);
  }, [daNop]);
  const c = de.cau[i], doc = useDocTo(c.maBai);
  const co = de.cau.map((x, k) => daTraLoi(x, traLoi[k]));
  const soCo = co.filter(Boolean).length, thieu = n - soCo, cuoi = i === n - 1;
  useEffect(() => { if (lanChuyen) tieuDe.current?.focus({ preventScroll: true }); }, [lanChuyen]);
  // Hàng số vuốt ngang trên điện thoại: giữ câu đang làm ở giữa
  useEffect(() => {
    const day = daySo.current, o = day?.querySelector<HTMLElement>("[aria-current]");
    if (day && o) day.scrollLeft += o.getBoundingClientRect().left - day.getBoundingClientRect().left - (day.clientWidth - o.clientWidth) / 2;
  }, [i]);
  const den = (k: number) => { congGio.current(); datLam((x) => ({ ...x, viTri: k })); datLanChuyen((x) => x + 1); khu.current?.scrollIntoView({ block: "start", behavior: "instant" }); };
  const nop = () => { congGio.current(); datHoi(false); datLam((x) => ({ ...x, daNop: true })); scrollTo(0, 0); };
  const hoiNop = () => (thieu ? datHoi(true) : nop());
  const lamLai = hetGio(be.phutMoiNgay, td, ngayCua(new Date())) ? undefined : () => { datLam(moi()); scrollTo(0, 0); };

  if (daNop) return <KetQua de={de} traLoi={traLoi} lamLai={lamLai} />;
  const mon = monCuaBai(c.maBai);
  const docCau = () => doc?.([mon === "toan" ? c.de : c.de.replace(/…|_{2,}/g, " chỗ trống "), ...(c.dang === "chon" ? c.luaChon : [])].join(". "));
  return (
    <main className="trang san co-thanh khung-rong de-kt dk-dang-lam lam-bai" data-lop={be.lop} data-mon={mon}>
      <DauHoc nhanThoat="Nghỉ, về vườn" mon={TEN_MON[de.mon]} ten={de.ten} />
      <DauVuon />
      <DaiTieuDe mon={de.mon} lop="gon" nhan={`Lớp ${de.lop} · ${TEN_MON[de.mon]}`} tieuDe={de.ten} moTa={`${n} câu · không tính giờ`} />
      <div className="bo-cot hai dk-khu" ref={khu}>
        <div className="cot-chinh dk-giua">
          {c.baiDoc && <BaiDoc lop="the-khoi dk-bai-doc" bai={c.baiDoc} hinh={c.hinh} doc={doc} />}
          <form className="the-khoi dk-cau" onSubmit={(e) => { e.preventDefault(); if (!cuoi) den(i + 1); }}>
            <div className="de-bai">
              <div className="dk-hang"><p className="dk-cau-so">Câu {i + 1} trên {n}</p>{doc && <button type="button" className="nut-tron" aria-label="Đọc to" onClick={docCau}><BieuTuong ten="loa" /></button>}</div>
              <h2 ref={tieuDe} tabIndex={-1}><DeBai de={c.de} chu={mon !== "toan"} /></h2>
            </div>
            <div className="vung-tra-loi"><CauTraLoi key={i} cau={c} giaTri={traLoi[i]} doi={(x) => datLam((l) => ({ ...l, traLoi: l.traLoi.map((cu, k) => (k === i ? x : cu)) }))} khoa={false} nutXong={cuoi ? "Nộp bài" : "Câu sau"} /></div>
            <footer className="dk-chan">
              <button type="button" className="nut dk-lui" disabled={i === 0} onClick={() => den(i - 1)}><BieuTuong ten="lui" />Trước</button>
              <button type="button" className={cuoi || !thieu ? "nut chinh dk-nop-hep" : "nut dk-nop-hep"} onClick={hoiNop}>Nộp bài</button>
              {!cuoi ? <button key="toi" type="button" className={thieu ? "nut chinh" : "nut"} onClick={() => den(i + 1)}>Câu sau<BieuTuong ten="toi" /></button>
                : thieu ? <button key="thieu" type="button" className="nut dk-rong" onClick={() => den(co.indexOf(false))}>Đến câu chưa làm</button>
                  : <p className="dk-rong">Con đã làm hết các câu.</p>}
            </footer>
          </form>
        </div>
        <aside className="cot-phai cot-dinh cuon-dep the-khoi gon dk-phong" aria-label="Các câu của đề">
          <div className="dk-dau-so dk-rong dn-dau-so"><h3>Các câu</h3><p>Đã làm {soCo}/{n}</p></div>
          <div ref={daySo} className="dk-so cuon-dep" role="group" aria-label={`Đã làm ${soCo} trên ${n} câu`}>
            <ol className="ds-so">{de.cau.map((_, v) => <li key={v}><button type="button" className="o-so" data-co={co[v] || undefined} aria-current={v === i ? "step" : undefined} aria-label={`Câu ${v + 1}, ${co[v] ? "đã làm" : "chưa làm"}`} onClick={() => den(v)}>{v + 1}</button></li>)}</ol>
          </div>
          <button type="button" className={`nut dk-rong${thieu ? "" : " chinh"}`} onClick={hoiNop}>Nộp bài</button>
        </aside>
      </div>
      <HopHoi mo={hoi} tieuDe={`Còn ${thieu} câu chưa làm`} onDong={() => datHoi(false)} chan={<>
        <button type="button" className="nut chinh" autoFocus onClick={() => { datHoi(false); den(co.indexOf(false)); }}>Làm tiếp</button>
        <button type="button" className="nut" onClick={nop}>Nộp luôn</button>
      </>}>
        <p>Con muốn làm tiếp hay nộp bài luôn?</p>
      </HopHoi>
    </main>
  );
}

function KetQua({ de, traLoi, lamLai }: { de: DeNhap; traLoi: (TraLoi | null)[]; lamLai?: () => void }) {
  const { be } = useBe();
  const ket = de.cau.map((cau, i) => { const x = traLoi[i], co = daTraLoi(cau, x); return { cau, x, co, dung: co && cham(cau, x) }; });
  const n = ket.length, dung = ket.filter((k) => k.dung).length, boTrong = ket.filter((k) => !k.co).length;
  const tieuDe = useRef<HTMLHeadingElement>(null);
  useEffect(() => { tieuDe.current?.focus({ preventScroll: true }); }, []);
  const tyLe = dung / n;
  const khen = tyLe === 1 ? "Tuyệt vời! Con làm đúng hết." : tyLe >= 0.8 ? "Giỏi lắm!" : tyLe >= 0.5 ? "Con làm khá tốt rồi." : "Mình cùng xem lại từng câu nhé.";
  return (
    <main className="trang san co-thanh khung-rong de-kt dk-ket" data-lop={be.lop} data-mon={de.mon}>
      <DauVuon />
      <DaiTieuDe mon={de.mon} lop="gon" refTieuDe={tieuDe} nhan={`Lớp ${de.lop} · ${TEN_MON[de.mon]}`} tieuDe={khen} moTa={de.ten} hinh={<div className="dk-ban-vui"><ConVat ma={be.conVat} co={150} /></div>} />
      <div className="bo-cot hai">
        <aside className="cot-phai cot-dinh cuon-dep the-khoi gon dk-tong" aria-label="Kết quả của đề">
          <p className="dk-so-diem"><b>{dung}/{n}</b><span>câu đúng</span></p>
          <ul className="dk-dem">
            <li data-kq="dung"><BieuTuong ten="dung" co={22} />{dung} câu đúng</li>
            {n - dung - boTrong > 0 && <li><BieuTuong ten="tim" co={22} />{n - dung - boTrong} câu chưa đúng</li>}
            {boTrong > 0 && <li><span className="dk-trong" aria-hidden="true" />{boTrong} câu bỏ trống</li>}
          </ul>
          <Link className="nut chinh" to="/de-kiem-tra/de-nhap">Làm đề khác</Link>
          {lamLai && <button type="button" className="nut" onClick={lamLai}>Làm lại đề này</button>}
        </aside>
        <div className="cot-chinh dk-xem">
          <div className="dk-chua-dau"><h2>Chữa từng câu</h2></div>
          <ol className="dk-chua">{ket.map((k, i) => (
            <li key={i} className="the-khoi" data-kq={k.dung ? "dung" : "chua"}>
              <header><span className="dk-dau"><BieuTuong ten={k.dung ? "dung" : "tim"} /></span><h3>Câu {i + 1}</h3><span>{!k.co ? "Chưa làm" : k.cau.dang === "viet-cau" ? (k.dung ? "Đủ các phần máy kiểm được" : "Chưa đủ phần") : k.dung ? "Đúng" : "Chưa đúng"}</span></header>
              <ChuaCau cau={k.cau} traLoi={k.co ? k.x : null} dung={k.dung} />
            </li>
          ))}</ol>
        </div>
      </div>
    </main>
  );
}
