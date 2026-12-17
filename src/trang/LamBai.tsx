import { useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { CauTraLoi, daDu } from "../cau-hoi/CauTraLoi";
import type { CauHoi, TraLoi } from "../kieu";
import { gioUtc, type Luot } from "../luu-tru/kieu-luu";
import { cham, goiY, vietDapAn } from "../luyen-tap/cham";
import { ngayCua } from "../luyen-tap/lich-on";
import { dungCau, ghiTraLoi, hatCauTuongTu, hetGio, lapLuotHoc, luotHopLe, moLuot, sangCau } from "../luyen-tap/luot";
import { BAI } from "../noi-dung";
import { tiengDung, useDocTo } from "../thanh-phan/am-thanh";
import { ChuToan, DeBai } from "../thanh-phan/ChuToan";
import { Hinh } from "../thanh-phan/Hinh";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong, Cay, DenGoiY } from "../thanh-phan/Ve";
import { useBe } from "../vuon";

export function LamBai() { const { ma = "" } = useParams(); return <LamMotBai key={ma} ma={ma} />; }

function LamMotBai({ ma }: { ma: string }) {
  const { be, td, capNhat } = useBe();
  const bai = BAI[ma];
  const luot = td.luot?.maBai === ma && luotHopLe(td.luot) ? td.luot : null;
  const [xong, datXong] = useState(false);
  const nghi = hetGio(be.phutMoiNgay, td, ngayCua(new Date()));
  // Câu đang làm dở thì cho làm xong rồi mới nhắc nghỉ
  const dangDoCau = !!luot && luot.ketQua.length > luot.viTri;
  const dung = nghi && !dangDoCau;
  useEffect(() => {
    if (bai && !luot && !xong && !dung) capNhat((t) => moLuot(t, ma, be.lop, Date.now() % 1_000_000_000));
  }, [bai, luot, xong, dung, ma, be.lop, capNhat]);
  if (!bai) return <Navigate to="/mon/toan" replace />;
  if (xong) return <Navigate to="/ket-qua" replace />;
  if (dung) return <main className="trang giua" data-lop={be.lop}><HetGio veVuon /></main>;
  if (!luot) return null;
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
  const doc = useDocTo();
  const giay = useDongHoBam();
  const c = luot.cau[luot.viTri], laTuongTu = luot.hatTuongTu !== null;
  const cau: CauHoi = useMemo(() => dungCau(laTuongTu ? { ...c, hat: luot.hatTuongTu! } : c), [c, laTuongTu, luot.hatTuongTu]);
  const daCoKq = luot.ketQua[luot.viTri];
  const [pha, datPha] = useState<Pha>(() => luot.xongCau ? "dung" : laTuongTu ? "lam" : luot.daSai >= 2 ? "giai-thich" : luot.daSai === 1 ? "goi-y" : "lam");
  const [lanLam, datLanLam] = useState(0); // đổi sau mỗi lần sai để ô trả lời trở về như lúc đầu
  const [loiGoiY, datLoiGoiY] = useState(() => cau.giaiThich[0]);
  const [traLoi, datTraLoi] = useState<TraLoi | null>(() => cau.dang === "dong-ho" ? { gio: 12, phut: 0 } : null);
  const saiTuongTu = useRef(0), moPha = useRef(0);
  const nutTiep = useRef<HTMLButtonElement>(null), deBai = useRef<HTMLHeadingElement>(null), form = useRef<HTMLFormElement>(null), phanHoi = useRef<HTMLDivElement>(null);

  // Đọc đúng phần đang hiện: đề và lựa chọn, gợi ý, hay cách làm
  const loi = (p: Pha, g = loiGoiY) => p === "goi-y" ? `Thử lại nhé. ${g}` : p === "dung" ? `Đúng rồi! ${cau.giaiThich[cau.giaiThich.length - 1]}`
    : p === "giai-thich" ? `Cùng xem cách làm. ${cau.giaiThich.join(" ")} Đáp án: ${vietDapAn(cau)}`
      : `${cau.de}${cau.dang === "chon" ? `\n${cau.luaChon.join(". ")}` : ""}`;
  const coDoc = !!doc, tuDoc = be.lop === 1 && be.amThanh;
  useEffect(() => { if (tuDoc && (pha === "lam" || pha === "giai-thich")) doc?.(loi(pha)); }, [coDoc, pha]); // eslint-disable-line
  useEffect(() => {
    moPha.current = performance.now();
    if (pha === "lam") { const o = form.current?.querySelector<HTMLElement>(".o-dien"); (o ?? deBai.current)?.focus({ preventScroll: true }); }
    if (pha === "goi-y") (form.current?.querySelector<HTMLElement>(".o-dien") ?? deBai.current)?.focus({ preventScroll: true });
    if (pha === "dung" || pha === "giai-thich") nutTiep.current?.focus({ preventScroll: true });
    // Có gợi ý thì cuộn tới cuối để cả gợi ý và ô trả lời cùng hiện, không bị nút Trả lời che
    if (pha === "goi-y") {
      const cuon = () => form.current?.scrollIntoView({ block: "end" });
      cuon(); void document.fonts?.ready.then(cuon); // phông chữ tải xong sau thì trang cao thêm, cuộn lại
    }
    else if (pha !== "lam") phanHoi.current?.scrollIntoView({ block: "nearest" });
  }, [pha]);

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
    if (laTuongTu) soSai = saiTuongTu.current += dung ? 0 : 1;
    else {
      soSai = capNhat((td) => ghiTraLoi(td, dung, t, luc)).luot!.daSai;
    }
    if (dung && laTuongTu) capNhat((td) => ({ ...td, luot: { ...td.luot!, xongCau: true } }));
    if (dung) { if (be.amThanh) tiengDung(); return datPha("dung"); }
    if (soSai >= 2) return datPha("giai-thich");
    const g = goiY(cau, traLoi);
    datLoiGoiY(g); datLanLam(lanLam + 1);
    if (cau.dang !== "dong-ho") datTraLoi(null);
    datPha("goi-y");
    if (tuDoc) doc?.(loi("goi-y", g));
  };
  const tiep = () => {
    if (performance.now() - moPha.current < 350) return; // bấm đúp không được bỏ qua lời giải
    if (pha === "giai-thich" && !laTuongTu) return void capNhat((td) => ({ ...td, luot: { ...td.luot!, hatTuongTu: hatCauTuongTu(c) } }));
    const luc = new Date(), td = capNhat((td) => sangCau(td, luc));
    if (!td.luot && td.luotCuoi) { ghiLuotHoc(lapLuotHoc(td.luotCuoi, luc)); xongLuot(); }
  };

  const khoa = pha === "dung" || pha === "giai-thich";
  const vai = laTuongTu ? "Câu tương tự" : c.vai === "on" ? "Ôn lại" : c.vai === "thu-thach" ? "Thử thách" : null;
  return (
    <main className="trang hoc lam-bai" data-lop={be.lop}>
      <header className="dau-trang">
        <Link className="nut-tron" to="/vuon" aria-label="Nghỉ, về vườn"><BieuTuong ten="dong" /></Link>
        <ol className="luong-tien-do" role="img" aria-label={`Câu ${luot.viTri + 1} trên ${luot.cau.length}`}>
          {luot.cau.map((_, i) => <li key={i} data-tt={luot.ketQua[i] ? (luot.ketQua[i].dung ? "moc" : "gieo") : undefined} data-dang={i === luot.viTri || undefined} />)}
        </ol>
        {doc && <button className="nut-tron" aria-label="Đọc to" onClick={() => doc(loi(pha))}><BieuTuong ten="loa" /></button>}
      </header>
      <form ref={form} className={`khung-bai${cau.hinh ? " co-hinh" : ""}`} onSubmit={(e) => { e.preventDefault(); if (khoa) tiep(); else nop(); }}>
        <div className="de-bai">
          <p className="so-cau">Câu {luot.viTri + 1}{vai && ` · ${vai}`}</p>
          <h1 ref={deBai} tabIndex={-1}><DeBai de={cau.de} /></h1>
        </div>
        {cau.hinh && <div className="o-hinh"><Hinh h={cau.hinh} /></div>}
        <div className="vung-tra-loi">
          <div ref={phanHoi} id="phan-hoi" className="phan-hoi" aria-live="polite">
            {pha === "goi-y" && <div className="loi goi-y"><DenGoiY /><div><b>Thử lại nhé</b><p><ChuToan>{loiGoiY}</ChuToan></p></div></div>}
            {pha === "dung" && <div className="loi dung"><span className="tuoi"><Cay trangThai="dang-luyen" co={48} /></span><div><b><BieuTuong ten="dung" /> {daCoKq?.dung || laTuongTu ? "Đúng rồi!" : "Con sửa được rồi!"}</b><p><ChuToan>{cau.giaiThich[cau.giaiThich.length - 1]}</ChuToan></p></div></div>}
            {pha === "giai-thich" && <div className="loi giai-thich"><b>Cùng xem cách làm</b><ol>{cau.giaiThich.map((g, i) => <li key={i}><ChuToan>{g}</ChuToan></li>)}</ol>
              <p className="dap-an">Đáp án: {vietDapAn(cau).split("\n").map((d, i) => <b key={i}><ChuToan>{d}</ChuToan></b>)}</p></div>}
          </div>
          {pha !== "giai-thich" && <CauTraLoi key={lanLam} cau={cau} giaTri={traLoi} doi={datTraLoi} khoa={khoa} />}
        </div>
        <footer className="chan">
          {khoa ? <button key="tiep" ref={nutTiep} className="nut chinh" aria-describedby="phan-hoi">{pha === "giai-thich" && !laTuongTu ? "Làm câu tương tự" : luot.viTri === luot.cau.length - 1 ? "Xem kết quả" : "Câu tiếp"}</button>
            : <button key="nop" className="nut chinh" disabled={!daDu(cau, traLoi)}>Trả lời</button>}
        </footer>
      </form>
    </main>
  );
}
