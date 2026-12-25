/** Màn giấy khen: xem, đổi tên in trên giấy, in khổ A4 hoặc tải ảnh. Chưa học xong thì về Góc của em. */
import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import type { Lop } from "../kieu";
import { baiCuaGiay, LA_LOP, ngayDatGiay, xetGiay, type LoaiGiay } from "../luyen-tap/giay-khen";
import { ngayCua } from "../luyen-tap/lich-on";
import { DU_NGAY_THANG, LA_THANG, ngayGiayThang, soNgayHoc, tenThang } from "../luyen-tap/thang-cham-hoc";
import { CAC_MON } from "../noi-dung";
import { DauVuon } from "../thanh-phan/DauVuon";
import { TamGiayKhen, tenGiay } from "../thanh-phan/TamGiayKhen";
import { useBe, useVuon } from "../vuon";
import "./giay-khen.css";

export function GiayKhen() {
  const { lop, loai } = useParams();
  const { be, td } = useBe();
  if (lop === "thang") return LA_THANG(loai) && soNgayHoc(td, loai) >= DU_NGAY_THANG ? <MotTo key={loai} lop={be.lop} loai="ca-lop" thang={loai} /> : <Navigate to="/goc-cua-em" replace />;
  if (!LA_LOP(lop) || !(loai === "ca-lop" || (CAC_MON as string[]).includes(loai ?? "")) || !xetGiay(td, Number(lop) as Lop, loai as LoaiGiay).dat) return <Navigate to="/goc-cua-em" replace />;
  return <MotTo key={`${lop}-${loai}`} lop={Number(lop) as Lop} loai={loai as LoaiGiay} />;
}

function MotTo({ lop, loai, thang }: { lop: Lop; loai: LoaiGiay; thang?: string }) {
  const { be, td } = useBe(), { kho } = useVuon();
  const [ten, datTen] = useState(be.bietDanh), [ngay, datNgay] = useState(() => (thang ? ngayGiayThang(thang, ngayCua(new Date())) : ngayCua(new Date())));
  const [dang, datDang] = useState(false), [bao, datBao] = useState("");
  const to = useRef<SVGSVGElement>(null);
  const cay = thang ? Array.from({ length: soNgayHoc(td, thang) }, () => "vung" as const) : xetGiay(td, lop, loai).cay, tenTo = thang ? tenThang(thang).toLowerCase() : tenGiay(loai, lop);
  useEffect(() => {
    if (thang) return;
    let con = true;
    kho().dsLuotHoc(be.id).then((ds) => { if (con) datNgay(ngayDatGiay(ds, baiCuaGiay(lop, loai), new Date())); }).catch(() => undefined); // không đọc được thì để ngày hôm nay
    return () => { con = false; };
  }, [kho, be.id, lop, loai, thang]);
  const tai = async () => {
    if (!to.current) return;
    datDang(true); datBao("");
    try { await taiAnh(to.current, thang ? `giay-khen-thang-${thang}.png` : `giay-khen-lop-${lop}-${loai}.png`); datBao("Đã tải ảnh về máy."); }
    catch { datBao("Máy này không tạo được ảnh. Bấm In rồi chọn Lưu thành PDF nhé."); }
    datDang(false);
  };
  return (
    <main className="trang san co-thanh khung-rong giay-khen" data-lop={be.lop}>
      {/* Khổ in đặt ở đây chứ không ở file CSS chung: chỉ có hiệu lực khi đang mở màn này, phiếu bài tập vẫn in A4 dọc */}
      <style>{"@page { size: A4 landscape; margin: 0; }"}</style>
      <DauVuon />
      <header className="gk-dau"><h1>Giấy khen {tenTo}</h1><p>Giỏi quá! In ra dán góc học tập, hoặc gửi ảnh khoe ông bà nhé.</p></header>
      <div className="gk-khung"><TamGiayKhen svgRef={to} ten={ten.trim() || be.bietDanh} conVat={be.conVat} loai={loai} lop={lop} cay={cay} ngay={ngay} thang={thang} /></div>
      <section className="the-khoi gon gk-viec" aria-label="In và tải giấy khen">
        <label className="gk-ten"><span>Tên trên giấy khen</span><input type="text" maxLength={32} value={ten} onChange={(e) => datTen(e.target.value)} autoComplete="off" /></label>
        <div className="gk-nut">
          <button type="button" className="nut cam" onClick={() => print()}>In giấy khen</button>
          <button type="button" className="nut" disabled={dang} onClick={() => void tai()}>{dang ? "Đang tạo ảnh…" : "Tải ảnh"}</button>
          <Link className="nut" to="/goc-cua-em">Góc của em</Link>
        </div>
        <p className="gk-bao" role="status">{bao}</p>
        <p className="gk-nho">Tên gõ ở đây chỉ để in, không được lưu lại. Đây là giấy khen động viên tự học, không phải giấy của trường.</p>
      </section>
    </main>
  );
}

/** Ảnh dựng từ SVG không thấy phông chữ của trang, nên nhúng phông vào chính SVG trước khi vẽ. Mọi file đều cùng nguồn, không gọi ra ngoài. */
async function taiAnh(svg: SVGSVGElement, tenFile: string) {
  const mat = [...document.styleSheets].flatMap((s) => { try { return [...s.cssRules].map((r) => ({ r, goc: s.href ?? location.href })); } catch { return []; } })
    .filter((x): x is { r: CSSFontFaceRule; goc: string } => x.r instanceof CSSFontFaceRule && x.r.style.getPropertyValue("font-family").includes("Be Vietnam Pro"));
  const phong = await Promise.all(mat.map(async ({ r, goc }) => {
    const m = /url\("?([^")]+)"?\)/.exec(r.style.getPropertyValue("src"));
    if (!m) return "";
    const b = await (await fetch(new URL(m[1], goc))).blob();
    const du = await new Promise<string>((ok, hong) => { const d = new FileReader(); d.onload = () => ok(d.result as string); d.onerror = hong; d.readAsDataURL(b); });
    return `@font-face{font-family:"Be Vietnam Pro";font-weight:${r.style.getPropertyValue("font-weight")};src:url(${du}) format("woff2");unicode-range:${r.style.getPropertyValue("unicode-range") || "U+0-10FFFF"}}`;
  }));
  const ban = svg.cloneNode(true) as SVGSVGElement, kieu = document.createElementNS("http://www.w3.org/2000/svg", "style");
  kieu.textContent = phong.join(""); ban.prepend(kieu);
  const anh = new Image(), url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(ban)], { type: "image/svg+xml" }));
  try {
    anh.src = url; await anh.decode();
    const v = document.createElement("canvas"), c = v.getContext("2d");
    v.width = 2240; v.height = 1584; // gấp đôi khổ vẽ, in A4 vẫn nét
    if (!c) throw new Error("không có canvas");
    c.drawImage(anh, 0, 0, v.width, v.height);
    await new Promise((x) => setTimeout(x, 150)); c.drawImage(anh, 0, 0, v.width, v.height); // Safari: lần vẽ đầu có thể chưa kịp nạp phông
    const png = await new Promise<Blob>((ok, hong) => v.toBlob((b) => (b ? ok(b) : hong(new Error("không tạo được ảnh"))), "image/png"));
    const a = document.createElement("a"), u = URL.createObjectURL(png);
    a.href = u; a.download = tenFile; a.click(); setTimeout(() => URL.revokeObjectURL(u), 10_000);
  } finally { URL.revokeObjectURL(url); }
}
