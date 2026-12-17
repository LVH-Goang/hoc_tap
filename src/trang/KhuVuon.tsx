import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { BAI_THEO_LOP, chuDeCuaLop } from "../noi-dung";
import { ngayCua, denHan } from "../luyen-tap/lich-on";
import { MUC_TIEU_NGAY, TEN_TRANG_THAI, hetGio, trangThaiBai, type TrangThaiBai } from "../luyen-tap/luot";
import { BieuTuong, BinhTuoi, Cay, ConVat, Sao } from "../thanh-phan/Ve";
import { HetGio } from "../thanh-phan/TrangThai";
import { useBe } from "../vuon";
import { baiNenHoc } from "./bai-tiep";

/** Thanh chính của bé. Chặng 4 thêm "Trò chơi" và "Góc học"; mục chưa làm thì không hiện. */
function ThanhChinh() {
  return <nav className="thanh-chinh" aria-label="Thanh chính">
    <NavLink to="/vuon"><BieuTuong ten="vuon" co={30} />Vườn</NavLink>
    <NavLink to="/mon/toan"><BieuTuong ten="sach" co={30} />Bài học</NavLink>
  </nav>;
}

/** Trang chính: khu vườn, mỗi chủ đề một luống, mỗi bài một cây */
export function KhuVuon() {
  const { be, td, luuBe } = useBe();
  const homNay = ngayCua(new Date());
  const tiep = baiNenHoc(be.lop, td);
  const dangDo = td.luot && BAI_THEO_LOP[be.lop].some((b) => b.ma === td.luot!.maBai);
  const soCau = td.ngay[homNay]?.soCau ?? 0, dat = soCau >= MUC_TIEU_NGAY;
  const canOn = Object.values(td.on).filter((m) => denHan(m, homNay)).length;
  const bai = dangDo ? BAI_THEO_LOP[be.lop].find((b) => b.ma === td.luot!.maBai)! : tiep;
  const tt = trangThaiBai(td, bai.ma);
  const diToi = dangDo || td.bai[bai.ma]?.daHocGiang ? `/bai/${bai.ma}/lam` : `/bai/${bai.ma}`;
  const nghi = hetGio(be.phutMoiNgay, td, homNay);
  return (
    <main className="vuon co-thanh" data-lop={be.lop}>
      <ThanhChinh />
      <header className="dau-vuon">
        <Link to="/" className="ten-be" aria-label={`${be.bietDanh}, đổi bé khác`}><ConVat ma={be.conVat} co={52} /><b>{be.bietDanh}</b></Link>
        <span className="so-sao" aria-label={`${td.sao} sao`}><Sao />{td.sao}</span>
        <button className="nut-tron" aria-pressed={be.amThanh} aria-label={be.amThanh ? "Tắt âm thanh" : "Bật âm thanh"} onClick={() => luuBe({ ...be, amThanh: !be.amThanh })}><BieuTuong ten={be.amThanh ? "loa" : "loa-tat"} /></button>
      </header>
      <section className="troi" aria-label="Học tiếp">
        <svg className="canh-troi" viewBox="0 0 1200 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
          <circle cx="880" cy="70" r="42" fill="#F6B73C" />
          <path d="M420 92c0-22 30-28 40-10 14-14 44-4 40 16 20 0 22 26 2 26h-88c-22 0-20-32 6-32zM640 150c0-16 22-20 30-8 10-10 32-2 28 12 16 0 16 20 0 20h-62c-16 0-14-24 4-24z" fill="#FCFEFA" />
          <path d="M0 250c180-80 380-70 560-20s420 40 640-40v130H0z" fill="#8DBBA8" /><path d="M0 290c240-50 460-40 700-10s360 10 500-20v60H0z" fill="#5C9A82" />
        </svg>
        {nghi ? <HetGio /> : <div className="hoc-tiep">
          <div className="cay-dang-hoc"><ConVat ma={be.conVat} co={104} /><Cay trangThai={tt} giong={bai.ma.charCodeAt(4)} co={104} /></div>
          <div className="bang-go">
            <p>{bai.ten}</p>
            <Link className="nut chinh to" to={diToi}>{td.bai[bai.ma] || dangDo ? "Học tiếp" : "Bắt đầu học"}<BieuTuong ten="toi" co={30} /></Link>
          </div>
        </div>}
      </section>
      <section className="dat-vuon">
        <div className="muc-tieu">
          <BinhTuoi />
          <div><b>{dat ? "Vườn hôm nay đã đủ nước!" : `Hôm nay: ${soCau}/${MUC_TIEU_NGAY} câu`}</b>
            <span className="vach" role="progressbar" aria-label="Mục tiêu hôm nay" aria-valuemin={0} aria-valuemax={MUC_TIEU_NGAY} aria-valuenow={Math.min(soCau, MUC_TIEU_NGAY)}><i style={{ width: `${Math.min(100, (soCau / MUC_TIEU_NGAY) * 100)}%` }} /></span>
            {canOn > 0 && <span>Có {canOn} kiểu câu cần ôn lại</span>}</div>
        </div>
        <h1>Vườn Toán lớp {be.lop}</h1>
        <ul className="cac-luong">
          {chuDeCuaLop(be.lop).map(({ ten, bai: ds }, k) => (
            <li key={ten}><Link className="luong" to={`/mon/toan#luong-${k}`}>
              <span className="hang-cay">{ds.map((b, i) => <Cay key={b.ma} trangThai={trangThaiBai(td, b.ma)} giong={i + k} co={50} />)}</span>
              <span className="dat"><span className="bien">{ten}</span></span>
            </Link></li>
          ))}
        </ul>
      </section>
    </main>
  );
}

/** Bỏ dấu để gõ "phan so" vẫn tìm được "Phân số" */
const boDau = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").trim();

/** Danh sách bài theo chủ đề và trạng thái. Lớp 3–5 có thêm ô tìm và lọc. */
export function DanhSachBai() {
  const { be, td } = useBe();
  const { hash } = useLocation();
  const tiep = baiNenHoc(be.lop, td);
  const [tim, datTim] = useState(""), [loc, datLoc] = useState<TrangThaiBai | "tat-ca">("tat-ca");
  const khop = chuDeCuaLop(be.lop).map((c, k) => ({ ...c, k, bai: c.bai.map((b, i) => ({ b, i, tt: trangThaiBai(td, b.ma) })).filter(({ b, tt }) => (loc === "tat-ca" || tt === loc) && boDau(`${b.ten} ${c.ten}`).includes(boDau(tim))) })).filter((c) => c.bai.length);
  useEffect(() => { if (hash) document.querySelector(hash)?.scrollIntoView(); }, [hash]);
  return (
    <main className="trang ds-bai co-thanh" data-lop={be.lop}>
      <ThanhChinh />
      <h1>Toán lớp {be.lop}</h1>
      {be.lop >= 3 && <form className="tim-bai" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="o-tim"><BieuTuong ten="tim" /><span className="an">Tìm bài</span><input type="search" value={tim} placeholder="Tìm bài" autoComplete="off" onChange={(e) => datTim(e.target.value)} /></label>
        <fieldset className="loc"><legend className="an">Lọc theo trạng thái</legend>
          {(["tat-ca", "moi", "dang-luyen", "vung"] as const).map((x) => <label key={x}><input type="radio" name="loc" checked={loc === x} onChange={() => datLoc(x)} /><span>{x === "tat-ca" ? "Tất cả" : TEN_TRANG_THAI[x]}</span></label>)}</fieldset>
      </form>}
      {!khop.length && <div className="khong-thay" role="status"><Cay trangThai="moi" co={72} /><p>Không có bài nào như vậy.</p><button className="nut phu" onClick={() => { datTim(""); datLoc("tat-ca"); }}>Xem tất cả bài</button></div>}
      {khop.map(({ ten, bai, k }) => (
        <section key={ten} id={`luong-${k}`} className="luong-bai">
          <h2><span className="bien">{ten}</span></h2>
          <ul>{bai.map(({ b, i, tt }) => {
            return <li key={b.ma}><Link to={`/bai/${b.ma}`} className={b.ma === tiep.ma ? "nen-hoc" : ""}>
              <Cay trangThai={tt} giong={i + k} co={50} />
              <span><b>{b.ten}</b><span className={`tt tt-${tt}`}>{b.ma === tiep.ma ? "Nên học bài này" : TEN_TRANG_THAI[tt]}</span></span>
              <BieuTuong ten="toi" />
            </Link></li>;
          })}</ul>
        </section>
      ))}
    </main>
  );
}
