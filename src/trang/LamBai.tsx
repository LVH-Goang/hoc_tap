import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { CauTraLoi, DapAnTranh, daDu } from "../cau-hoi/CauTraLoi";
import type { CauHoi, TraLoi } from "../kieu";
import { gioUtc, type Luot } from "../luu-tru/kieu-luu";
import { cham, goiY, nhacVietHoa, vietDapAn } from "../luyen-tap/cham";
import { ngayCua } from "../luyen-tap/lich-on";
import { congGio, dungCau, ghiTraLoi, hatCauTuongTu, hetGio, lapLuotHoc, luotHopLe, moLuot, sangCau } from "../luyen-tap/luot";
import { NGUON } from "../luyen-tap/nguon";
import { BAI, monCuaBai } from "../noi-dung";
import { chiTiengViet, tiengDung, useDocTo, useGiong } from "../thanh-phan/am-thanh";
import { ChuToan, DeBai } from "../thanh-phan/ChuToan";
import { Hinh } from "../thanh-phan/Hinh";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, Cay, DenGoiY } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { CapNutNghe } from "./BaiTiengAnh";
import { nhoMon } from "./mon";
import "./tieng-anh.css";

export function LamBai() { const { ma = "" } = useParams(); return <LamMotBai key={ma} ma={ma} />; }

function LamMotBai({ ma }: { ma: string }) {
  const { be, td, capNhat } = useBe();
  const bai = Object.hasOwn(BAI, ma) ? BAI[ma] : undefined; // #/bai/constructor không phải bài
  const luot = td.luot?.maBai === ma && luotHopLe(td.luot) ? td.luot : null;
  const [xong, datXong] = useState(false);
  // Bài Tiếng Anh: đợi danh sách giọng về rồi mới lập lượt; máy không có giọng thì lượt mới không có câu nghe
  const laAnh = ma.startsWith("A"), { trangThai: giong } = useGiong();
  const doiGiong = laAnh && giong === "cho";
  const nghi = hetGio(be.phutMoiNgay, td, ngayCua(new Date()));
  // Câu đang làm dở thì cho làm xong rồi mới nhắc nghỉ
  const dangDoCau = !!luot && luot.ketQua.length > luot.viTri;
  const dung = nghi && !dangDoCau;
  useEffect(() => {
    if (bai && NGUON[ma] && !luot && !xong && !dung && !doiGiong) capNhat((t) => moLuot(t, ma, be.lop, Date.now() % 1_000_000_000, new Date(), laAnh && giong === "khong"));
  }, [bai, luot, xong, dung, ma, be.lop, capNhat, doiGiong, laAnh, giong]);
  const danhSach = "/vuon";
  if (!bai) return <Navigate to={danhSach} replace />;
  nhoMon(be.id, monCuaBai(ma));
  if (!NGUON[ma]) return <Navigate to={`/bai/${ma}`} replace />;
  if (xong) return <Navigate to="/ket-qua" replace />;
  if (dung) return <main className="trang giua" data-lop={be.lop}><HetGio veVuon /></main>;
  if (!luot) return doiGiong ? <main className="trang giua" data-lop={be.lop} aria-busy="true"><Cay trangThai="dang-luyen" co={96} /><p role="status">Đang chuẩn bị giọng đọc…</p></main> : null;
  return <MotCau key={`${luot.id}-${luot.viTri}-${luot.hatTuongTu}`} luot={luot} xongLuot={() => datXong(true)} />;
}

type Pha = "lam" | "goi-y" | "dung" | "giai-thich";

/** Đếm giây bé nhìn câu hỏi, không tính lúc chuyển sang tab khác hay tắt màn hình */
function useDongHoBam() {
  const r = useRef({ tong: 0, tu: 0 });
  useEffect(() => {
    r.current = { tong: 0, tu: performance.now() };
    const f = () => { const o = r.current; if (document.hidden) { if (o.tu) o.tong += performance.now() - o.tu; o.tu = 0; } else o.tu = performance.now(); };
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);
  return () => (r.current.tong + (r.current.tu ? performance.now() - r.current.tu : 0)) / 1000;
}

function MotCau({ luot, xongLuot }: { luot: Luot; xongLuot: () => void }) {
  const { be, capNhat, ghiTraLoi: luuTraLoi, ghiLuotHoc } = useBe();
  const c = luot.cau[luot.viTri], laTuongTu = luot.hatTuongTu !== null;
  // Theo bài của CÂU, vì câu ôn có thể thuộc bài khác bài đang làm
  const doc = useDocTo(c.maBai);
  const giay = useDongHoBam();
  const cau: CauHoi = useMemo(() => dungCau(laTuongTu ? { ...c, hat: luot.hatTuongTu! } : c), [c, laTuongTu, luot.hatTuongTu]);
  const daCoKq = luot.ketQua[luot.viTri];
  // Câu nghe (C9c): không hiện lời trước khi trả lời, trừ khi bé bấm "Hiện chữ" hoặc máy không có giọng
  const giongNghe = useGiong(cau.doc?.ngonNgu);
  // Bài Tiếng Anh: giọng Việt chỉ đọc riêng đề, và chỉ khi đề không lẫn chữ tiếng Anh. Không đọc lựa chọn.
  const laAnh = c.maBai.startsWith("A");
  const docViet = useDocTo();
  const docDe = laAnh && docViet && chiTiengViet(cau.de) ? () => docViet(cau.de) : null;
  const [troGiup, datTroGiup] = useState(false);
  const [pha, datPha] = useState<Pha>(() => luot.xongCau ? "dung" : laTuongTu ? "lam" : luot.daSai >= 2 ? "giai-thich" : luot.daSai === 1 ? "goi-y" : "lam");
  const [loiGoiY, datLoiGoiY] = useState(() => cau.giaiThich[0]);
  const [traLoi, datTraLoi] = useState<TraLoi | null>(null);
  const [traLoiSai, datTraLoiSai] = useState<TraLoi | null>(null); // còn tô đỏ tới khi bé chọn câu khác
  const doiTraLoi = (x: TraLoi | null) => { datTraLoi(x); if (x !== null) datTraLoiSai(null); };
  const saiTuongTu = useRef(0), moPha = useRef(0);
  const nutTiep = useRef<HTMLButtonElement>(null), deBai = useRef<HTMLHeadingElement>(null), form = useRef<HTMLFormElement>(null), phanHoi = useRef<HTMLDivElement>(null), chan = useRef<HTMLElement>(null);

  // Đọc đúng phần đang hiện: đề và lựa chọn, gợi ý, hay cách làm
  const loi = (p: Pha, g = loiGoiY) => p === "goi-y" ? `Thử lại nhé. ${g}` : p === "dung" ? `Đúng rồi! ${cau.giaiThich[cau.giaiThich.length - 1]}`
    : p === "giai-thich" ? `Cùng xem cách làm. ${cau.giaiThich.join(" ")} Đáp án: ${vietDapAn(cau)}`
      : [monCuaBai(c.maBai) === "toan" ? cau.de : cau.de.replace(/…/g, " chỗ trống "),
        ...(cau.dang === "noi" ? [...cau.veTrai, ...cau.luaChon] : cau.dang === "chon" || cau.dang === "sap-xep" ? cau.luaChon : [])].join(". ");
  const coDoc = !!doc, tuDoc = be.lop === 1 && be.amThanh;
  const coNghe = !!cau.doc && giongNghe.trangThai === "co";
  // Câu nghe đã tự phát tiếng Anh, không đọc đề chồng lên
  useEffect(() => { if (tuDoc && pha === "lam" && !cau.doc) docDe?.(); }, [!!docDe, pha]); // eslint-disable-line
  // Lớp 1 học Tiếng Anh: phản hồi đọc bằng giọng Việt, chỉ câu cố định, không đọc lời giải có chữ Anh
  useEffect(() => {
    const s = pha === "dung" ? "Đúng rồi!" : pha === "goi-y" ? "Thử lại nhé." : pha === "giai-thich" ? "Cùng xem cách làm nhé." : "";
    if (laAnh && tuDoc && s) docViet?.(s);
  }, [pha]); // eslint-disable-line
  const docTu = laAnh && be.amThanh && giongNghe.trangThai === "co" ? (x: string) => { if (!chiTiengViet(x)) giongNghe.noi(x); } : undefined;
  useEffect(() => { if (coNghe && pha === "lam" && be.amThanh) giongNghe.noi(cau.doc!.loi); }, [coNghe]); // eslint-disable-line
  useEffect(() => { if (tuDoc && (pha === "lam" || pha === "giai-thich")) doc?.(loi(pha)); }, [coDoc, pha]); // eslint-disable-line
  useEffect(() => {
    moPha.current = performance.now();
    if (pha === "lam") { const o = form.current?.querySelector<HTMLElement>(".o-dien, .o-dien-tu"); (o ?? deBai.current)?.focus({ preventScroll: true }); }
    if (pha === "goi-y") (form.current?.querySelector<HTMLElement>(".o-dien, .o-dien-tu") ?? deBai.current)?.focus({ preventScroll: true });
    if (pha === "dung" || pha === "giai-thich") nutTiep.current?.focus({ preventScroll: true });
    // Gợi ý nằm dưới ô trả lời: cuộn vừa đủ để thấy gợi ý và nút Trả lời
    if (pha === "goi-y") {
      const cuon = () => chan.current?.scrollIntoView({ block: "nearest" });
      cuon(); void document.fonts?.ready.then(cuon); // phông chữ tải xong sau thì trang cao thêm, cuộn lại
    }
    else if (pha !== "lam") phanHoi.current?.scrollIntoView({ block: "nearest" });
  }, [pha]);
  // Chọn đủ rồi mà nút Trả lời còn ở ngoài màn hình thì cuộn nhẹ tới nút
  const du = daDu(cau, traLoi);
  useEffect(() => { if (du && (pha === "lam" || pha === "goi-y")) chan.current?.scrollIntoView({ block: "nearest" }); }, [du]); // eslint-disable-line

  const nop = () => {
    if (!daDu(cau, traLoi) || traLoi === null) return;
    const dung = cham(cau, traLoi);
    const t = giay(), luc = new Date();
    luuTraLoi({
      luotId: luot.id, maBai: c.maBai, mau: c.mau, mucDo: c.mucDo, hatGiong: luot.hatTuongTu ?? c.hat, tuongTu: laTuongTu,
      dapAnBe: typeof traLoi === "string" ? traLoi : JSON.stringify(traLoi), dung, lanThu: (laTuongTu ? saiTuongTu.current : luot.daSai) + 1,
      luc: gioUtc(luc), ngay: ngayCua(luc), giay: Math.round(t),
    });
    let soSai: number;
    if (laTuongTu) {
      soSai = saiTuongTu.current += dung ? 0 : 1;
      capNhat((td) => congGio(td, t, luc)); // không tính điểm nhưng vẫn là giờ học trong ngày
    }
    else {
      soSai = capNhat((td) => ghiTraLoi(td, dung, t, luc)).luot!.daSai;
    }
    if (dung && laTuongTu) capNhat((td) => ({ ...td, luot: { ...td.luot!, xongCau: true } }));
    if (dung) { if (be.amThanh) tiengDung(); return datPha("dung"); }
    if (soSai >= 2) return datPha("giai-thich");
    const g = goiY(cau, traLoi);
    datLoiGoiY(g);
    datTraLoiSai(traLoi); datTraLoi(null);
    datPha("goi-y");
    if (tuDoc) doc?.(loi("goi-y", g));
  };
  const tiep = () => {
    if (performance.now() - moPha.current < 350) return; // bấm đúp không được bỏ qua lời giải
    if (pha === "giai-thich" && !laTuongTu) return void capNhat((td) => ({ ...td, luot: { ...td.luot!, hatTuongTu: hatCauTuongTu(c, td.luot!.cau, c.maBai.startsWith("A") && giongNghe.trangThai === "khong") } }));
    const luc = new Date(), td = capNhat((td) => sangCau(td, luc));
    if (!td.luot && td.luotCuoi) { ghiLuotHoc(lapLuotHoc(td.luotCuoi, luc)); xongLuot(); }
  };

  const khoa = pha === "dung" || pha === "giai-thich";
  const hienLoi = !!cau.doc && (troGiup || khoa || giongNghe.trangThai === "khong");
  const nhacHoa = pha === "dung" && traLoi !== null ? nhacVietHoa(cau, traLoi) : null;
  // Mở lại trang khi đã đúng thì điền đáp án đúng; đáp án phân số lưu dạng {a/b}, ô điền cần a/b
  const dapAn = cau.dang === "dien-so" ? cau.dapAn.replace(/[{}]/g, "") : cau.dapAn;
  const mon = monCuaBai(c.maBai), baiDoc = cau.baiDoc; // theo câu: câu ôn có thể thuộc bài khác
  const vai = laTuongTu ? "Câu tương tự" : c.vai === "on" ? "Ôn lại" : c.vai === "thu-thach" ? "Thử thách" : null;
  return (
    <main className="trang hoc lam-bai" data-lop={be.lop} data-mon={mon}>
      <header className="dau-trang">
        <Link className="nut-tron" to="/vuon" aria-label="Nghỉ, về vườn"><BieuTuong ten="dong" /></Link>
        <ol className="luong-tien-do" role="img" aria-label={`Câu ${luot.viTri + 1} trên ${luot.cau.length}`}>
          {luot.cau.map((_, i) => <li key={i} data-tt={luot.ketQua[i] ? (luot.ketQua[i].dung ? "moc" : "gieo") : undefined} data-dang={i === luot.viTri || undefined} />)}
        </ol>
        {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(loi(pha))}><BieuTuong ten="loa" /></button>}
        {docDe && <button type="button" className="nut-tron" aria-label="Đọc đề" onClick={docDe}><BieuTuong ten="loa" /></button>}
      </header>
      <form ref={form} className={`khung-bai${baiDoc ? baiDoc.chu.length <= 600 ? " co-doc doc-tron" : " co-doc" : cau.hinh ? " co-hinh" : ""}`} onSubmit={(e) => { e.preventDefault(); if (khoa) tiep(); else nop(); }}>
        {baiDoc && <section className="bai-doc" aria-label="Bài đọc">
          <header><h2>{baiDoc.tieuDe}</h2>{doc && <button type="button" className="nut-tron" aria-label="Đọc to bài đọc" onClick={() => doc(`${baiDoc.tieuDe}.\n${baiDoc.chu}`)}><BieuTuong ten="loa" /></button>}</header>
          {/* Khung cuộn riêng: đề và phương án vẫn ở gần khi đoạn dài. Tab vào được để cuộn bằng phím mũi tên. */}
          <div className="chu-doc" tabIndex={0} role="region" aria-label={baiDoc.tieuDe}>{baiDoc.chu}{cau.hinh && <Hinh h={cau.hinh} />}</div>
        </section>}
        <div className="de-bai">
          <p className="so-cau">Câu {luot.viTri + 1}{vai && ` · ${vai}`}</p>
          <h1 id="de-cau" ref={deBai} tabIndex={-1}><DeBai de={cau.de} chu={mon !== "toan"} /></h1>
          {cau.doc && <div className="khung-nghe">
            {giongNghe.trangThai !== "khong" && <>
              <CapNutNghe to trangThai={giongNghe.trangThai} nghe={(cham) => giongNghe.noi(cau.doc!.loi, cham)} />
              {!khoa && <button type="button" className="nut-tro-giup" aria-pressed={troGiup} onClick={() => datTroGiup(!troGiup)}>{troGiup ? "Ẩn chữ" : "Hiện chữ"}</button>}
            </>}
            {giongNghe.trangThai === "khong" && !khoa && <p className="bao-giong">Máy chưa có giọng đọc, con đọc câu này nhé.</p>}
            {hienLoi && <p className="loi-nghe" lang={cau.doc.ngonNgu}>{cau.doc.loi}</p>}
          </div>}
        </div>
        {cau.hinh && !baiDoc && <div className="o-hinh"><Hinh h={cau.hinh} /></div>}
        <div className="vung-tra-loi">
          {pha !== "giai-thich" && <CauTraLoi docTu={docTu} cau={cau} giaTri={traLoi ?? (pha === "dung" ? dapAn : null)} doi={doiTraLoi} khoa={khoa} sai={traLoiSai} boSai={() => datTraLoiSai(null)} dung={pha === "dung"} />}
          <div ref={phanHoi} id="phan-hoi" className="phan-hoi" aria-live="polite">
            {pha === "goi-y" && <div className="loi goi-y"><DenGoiY /><div><b>Thử lại nhé</b><p><ChuToan>{loiGoiY}</ChuToan></p></div></div>}
            {pha === "dung" && <div className="loi dung"><span className="tuoi"><Cay trangThai="dang-luyen" co={48} /></span><div><b><BieuTuong ten="dung" /> {daCoKq?.dung || laTuongTu ? "Đúng rồi!" : "Con sửa được rồi!"}</b><p><ChuToan>{cau.giaiThich[cau.giaiThich.length - 1]}</ChuToan></p>{nhacHoa && <p className="nhac-hoa">{nhacHoa}</p>}</div></div>}
            {pha === "giai-thich" && <div className="loi giai-thich"><b>Cùng xem cách làm</b><ol>{cau.giaiThich.map((g, i) => <li key={i}><ChuToan>{g}</ChuToan></li>)}</ol>
              <p className="dap-an">Đáp án: {vietDapAn(cau).split("\n").map((d, i) => <b key={i}><ChuToan>{d}</ChuToan></b>)}</p>
              <DapAnTranh cau={cau} /></div>}
          </div>
        </div>
        <footer ref={chan} className="chan" data-dinh={khoa || undefined}>
          {khoa ? <button key="tiep" ref={nutTiep} className="nut chinh" aria-describedby="phan-hoi">{pha === "giai-thich" && !laTuongTu ? "Làm câu tương tự" : luot.viTri === luot.cau.length - 1 ? "Xem kết quả" : "Câu tiếp"}</button>
            : <button key="nop" className="nut chinh" disabled={!du}>Trả lời</button>}
        </footer>
      </form>
    </main>
  );
}
