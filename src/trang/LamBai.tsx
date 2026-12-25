import { useEffect, useMemo, useRef, useState } from "react";
import { Navigate, useLocation, useParams } from "react-router";
import { CauTraLoi, DapAnTranh, daDu } from "../cau-hoi/CauTraLoi";
import type { CauHoi, TraLoi } from "../kieu";
import { danhDauViec } from "../luu-tru/ke-hoach-ngay";
import { gioUtc, type Luot } from "../luu-tru/kieu-luu";
import { cham, goiY, nhacVietHoa, traLoiDeLuu, vietDapAn } from "../luyen-tap/cham";
import { ngayCua } from "../luyen-tap/lich-on";
import { coLuotDo, congGio, dungCau, ghiTraLoi, hatCauTuongTu, hetGio, lapLuotHoc, luotHopLe, moLuot, sangCau } from "../luyen-tap/luot";
import { NGUON } from "../luyen-tap/nguon";
import { BAI, monCuaBai, thieuNoiDung } from "../noi-dung";
import { chiTiengViet, tiengDung, useDocTo, useGiong } from "../thanh-phan/am-thanh";
import { BaiDoc } from "../thanh-phan/BaiDoc";
import { ChuToan, DeBai } from "../thanh-phan/ChuToan";
import { DauHoc } from "../thanh-phan/DauHoc";
import { Hinh } from "../thanh-phan/Hinh";
import { HetGio } from "../thanh-phan/TrangThai";
import { NutBaoCau } from "../thanh-phan/NutBaoCau";
import { BieuTuong, Cay, ConVat, DenGoiY, Sao } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { ManChanBai } from "../thanh-phan/ManKhoa";
import { useChanBai } from "../goi-hoc";
import { CapNutNghe } from "./BaiTiengAnh";
import { TEN_NGAN, nhoMon } from "./mon";
import "./hoc.css";
import "./bao-cau-sai.css";
import "./tieng-anh.css";

/** Dòng chốt sau khi bé làm đúng. Câu đúng-sai có lời giải mở đầu bằng "Sai." hay "Đúng.": đứng ngay sau "Đúng rồi!" thì bé dễ hiểu ngược. */
const ketLuan = (cau: CauHoi) => { const g = cau.giaiThich[cau.giaiThich.length - 1]; return cau.dang === "dung-sai" ? g.replace(/^Đúng\. /, "").replace(/^Sai\. /, "Câu trên nói sai. ") : g; };

export function LamBai() { const { ma = "" } = useParams(); return <LamMotBai key={ma} ma={ma} />; }

function LamMotBai({ ma }: { ma: string }) {
  const { be, td, capNhat } = useBe();
  const bai = Object.hasOwn(BAI, ma) ? BAI[ma] : undefined; // /bai/constructor không phải bài
  // Lượt ôn mượn mã bài của câu đầu tiên: chỉ hiện khi vào từ trang Ôn tập, còn mở chính bài đó thì được lượt của bài
  const tuOnTap = !!(useLocation().state as { luotOn?: boolean } | null)?.luotOn;
  const luot = td.luot?.maBai === ma && (td.luot.loai === "on") === tuOnTap && luotHopLe(td.luot) ? td.luot : null;
  const [xong, datXong] = useState(false);
  // Bài Tiếng Anh: đợi danh sách giọng về rồi mới lập lượt; máy không có giọng thì lượt mới không có câu nghe
  const laAnh = ma.startsWith("A"), { trangThai: giong } = useGiong();
  const doiGiong = laAnh && giong === "cho";
  const nghi = hetGio(be.phutMoiNgay, td, ngayCua(new Date()));
  // Câu đang làm dở thì cho làm xong rồi mới nhắc nghỉ
  const dangDoCau = !!luot && luot.ketQua.length > luot.viTri;
  const dung = nghi && !dangDoCau;
  const goi = useChanBai(ma), chan = goi !== "mo" && !tuOnTap && !xong && (thieuNoiDung(ma) || !coLuotDo(td, ma));
  useEffect(() => {
    if (bai && NGUON[ma] && !chan && !tuOnTap && !luot && !xong && !dung && !doiGiong) capNhat((t) => moLuot(t, ma, be.lop, Date.now() % 1_000_000_000, new Date(), laAnh && giong === "khong"));
  }, [bai, luot, chan, xong, dung, ma, be.lop, capNhat, doiGiong, laAnh, giong, tuOnTap]);
  const danhSach = "/vuon";
  if (!bai) return <Navigate to={danhSach} replace />;
  if (!tuOnTap) nhoMon(be.id, monCuaBai(ma));
  if (chan) return <ManChanBai chan={goi} tenBai={bai.ten} lop={be.lop} />;
  if (!NGUON[ma]) return <Navigate to={`/bai/${ma}`} replace />;
  if (xong) return <Navigate to="/ket-qua" replace />;
  if (dung) return <main className="trang giua" data-lop={be.lop}><HetGio veVuon /></main>;
  if (!luot && tuOnTap) return <Navigate to="/on-tap" replace />; // lượt ôn đã xong hoặc không còn dựng lại được
  if (!luot) return doiGiong ? <main className="trang giua" data-lop={be.lop} aria-busy="true"><Cay trangThai="dang-luyen" co={96} /><p role="status">Đang chuẩn bị giọng đọc…</p></main> : null;
  return <MotCau key={`${luot.id}-${luot.viTri}-${luot.hatTuongTu}`} luot={luot} xongLuot={() => datXong(true)} />;
}

/** Ô gõ đầu tiên của câu: đặt con trỏ sẵn ở đây */
const O_GO = ".o-dien, .o-dien-tu, .o-tl, .o-viet";
/** Bài viết câu: máy chỉ kiểm hình thức nên không khen "Đúng rồi" */
const DU_PHAN = "Đủ các phần máy kiểm được!", DOC_BO_ME = "Máy chưa hiểu nghĩa câu văn. Con đọc cho bố mẹ nghe nhé.";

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
  const khoaCau = `${luot.id}-${luot.viTri}-${luot.hatTuongTu}`, xemCach = (useLocation().state as { xemCach?: string } | null)?.xemCach === khoaCau; // vừa quay lại từ màn báo câu
  const cau: CauHoi = useMemo(() => dungCau(laTuongTu ? { ...c, hat: luot.hatTuongTu! } : c), [c, laTuongTu, luot.hatTuongTu]);
  const laViet = cau.dang === "viet-cau";
  const daCoKq = luot.ketQua[luot.viTri];
  // Câu nghe (C9c): không hiện lời trước khi trả lời, trừ khi bé bấm "Hiện chữ" hoặc máy không có giọng
  const giongNghe = useGiong(cau.doc?.ngonNgu);
  // Bài Tiếng Anh: giọng Việt chỉ đọc riêng đề, và chỉ khi đề không lẫn chữ tiếng Anh. Không đọc lựa chọn.
  const laAnh = c.maBai.startsWith("A");
  const docViet = useDocTo();
  const docDe = laAnh && docViet && chiTiengViet(cau.de) ? () => docViet(cau.de) : null;
  const [troGiup, datTroGiup] = useState(false);
  const [pha, datPha] = useState<Pha>(() => luot.xongCau ? "dung" : laTuongTu ? (xemCach ? "giai-thich" : "lam") : luot.daSai >= 2 ? "giai-thich" : luot.daSai === 1 ? "goi-y" : "lam");
  const [loiGoiY, datLoiGoiY] = useState(() => cau.giaiThich[0]);
  // Tự luận: khối "Máy xem giúp con" ngay trên đã ghi từng chỗ, ở đây chỉ nói phần chưa có (cách nghĩ) hoặc việc cần làm
  const chuGoiY = !laViet && cau.dang !== "giai-toan" ? loiGoiY : loiGoiY.includes(cau.giaiThich[0]) ? cau.giaiThich[0] : "Con sửa những chỗ có dấu\u00a0! ở trên rồi trả lời lại.";
  const [traLoi, datTraLoi] = useState<TraLoi | null>(null);
  const [traLoiSai, datTraLoiSai] = useState<TraLoi | null>(null); // còn tô đỏ tới khi bé chọn câu khác
  const doiTraLoi = (x: TraLoi | null) => { datTraLoi(x); if (x !== null) datTraLoiSai(null); };
  const saiTuongTu = useRef(0), moPha = useRef(0);
  const nutTiep = useRef<HTMLButtonElement>(null), deBai = useRef<HTMLHeadingElement>(null), form = useRef<HTMLFormElement>(null), phanHoi = useRef<HTMLDivElement>(null), chan = useRef<HTMLElement>(null);

  // Đọc đúng phần đang hiện: đề và lựa chọn, gợi ý, hay cách làm
  const loi = (p: Pha, g = loiGoiY) => p === "goi-y" ? `Thử lại nhé. ${g}` : p === "dung" ? (laViet ? `${DU_PHAN} ${DOC_BO_ME}` : `Đúng rồi! ${ketLuan(cau)}`)
    : p === "giai-thich" ? `Cùng xem cách làm. ${cau.giaiThich.join(" ")} ${laViet ? "" : "Đáp án: "}${vietDapAn(cau)}`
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
    if (pha === "lam") { const o = form.current?.querySelector<HTMLElement>(O_GO); (o ?? deBai.current)?.focus({ preventScroll: true }); }
    if (pha === "goi-y") (form.current?.querySelector<HTMLElement>(O_GO) ?? deBai.current)?.focus({ preventScroll: true });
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
      dapAnBe: traLoiDeLuu(cau, traLoi), dung, lanThu: (laTuongTu ? saiTuongTu.current : luot.daSai) + 1,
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
    if (!td.luot && td.luotCuoi) {
      // Lượt ôn gồm câu của nhiều bài: ghi thành lượt học của bài đầu tiên sẽ làm sai báo cáo
      danhDauViec(be.id, td.luotCuoi.loai === "on" ? "on" : "bai", ngayCua(luc), td.luotCuoi.maBai);
      if (td.luotCuoi.loai !== "on") ghiLuotHoc(lapLuotHoc(td.luotCuoi, luc));
      xongLuot();
    }
  };

  const khoa = pha === "dung" || pha === "giai-thich";
  const hienLoi = !!cau.doc && (troGiup || khoa || giongNghe.trangThai === "khong");
  const nhacHoa = pha === "dung" && traLoi !== null ? nhacVietHoa(cau, traLoi) : null;
  // Mở lại trang khi đã đúng thì điền đáp án đúng; đáp án phân số lưu dạng {a/b}, ô điền cần a/b
  const dapAn = cau.dang === "dien-so" ? cau.dapAn.replace(/[{}]/g, "") : cau.dapAn;
  const mon = monCuaBai(c.maBai), baiDoc = cau.baiDoc; // theo câu: câu ôn có thể thuộc bài khác
  const vai = laTuongTu ? "Câu tương tự" : c.vai === "on" ? "Ôn lại" : c.vai === "thu-thach" ? "Thử thách" : null;
  const soDung = luot.ketQua.filter((k) => k.dung).length, soSao = luot.ketQua.filter((k) => k.sao).length, laOn = luot.loai === "on";
  return (
    <main className="trang khung-rong hoc lam-bai" data-lop={be.lop} data-mon={mon}>
      <DauHoc nhanThoat="Nghỉ, về vườn" mon={laOn ? "Ôn tập" : TEN_NGAN[mon]} ten={laOn ? `${TEN_NGAN[mon]}: ${BAI[c.maBai]?.ten ?? ""}` : BAI[luot.maBai]?.ten}>
        {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(loi(pha))}><BieuTuong ten="loa" /></button>}
        {docDe && <button type="button" className="nut-tron" aria-label="Đọc đề" onClick={docDe}><BieuTuong ten="loa" /></button>}
      </DauHoc>
      <div className="khu-hoc" data-phu>
      {/* Tiến độ lượt: máy tính là cột bên phải, điện thoại là một hàng ô nhỏ phía trên câu hỏi */}
      <section className="cot-luot" aria-label="Lượt này">
        <div className="cl-ban" aria-hidden="true"><ConVat ma={be.conVat} co={92} /><Cay trangThai={luot.ketQua.length ? "dang-luyen" : "moi"} co={72} /></div>
        <p className="cl-ten" aria-hidden="true"><b>Lượt này</b><span>{luot.viTri + 1}/{luot.cau.length}</span></p>
        <ol className="cl-so" role="img" aria-label={`Câu ${luot.viTri + 1} trên ${luot.cau.length}`}>
          {luot.cau.map((_, i) => <li key={i} data-tt={luot.ketQua[i] ? (luot.ketQua[i].dung ? "dung" : "sai") : undefined} data-dang={i === luot.viTri || undefined}>{i + 1}</li>)}
        </ol>
        <p className="cl-diem"><span><BieuTuong ten="dung" co={20} />Đúng {soDung}</span><span><Sao co={22} />Thêm {soSao}</span></p>
      </section>
      <form ref={form} className={`the-khoi khung-bai${baiDoc ? baiDoc.chu.length <= 600 ? " co-doc doc-tron" : " co-doc" : cau.hinh ? " co-hinh" : ""}`} onSubmit={(e) => { e.preventDefault(); if (khoa) tiep(); else nop(); }}>
        {baiDoc && <BaiDoc bai={baiDoc} hinh={cau.hinh} doc={doc} />}
        <div className="de-bai">
          <p className="so-cau"><b>Câu {luot.viTri + 1}</b>{vai && <span className="nhan-vien" data-kieu="mon">{vai}</span>}</p>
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
            {pha === "goi-y" && <div className="loi goi-y"><DenGoiY /><div><b>Thử lại nhé</b><p><ChuToan>{chuGoiY}</ChuToan></p></div></div>}
            {pha === "dung" && <div className="loi dung"><span className="dau-to" aria-hidden="true"><BieuTuong ten="dung" co={28} /></span><div><b>{laViet ? DU_PHAN : daCoKq?.dung || laTuongTu ? "Đúng rồi!" : "Con sửa được rồi!"}</b><p><ChuToan>{laViet ? DOC_BO_ME : ketLuan(cau)}</ChuToan></p>{nhacHoa && <p className="nhac-hoa">{nhacHoa}</p>}</div></div>}
            {pha === "giai-thich" && <div className="loi giai-thich"><b>Cùng xem cách làm</b><ol>{cau.giaiThich.map((g, i) => <li key={i}><ChuToan>{g}</ChuToan></li>)}</ol>
              <p className="dap-an">{!laViet && "Đáp án: "}{vietDapAn(cau).split("\n").map((d, i) => <b key={i}><ChuToan>{d}</ChuToan></b>)}</p>
              <DapAnTranh cau={cau} />
              <NutBaoCau xemCach={khoaCau} cau={{ ...c, hat: luot.hatTuongTu ?? c.hat }} traLoi={laViet || traLoi === null ? "" : traLoiDeLuu(cau, traLoi)} /></div>}
          </div>
        </div>
        <footer ref={chan} className="chan" data-dinh={khoa || undefined}>
          {khoa ? <button key="tiep" ref={nutTiep} className="nut chinh" aria-describedby="phan-hoi">{pha === "giai-thich" && !laTuongTu ? "Làm câu tương tự" : luot.viTri === luot.cau.length - 1 ? "Xem kết quả" : "Câu tiếp"}</button>
            : <button key="nop" className="nut chinh" disabled={!du}>Trả lời</button>}
        </footer>
      </form>
      </div>
    </main>
  );
}
