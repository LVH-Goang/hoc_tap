/** Đề kiểm tra tự luyện (C9b): chọn đề, làm bài, nộp rồi mới chữa từng câu. */
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router";
import { CauTraLoi } from "../cau-hoi/CauTraLoi";
import type { CauHoi, TraLoi } from "../kieu";
import { vietDapAn } from "../luyen-tap/cham";
import { baiCuaDe, cacCau, chamDe, congGioDe, daTraLoi, docNhap, dongTraLoi, ghiKetQuaDe, ghiNhap, giayHoc, giuQuyenNop, loaiDeCuaMon, soCauDe, soPhutDe, taoDe, tenDe, MON_CO_DE, type De, type LoaiDe, type MonDe } from "../luyen-tap/de-kiem-tra";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio, TEN_TRANG_THAI, trangThaiBai } from "../luyen-tap/luot";
import { BAI, chuDeCuaLop, monCuaBai } from "../noi-dung";
import { useDocTo } from "../thanh-phan/am-thanh";
import { ChuToan, DeBai } from "../thanh-phan/ChuToan";
import { DauVuon } from "../thanh-phan/DauVuon";
import { Hinh } from "../thanh-phan/Hinh";
import { NhomChon } from "../thanh-phan/NhomChon";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, Cay, ConVat, Sao } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { TEN_MON, trangThaiChuDe } from "./mon";
import "./de-kiem-tra.css";

const LOI_NHAC = "Đề tự luyện, không phải đề chính thức.";

/** Tên đề hiển thị cho bé: đề theo bài dùng tên bài thật, không để mã bài */
const tenHienThi = (loai: LoaiDe, chuDe?: string) => (loai === "bai" ? `Đề bài: ${BAI[chuDe ?? ""]?.ten ?? chuDe}` : tenDe(loai, chuDe));

export function ChonDe() {
  const { be, td } = useBe();
  const chuyen = useNavigate();
  const [mon, datMon] = useState<MonDe>("toan");
  const [tinhGio, datTinhGio] = useState(be.lop >= 3);
  const [do_] = useState(() => docNhap(be.id, be.lop));
  const dangDo = do_ && !do_.daNop ? do_ : null;
  const [cho, datCho] = useState<{ loai: LoaiDe; chuDe?: string } | null>(null);
  const nghi = hetGio(be.phutMoiNgay, td, ngayCua(new Date()));
  const coMon = MON_CO_DE.filter((m) => baiCuaDe(be.lop, m, "nhanh").length);
  const monDung = coMon.includes(mon) ? mon : coMon[0] ?? "toan";
  const loaiCoSan = loaiDeCuaMon(monDung);
  const coBai = new Set(baiCuaDe(be.lop, monDung, "nhanh"));

  // Mỗi lần bấm là một hạt giống mới, nên đề nào cũng là đề mới
  const batDau = (loai: LoaiDe, chuDe?: string) => {
    ghiNhap(be.id, taoDe(be.lop, monDung, loai, Date.now() % 1_000_000_000, tinhGio, chuDe));
    chuyen("/de-kiem-tra/lam");
  };
  const chonDe = (loai: LoaiDe, chuDe?: string) => (dangDo ? datCho({ loai, chuDe }) : batDau(loai, chuDe));
  const moTa = (loai: LoaiDe) => { const n = soCauDe(be.lop, loai); return tinhGio ? `${n} câu · ${soPhutDe(n)} phút` : `${n} câu`; };

  const theDo = dangDo && <section className="dk-the dk-do">
    <div><b>Con đang làm dở: {tenHienThi(dangDo.loai, dangDo.chuDe)}</b><p>{TEN_MON[dangDo.mon]} · đã làm {chamDe(dangDo).filter((k) => k.co).length}/{dangDo.cau.length} câu</p></div>
    <Link className="nut chinh" to="/de-kiem-tra/lam">Làm tiếp</Link>
  </section>;
  const xemLai = do_?.daNop && <Link className="nut dk-xem-lai" to="/de-kiem-tra/lam"><BieuTuong ten="sach" />Xem lại đề vừa nộp</Link>;
  const nhomChuDe = chuDeCuaLop(be.lop, monDung).map((c) => ({ ten: c.ten, bai: c.bai.filter((b) => coBai.has(b.ma)) })).filter((c) => c.bai.length);

  return (
    <main className="trang san co-thanh de-kt" data-lop={be.lop}>
      <DauVuon />
      {nghi ? <>
        {/* Hết giờ học: chỉ được làm nốt đề đã làm dở, không mở đề mới đè lên nó */}
        {dangDo?.traLoi.some((x) => x !== null) ? theDo : <div className="dk-the"><HetGio veVuon /></div>}
        {xemLai}
      </> : <>
        <section className="dk-bia">
          <div className="dk-bia-chu">
            <h1>Đề kiểm tra</h1>
            <p className="dk-nhan">{LOI_NHAC}</p>
          </div>
          <div className="dk-bia-hinh" aria-hidden="true">
            <Cay trangThai="dang-luyen" co={62} /><ConVat ma={be.conVat} co={86} /><Cay trangThai="vung" giong={1} co={78} />
          </div>
        </section>

        {theDo}
        {xemLai}

        <div className="dk-tuy-chon">
          {coMon.length > 1 && <NhomChon nhan="Chọn môn" lop="dk-mon" giaTri={monDung} onChon={datMon} muc={coMon.map((m) => ({ giaTri: m, noiDung: TEN_MON[m] }))} />}
          <label className="dk-gat"><input type="checkbox" role="switch" checked={tinhGio} onChange={(e) => datTinhGio(e.target.checked)} /><span aria-hidden="true" />Tính giờ</label>
        </div>

        <div className="dk-bo-cuc">
          <div className="dk-trai">
            <button type="button" className="nut chinh dk-nhanh" onClick={() => chonDe("nhanh")}>
              <span className="dk-nhanh-hinh" aria-hidden="true"><Cay trangThai="dang-luyen" co={64} /><Cay trangThai="vung" giong={1} co={92} /><Cay trangThai="moi" co={52} /></span>
              <span className="dk-nhanh-chu"><b>{tenDe("nhanh")}</b><span>Trộn các bài môn {TEN_MON[monDung]}</span><small>{moTa("nhanh")} · đề mới mỗi lần</small></span>
              <span className="dk-nhanh-di">Làm ngay<BieuTuong ten="toi" co={26} /></span>
            </button>

            {(loaiCoSan.includes("giua-ki") || loaiCoSan.includes("cuoi-ki")) && <section aria-labelledby="dk-ca" className="dk-nhom">
              <h2 id="dk-ca">Đề giữa kì, cuối kì</h2>
              <div className="dk-lon">
                {(["giua-ki", "cuoi-ki"] as const).filter((l) => loaiCoSan.includes(l)).map((loai) => (
                  <button key={loai} type="button" className="dk-de" data-mau={loai === "giua-ki" ? 2 : 1} onClick={() => chonDe(loai)}>
                    <span className="dk-o">{loai === "giua-ki" ? <Cay trangThai="dang-luyen" co={52} /> : <Cay trangThai="vung" giong={2} co={52} />}</span>
                    <span className="dk-chu"><b>{tenDe(loai)}</b><span>{loai === "giua-ki" ? "Nửa đầu chương trình" : "Cả năm học"}</span><small>{moTa(loai)}</small></span>
                    <BieuTuong ten="toi" co={26} />
                  </button>
                ))}
              </div>
            </section>}
            <p className="dk-moi"><Sao co={22} />Bấm lần nào cũng ra đề mới, câu khác nhau.</p>
          </div>

          <section aria-labelledby="dk-bai" className="dk-phai">
            <h2 id="dk-bai">Đề theo từng bài</h2>
            {nhomChuDe.map((c, i) => (
              <section key={c.ten} className="dk-cd" data-mau={i % 4} aria-labelledby={`dk-cd-${i}`}>
                <header>
                  <span className="dk-hoa"><Cay trangThai={trangThaiChuDe(td, c.bai)} giong={i % 3} co={38} /></span>
                  <h3 id={`dk-cd-${i}`}>{c.ten}</h3>
                  {loaiCoSan.includes("chu-de") && <button type="button" className="dk-ca-cd" aria-label={`Đề cả chủ đề ${c.ten}, ${moTa("chu-de")}`} onClick={() => chonDe("chu-de", c.ten)}>Đề cả chủ đề<small>{moTa("chu-de")}</small></button>}
                </header>
                <ul className="dk-bai-luoi">
                  {c.bai.map((b, k) => { const tt = trangThaiBai(td, b.ma); return (
                    <li key={b.ma}>
                      <button type="button" className="dk-bai" onClick={() => chonDe("bai", b.ma)}>
                        <span className="dk-o"><Cay trangThai={tt} giong={k % 3} co={34} /></span>
                        <span className="dk-chu">{tt !== "moi" && <em className="dk-da" data-tt={tt}>{TEN_TRANG_THAI[tt]}</em>}<b>{b.ten}</b><span>Làm đề bài này</span></span>
                      </button>
                    </li>
                  ); })}
                </ul>
              </section>
            ))}
          </section>
        </div>
      </>}
      {cho && <HopHoi de="Bỏ đề đang làm dở?" loi="Đề mới sẽ thay đề cũ, các câu con đã chọn sẽ mất."
        chinh="Giữ đề cũ" lamChinh={() => datCho(null)} phu="Làm đề mới" lamPhu={() => batDau(cho.loai, cho.chuDe)} dong={() => datCho(null)} />}
    </main>
  );
}

function HopHoi({ de, loi, chinh, lamChinh, phu, lamPhu, dong }: { de: string; loi: string; chinh: string; lamChinh: () => void; phu: string; lamPhu: () => void; dong: () => void }) {
  const hop = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!hop.current?.open) hop.current?.showModal(); }, []);
  // Đóng hộp trước: trình duyệt trả focus về nút đã mở hộp, sau đó việc được chọn mới chuyển focus đi chỗ khác
  const roi = (viec: () => void) => () => { hop.current?.close(); viec(); };
  return (
    <dialog ref={hop} className="dk-hop cuon-dep" aria-labelledby="dk-hoi" onCancel={(e) => { e.preventDefault(); roi(dong)(); }}>
      <h2 id="dk-hoi">{de}</h2>
      <p>{loi}</p>
      <button type="button" className="nut chinh" autoFocus onClick={roi(lamChinh)}>{chinh}</button>
      <button type="button" className="nut phu" onClick={roi(lamPhu)}>{phu}</button>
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
    return <main className="trang san co-thanh de-kt" data-lop={be.lop}><DauVuon /><div className="dk-the"><HetGio veVuon /></div></main>;
  return <MotDe key={dau.id} dau={dau} />;
}

const giayVietRa = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function MotDe({ dau }: { dau: De }) {
  const { be, capNhat, ghiTraLoi } = useBe();
  const [de, datDe] = useState(dau);
  const [hoi, datHoi] = useState(false);
  const [daBaoHetGio, datDaBao] = useState(false);
  const daNop = useRef(dau.daNop);
  const tieuDe = useRef<HTMLHeadingElement>(null), daySo = useRef<HTMLOListElement>(null);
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
    const day = daySo.current, o = day?.children[de.viTri] as HTMLElement | undefined;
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
  const den = (k: number) => { congGio.current(); datDe((d) => ({ ...d, viTri: k })); datLanChuyen((x) => x + 1); scrollTo(0, 0); };
  const doi = (x: TraLoi | null) => datDe((d) => ({ ...d, traLoi: d.traLoi.map((cu, k) => (k === d.viTri ? x : cu)) }));
  const nop = () => {
    if (daNop.current) return;
    daNop.current = true;
    const xong = { ...de, daNop: true }, luc = new Date();
    ghiNhap(be.id, xong); // ghi trước: tải lại ngay lúc này cũng không chấm hai lần
    if (giuQuyenNop(xong.id)) {
      capNhat((td) => ghiKetQuaDe(td, xong, luc));
      for (const d of dongTraLoi(xong, luc)) ghiTraLoi(d);
    }
    datHoi(false); datDe(xong); scrollTo(0, 0);
  };

  const hoiNop = () => (thieu ? datHoi(true) : nop());

  if (de.daNop) return <KetQuaDe de={de} />;
  const cuoi = i === n - 1, mon = monCuaBai(c.maBai), het = de.tinhGio && con <= 0;
  const docCau = () => doc?.([mon === "toan" ? c.de : c.de.replace(/…/g, " chỗ trống "), ...(c.dang === "noi" ? [...c.veTrai, ...c.luaChon] : c.dang === "chon" || c.dang === "sap-xep" ? c.luaChon : [])].join(". "));
  return (
    <main className="trang san co-thanh de-kt dk-dang-lam lam-bai" data-lop={be.lop} data-mon={mon}>
      <DauVuon />
      <section className="dk-bang">
        <div className="dk-bang-dau">
          <div><h1>{tenHienThi(de.loai, de.chuDe)}</h1><p>{TEN_MON[de.mon]} · {LOI_NHAC}</p></div>
          {de.tinhGio
            ? <button type="button" className="dk-gio" data-het={het || undefined} aria-label={`Còn ${giayVietRa(Math.max(con, 0))}. Bấm để tắt tính giờ`} onClick={() => datDe((d) => ({ ...d, tinhGio: false }))}>
              <Dong /><b>{giayVietRa(Math.max(con, 0))}</b><span>Tắt giờ</span></button>
            : <button type="button" className="dk-gio tat" onClick={() => datDe((d) => ({ ...d, tinhGio: true }))}><Dong /><span>Bật giờ</span></button>}
        </div>
        <ol ref={daySo} className="dk-so cuon-dep" aria-label={`Đã làm ${soCo} trên ${n} câu`}>
          {cau.map((_, k) => <li key={k}><button type="button" data-co={co[k] || undefined} aria-current={k === i ? "step" : undefined} aria-label={`Câu ${k + 1}, ${co[k] ? "đã làm" : "chưa làm"}`} onClick={() => den(k)}>{k + 1}</button></li>)}
        </ol>
      </section>

      {het && !daBaoHetGio && <div className="dk-the dk-het" role="status">
        <b>Hết giờ rồi!</b><p>Con nộp bài, hoặc làm tiếp mà không tính giờ.</p>
        <div><button type="button" className="nut chinh nho" onClick={hoiNop}>Nộp bài</button><button type="button" className="nut nho" onClick={() => { datDaBao(true); datDe((d) => ({ ...d, tinhGio: false })); datLanChuyen((x) => x + 1); }}>Làm tiếp</button></div>
      </div>}

      <form className={`khung-bai dk-khung${c.baiDoc ? " co-doc" : c.hinh ? " co-hinh" : ""}`} onSubmit={(e) => { e.preventDefault(); if (!cuoi) den(i + 1); }}>
        {c.baiDoc && <section className="bai-doc" aria-label="Bài đọc">
          <header><h2>{c.baiDoc.tieuDe}</h2>{doc && <button type="button" className="nut-tron" aria-label="Đọc to bài đọc" onClick={() => doc(`${c.baiDoc!.tieuDe}.\n${c.baiDoc!.chu}`)}><BieuTuong ten="loa" /></button>}</header>
          <div className="chu-doc" tabIndex={0} role="region" aria-label={c.baiDoc.tieuDe}>{c.baiDoc.chu}{c.hinh && <Hinh h={c.hinh} />}</div>
        </section>}
        <div className="de-bai">
          <div className="dk-hang"><p className="so-cau">Câu {i + 1} trên {n}</p>{doc && <button type="button" className="nut-tron" aria-label="Đọc to" onClick={docCau}><BieuTuong ten="loa" /></button>}</div>
          <h2 ref={tieuDe} tabIndex={-1}><DeBai de={c.de} chu={mon !== "toan"} /></h2>
        </div>
        {c.hinh && !c.baiDoc && <div className="o-hinh"><Hinh h={c.hinh} /></div>}
        <div className="vung-tra-loi"><TraLoiDe key={`${i}`} cau={c} giaTri={de.traLoi[i]} doi={doi} /></div>
      </form>

      <footer className="dk-chan">
        <button type="button" className="nut dk-lui" disabled={i === 0} onClick={() => den(i - 1)}><BieuTuong ten="lui" />Trước</button>
        {!cuoi && <button type="button" className="nut dk-nop" onClick={hoiNop}>Nộp bài</button>}
        {cuoi ? <button key="nop" type="button" className="nut chinh" onClick={hoiNop}>Nộp bài</button>
          : <button key="toi" type="button" className="nut chinh" onClick={() => den(i + 1)}>Câu sau<BieuTuong ten="toi" /></button>}
      </footer>
      {hoi && <HopHoi de={`Còn ${thieu} câu chưa làm`} loi="Con muốn làm tiếp hay nộp bài luôn?"
        chinh="Làm tiếp" lamChinh={() => { datHoi(false); den(co.indexOf(false)); }} phu="Nộp luôn" lamPhu={nop} dong={() => datHoi(false)} />}
    </main>
  );
}

const Dong = () => <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l3 2M9 2h6" /></svg>;

/** Ô trả lời khi làm đề: không bao giờ tô đúng sai. */
function TraLoiDe({ cau, giaTri, doi }: { cau: CauHoi; giaTri: TraLoi | null; doi: (x: TraLoi | null) => void }) {
  // Ô sắp xếp chỉ nhớ các mảnh trong lúc đang mở: quay lại câu đã xếp thì hiện thứ tự cũ, muốn đổi thì xếp lại
  const [daXep, datDaXep] = useState(cau.dang === "sap-xep" && daTraLoi(cau, giaTri));
  if (daXep && Array.isArray(giaTri)) return (
    <div className="dk-da-xep">
      <p>Con đã xếp</p>
      <ol>{giaTri.map((x, i) => <li key={i}><ChuToan>{x}</ChuToan></li>)}</ol>
      <button type="button" className="nut nho" onClick={() => { doi(null); datDaXep(false); }}>Xếp lại</button>
    </div>
  );
  return <CauTraLoi cau={cau} giaTri={giaTri} doi={doi} khoa={false} />;
}

const vietTraLoi = (c: CauHoi, x: TraLoi): string => {
  if (typeof x === "boolean") return x ? "Đúng" : "Sai";
  if (Array.isArray(x)) return c.dang === "noi" ? c.veTrai.map((v, i) => `${v} → ${x[i]}`).join("\n") : x.join("; ");
  if (typeof x === "object") return x.phut ? `${x.gio} giờ ${x.phut} phút` : `${x.gio} giờ`;
  const s = c.dang === "dien-so" && c.kieuSo === "phan-so" ? `{${x}}` : x;
  return c.dang === "dien-so" && c.donVi ? `${s}${c.donVi === "%" ? "" : " "}${c.donVi}` : s;
};

function KetQuaDe({ de }: { de: De }) {
  const { be } = useBe();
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
  return (
    <main className="trang san co-thanh de-kt dk-ket" data-lop={be.lop} data-mon={de.mon}>
      <DauVuon />
      <section className="dk-diem">
        <div className="dk-vuon-hoa" aria-hidden="true"><Cay trangThai={tyLe >= 0.5 ? "vung" : "dang-luyen"} co={84} /><ConVat ma={be.conVat} co={96} /><Cay trangThai={tyLe >= 0.8 ? "vung" : "dang-luyen"} giong={2} co={84} /></div>
        <p className="dk-so-diem"><Sao co={40} /><b>{dung}/{n}</b><Sao co={40} /></p>
        <h1 ref={tieuDe} tabIndex={-1}>{khen}</h1>
        <p>{tenHienThi(de.loai, de.chuDe)} · {TEN_MON[de.mon]}{boTrong ? ` · ${boTrong} câu bỏ trống` : ""}</p>
        <p className="dk-nhan">{LOI_NHAC}</p>
        <div className="dk-tiep">
          <Link className="nut chinh" to="/de-kiem-tra">Làm đề khác</Link>
          {nen && <Link className="nut" to={`/bai/${nen}`}>Ôn bài: {BAI[nen]?.ten}</Link>}
        </div>
      </section>

      <div className="dk-chua-dau">
        <h2>Chữa từng câu</h2>
        {dung < n && <label className="dk-gat"><input type="checkbox" role="switch" checked={chiSai} onChange={(e) => datChiSai(e.target.checked)} /><span aria-hidden="true" />Chỉ câu chưa đúng</label>}
      </div>
      <ol className="dk-chua">
        {ket.map((k, i) => chiSai && k.dung ? null : (
          <li key={i} data-kq={k.dung ? "dung" : "chua"}>
            <header><span className="dk-dau">{k.dung ? <BieuTuong ten="dung" /> : <BieuTuong ten="tim" />}</span><h3>Câu {i + 1}</h3><span>{k.dung ? "Đúng" : k.co ? "Chưa đúng" : "Chưa làm"}</span></header>
            {k.cau.baiDoc && <details><summary>Bài đọc: {k.cau.baiDoc.tieuDe}</summary><p className="dk-doc">{k.cau.baiDoc.chu}</p></details>}
            <p className="dk-de-cau"><DeBai de={k.cau.de} chu={de.mon !== "toan"} /></p>
            {k.cau.hinh && <div className="o-hinh"><Hinh h={k.cau.hinh} /></div>}
            {(k.cau.dang === "chon") && <p className="dk-chon">Các lựa chọn: {k.cau.luaChon.map((x, j) => <span key={j}><ChuToan>{x}</ChuToan></span>)}</p>}
            <dl>
              <div><dt>Con trả lời</dt><dd>{k.co ? <ChuToan>{vietTraLoi(k.cau, k.traLoi!)}</ChuToan> : "Để trống"}</dd></div>
              {!k.dung && <div className="dk-dung"><dt>Đáp án</dt><dd><ChuToan>{vietDapAn(k.cau)}</ChuToan></dd></div>}
            </dl>
            <details><summary>Cách làm</summary><ol className="dk-buoc">{k.cau.giaiThich.map((g, j) => <li key={j}><ChuToan>{g}</ChuToan></li>)}</ol></details>
          </li>
        ))}
      </ol>
    </main>
  );
}
