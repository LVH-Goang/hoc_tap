import { useEffect } from "react";
import { Link, Navigate } from "react-router";
import type { Luot } from "../luu-tru/kieu-luu";
import { trangThaiBai } from "../luyen-tap/luot";
import { BAI, monCuaBai } from "../noi-dung";
import { useDocTo } from "../thanh-phan/am-thanh";
import { BieuTuong, Cay, ConVat, Sao } from "../thanh-phan/Ve";
import { useBe } from "../vuon";
import { baiNenHoc } from "./bai-tiep";
import { nhoMon } from "./mon";

const TEN_PHAN = { 1: "câu cơ bản", 2: "câu luyện thêm", 3: "câu thử\u00a0thách" } as const;

export function KetQua() {
  const { td } = useBe();
  return td.luotCuoi && BAI[td.luotCuoi.maBai] ? <TomTat l={td.luotCuoi} /> : <Navigate to="/vuon" replace />;
}

function TomTat({ l }: { l: Luot }) {
  const { be, td } = useBe();
  // Bài Tiếng Anh: màn này toàn tiếng Việt, bé lớp 1 chưa đọc thạo thì giọng Việt đọc kết quả
  const anh = l.maBai.startsWith("A"), giongDoc = useDocTo(anh ? "" : l.maBai);
  const doc = anh && be.lop !== 1 ? null : giongDoc, coDoc = !!doc;
  const bai = BAI[l.maBai], dung = l.ketQua.filter((k) => k.dung).length, sao = l.ketQua.filter((k) => k.sao).length;
  const tt = trangThaiBai(td, bai.ma), b = td.bai[bai.ma];
  const phan = ([3, 2, 1] as const).map((m) => {
    const i = l.cau.flatMap((c, k) => (c.mucDo === m ? [k] : []));
    return { m, tong: i.length, dung: i.filter((k) => l.ketQua[k]?.dung).length };
  }).filter((p) => p.tong && p.dung).sort((x, y) => y.dung / y.tong - x.dung / x.tong)[0];
  const dat = dung >= 8, sau = baiNenHoc(be.lop, td, monCuaBai(bai.ma), bai.ma);
  nhoMon(be.id, monCuaBai(bai.ma));
  const lamLai = !dat;
  // Bài Tiếng Anh còn bước cuối "Nói theo" sau lượt luyện
  const noiTheo = !!bai.tiengAnh;
  const khen = phan ? `Con làm tốt ${TEN_PHAN[phan.m]}: đúng ${phan.dung} trên ${phan.tong}.` : "Con đã làm hết 10 câu, kiên trì lắm!";
  const nhac = tt === "vung" ? "Cây của bài này đã nở hoa!" : dat && b?.ngayDat.length === 1 ? "Ngày khác làm thêm một lượt như thế này là cây nở hoa." : "Làm lại một lượt để cây lớn thêm nhé.";
  const loi = `Đúng ${dung} trên ${l.cau.length} câu. Thêm ${sao} sao. ${khen} ${nhac}`;
  useEffect(() => { if (be.lop === 1 && be.amThanh) doc?.(loi); }, [coDoc]); // eslint-disable-line
  return (
    <main className="trang ket-qua" data-lop={be.lop}>
      <div className="luong-ket-qua">
        <div className="ban-vui"><ConVat ma={be.conVat} co={92} /><Cay trangThai={tt} giong={bai.ma.charCodeAt(4)} co={108} lop="vua-tuoi" /></div>
        <ol aria-hidden="true">{l.ketQua.map((k, i) => <li key={i}><Cay trangThai={k.dung ? "dang-luyen" : "moi"} co={34} /></li>)}</ol>
      </div>
      <p className="ten-bai">{bai.ten}</p>
      <h1>Đúng {dung} trên {l.cau.length} câu</h1>
      <p className="nhan-sao"><Sao /> Thêm {sao} sao{doc && <button className="nut-tron" aria-label={anh ? "Đọc kết quả" : "Đọc to"} onClick={() => doc(loi)}><BieuTuong ten="loa" /></button>}</p>
      <ul className="nhan-xet">
        <li><BieuTuong ten="dung" /><span>{khen}</span></li>
        <li><BieuTuong ten="toi" /><span>{nhac}</span></li>
      </ul>
      <footer className="chan" data-ba={noiTheo || undefined}>
        <Link className="nut phu" to="/vuon">Về vườn</Link>
        {noiTheo && <Link className="nut phu" to={lamLai ? `/bai/${bai.ma}/lam` : `/bai/${sau.ma}`}>{lamLai ? "Làm lại" : "Bài tiếp theo"}</Link>}
        {noiTheo ? <Link className="nut chinh" to={`/bai/${bai.ma}?buoc=noi`}>Nói theo</Link>
          : lamLai ? <Link className="nut chinh" to={`/bai/${bai.ma}/lam`}>Làm lại bài này</Link> : <Link className="nut chinh" to={`/bai/${sau.ma}`}>Bài tiếp theo</Link>}
      </footer>
    </main>
  );
}
