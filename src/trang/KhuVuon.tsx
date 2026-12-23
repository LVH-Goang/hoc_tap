import { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router";
import { DauVuon } from "../thanh-phan/DauVuon";
import { CanhDo, ChauCay, DoiDoTrangTri } from "../thanh-phan/TrangTri";
import type { Lop } from "../kieu";
import type { TienDo } from "../luu-tru/kieu-luu";
import { baiCuaLop, chuDeCuaLop, monCuaBai, monCuaLop, type Mon } from "../noi-dung";
import { ngayCua, denHan } from "../luyen-tap/lich-on";
import { NGUON } from "../luyen-tap/nguon";
import { MUC_TIEU_NGAY, TEN_TRANG_THAI, chiCoCauNghe, hetGio, trangThaiBai, type TrangThaiBai } from "../luyen-tap/luot";
import { BieuTuong, BinhTuoi, Cay, ConVat } from "../thanh-phan/Ve";
import { useGiong } from "../thanh-phan/am-thanh";
import { HetGio } from "../thanh-phan/TrangThai";
import { NhomChon, type MucChon } from "../thanh-phan/NhomChon";
import { useBe } from "../vuon";
import { baiNenHoc } from "./bai-tiep";
import { TEN_MON, TEN_NGAN, monDangHoc, nhoMon, trangThaiChuDe } from "./mon";
import "./vuon.css";

/** Nút chọn môn (chỉ môn lớp này có bài). Ở danh sách bài là link, ở vườn là nút bấm tại chỗ. */
const HINH: Record<Mon, Parameters<typeof BieuTuong>[0]["ten"]> = { toan: "cong", "tieng-viet": "sach", "tieng-anh": "chu-abc", "tu-nhien-xa-hoi": "dia-cau", "khoa-hoc": "binh", "tin-hoc": "may-tinh" };
const mucMon = (lop: Lop, lienKet?: boolean): MucChon<Mon>[] => monCuaLop(lop).map((m) => ({
  giaTri: m, du_lieu: m, den: lienKet ? `/mon/${m}` : undefined,
  tenDayDu: TEN_NGAN[m] === TEN_MON[m] ? undefined : TEN_MON[m],
  noiDung: <><BieuTuong ten={HINH[m]} co={26} />{TEN_NGAN[m] === TEN_MON[m] ? <span>{TEN_MON[m]}</span> : <><span className="ten-dai">{TEN_MON[m]}</span><span className="ten-ngan">{TEN_NGAN[m]}</span></>}</>,
}));

/** Bài hiện ngay trong luống ở màn rộng: nhiều nhất 4; dài hơn thì còn 3, luôn có bài nên học */
function baiTrongLuong<T extends { ma: string }>(ds: T[], nen: string): T[] {
  if (ds.length <= 4) return ds;
  const dau = Math.max(0, Math.min(ds.findIndex((b) => b.ma === nen) - 1, ds.length - 3));
  return ds.slice(dau, dau + 3);
}

/** Phong cảnh sau bạn vật và cây đang học, chỉ để ngắm */
const CanhThe = () => <svg className="canh-the" viewBox="0 0 320 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <circle cx="272" cy="42" r="22" fill="#F6B73C" />
  <path d="M38 58c0-14 19-18 25-6 9-9 28-3 25 10 13 0 14 17 1 17H35c-14 0-12-21 3-21z" fill="#FCFEFA" />
  <path d="M0 140c60-40 130-36 190-12s90 12 130-14v86H0z" fill="#8DBBA8" />
  <path d="M0 168c70-26 150-20 220-6s70 4 100-6v44H0z" fill="#5C9A82" />
  {[[34, 174, "#FCFEFA"], [66, 184, "#F6B73C"], [240, 176, "#FCFEFA"], [270, 184, "#D9482F"]].map(([x, y, mau]) => <g key={x}><circle cx={x} cy={y} r="6" fill={String(mau)} /><circle cx={x} cy={y} r="2" fill="#8A5A3C" /></g>)}
</svg>;

/** Bài được đánh dấu, giống nhau ở Vườn và Bài học: bài đang làm dở của môn (lượt hiện tại, hoặc lượt đã cất), không có thì bài nên học */
function baiDanhDau(lop: Lop, td: TienDo, mon: Mon) {
  const cuaMon = baiCuaLop(lop, mon);
  const maDo = [td.luot?.maBai, ...Object.keys(td.luotDo)].find((m) => cuaMon.some((b) => b.ma === m));
  const bai = cuaMon.find((b) => b.ma === maDo) ?? baiNenHoc(lop, td, mon);
  return { bai, maDo, chu: maDo ? "Đang làm dở" : "Nên học bài này" };
}

/** Trang chính: khu vườn, mỗi chủ đề một luống, mỗi bài một cây */
export function KhuVuon() {
  const { be, td } = useBe();
  const homNay = ngayCua(new Date());
  const [, veLai] = useState(0);
  // Chủ đề nào đang mở hết các bài (số thứ tự luống). Đổi môn thì gập lại
  const [mo, datMo] = useState<{ mon: Mon; k: number[] }>({ mon: monDangHoc(be, td), k: [] });
  const mon = monDangHoc(be, td);
  const dangMo = mo.mon === mon ? mo.k : [];
  const bat = (k: number) => datMo({ mon, k: dangMo.includes(k) ? dangMo.filter((x) => x !== k) : [...dangMo, k] });
  // Máy không có giọng Tiếng Anh thì mục ôn chỉ gồm câu nghe được để dành, không đếm
  const { trangThai: giong } = useGiong();
  const { bai, maDo, chu } = baiDanhDau(be.lop, td, mon);
  const soCau = td.ngay[homNay]?.soCau ?? 0, dat = soCau >= MUC_TIEU_NGAY;
  // Chỉ đếm đúng môn đang xem, và bỏ mẫu câu đã không còn (lượt mới không ôn được)
  const canOn = Object.values(td.on).filter((m) => monCuaBai(m.maBai) === mon && NGUON[m.maBai]?.mau[m.mucDo][m.mau] && denHan(m, homNay) && !(mon === "tieng-anh" && giong === "khong" && chiCoCauNghe(m))).length;
  const tt = trangThaiBai(td, bai.ma);
  const dangLam = td.luot?.maBai === bai.ma ? td.luot : td.luotDo[bai.ma];
  const daHoc = Object.values(td.bai).filter((b) => b.daHocGiang || b.soLuot > 0).length;
  const diToi = NGUON[bai.ma] && (maDo || td.bai[bai.ma]?.daHocGiang) ? `/bai/${bai.ma}/lam` : `/bai/${bai.ma}`;
  const nghi = hetGio(be.phutMoiNgay, td, homNay);
  return (
    <main className="vuon san co-thanh" data-lop={be.lop}>
      <DauVuon mon={mon} />
      {monCuaLop(be.lop).length > 1 && <NhomChon nhan="Chọn môn" lop="mon-chon" giaTri={mon} muc={mucMon(be.lop)} onChon={(m) => { nhoMon(be.id, m); veLai((n) => n + 1); }} />}
      <div className="than-vuon">
      <section className="troi" aria-label="Học tiếp">
        <svg className="mat-troi" viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="42" fill="#F6B73C" /></svg>
        <svg className="may" viewBox="396 66 128 62" aria-hidden="true"><path d="M420 92c0-22 30-28 40-10 14-14 44-4 40 16 20 0 22 26 2 26h-88c-22 0-20-32 6-32z" fill="#FCFEFA" /></svg>
        <svg className="doi" viewBox="0 200 1200 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 250c180-80 380-70 560-20s420 40 640-40v130H0z" fill="#8DBBA8" /><path d="M0 290c240-50 460-40 700-10s360 10 500-20v60H0z" fill="#5C9A82" />
        </svg>
        {nghi ? <HetGio /> : <div className="hoc-tiep">
          <div className="cay-dang-hoc"><CanhThe /><CanhDo /><ConVat ma={be.conVat} co={104} /><ChauCay><Cay trangThai={tt} giong={bai.ma.charCodeAt(4)} co={104} /></ChauCay></div>
          <div className="bang-go">
            <p>{bai.ten}</p>
            <p className="tien-do-bai">{TEN_MON[mon]} · {dangLam ? `câu ${Math.min(dangLam.viTri + 1, dangLam.cau.length)}/${dangLam.cau.length}` : TEN_TRANG_THAI[tt]}</p>
            <Link className="nut chinh to" to={diToi}>{td.bai[bai.ma] || maDo ? "Học tiếp" : "Bắt đầu học"}<BieuTuong ten="toi" co={30} /></Link>
          </div>
        </div>}
      </section>
      <section className="dat-vuon">
        <div className="cot-phu">
        <div className="muc-tieu">
          <BinhTuoi />
          <div><b>{dat ? "Vườn hôm nay đã đủ nước!" : `Hôm nay: ${soCau}/${MUC_TIEU_NGAY} câu`}</b>
            <span className="phan-thuong">{dat ? "Mỗi câu làm đúng vẫn được 1 sao." : `Làm đủ ${MUC_TIEU_NGAY} câu, mỗi câu đúng được 1 sao.`}</span>
            <span className="vach" role="progressbar" aria-label="Mục tiêu hôm nay" aria-valuemin={0} aria-valuemax={MUC_TIEU_NGAY} aria-valuenow={Math.min(soCau, MUC_TIEU_NGAY)}><i style={{ width: `${Math.min(100, (soCau / MUC_TIEU_NGAY) * 100)}%` }} /></span>
            {canOn > 0 && <span>Có {canOn} kiểu câu cần ôn lại</span>}</div>
        </div>
        <DoiDoTrangTri />
        </div>
        <div className="cot-chu-de">
        <div className="dau-ds">
          <h1>Vườn {TEN_MON[mon]} lớp {be.lop}</h1>
          <Link className={`loi-vao-de${daHoc < 3 ? " nhe" : ""}`} to="/de-kiem-tra">
            <HinhDe />
            <span><b>Đề kiểm tra</b><span>Thử sức của em</span></span>
            <BieuTuong ten="toi" co={22} />
          </Link>
        </div>
        <ul className="cac-luong">
          {chuDeCuaLop(be.lop, mon).map(({ ten, bai: ds }, k) => {
            const coMo = dangMo.includes(k), hien = coMo ? ds : baiTrongLuong(ds, bai.ma);
            const vung = ds.filter((b) => trangThaiBai(td, b.ma) === "vung").length;
            return <li key={ten} data-mau={k % 4} data-mo={coMo || undefined}>
              <button type="button" className="luong" aria-expanded={coMo} aria-label={`${ten}, ${vung}/${ds.length} bài vững`} onClick={() => bat(k)}>
                <span className="hang-cay">{ds.map((b, i) => <Cay key={b.ma} trangThai={trangThaiBai(td, b.ma)} giong={i + k} co={50} />)}</span>
                <span className="hoa-chu-de" aria-hidden="true"><Cay trangThai={trangThaiChuDe(td, ds)} giong={k} co={30} /></span>
                <span className="dat"><span className="bien">{ten}</span></span>
                <span className="dem">Đã thuộc {vung}/{ds.length} bài<i><b style={{ width: `${(vung / ds.length) * 100}%` }} /></i></span>
              </button>
              <ul className="bai-luong">{hien.map((b) => {
                const t = trangThaiBai(td, b.ma), nen = b.ma === bai.ma;
                return <li key={b.ma}><Link to={`/bai/${b.ma}`} className={nen ? "nen-hoc" : ""}>
                  <span className="o-cay"><Cay trangThai={t} giong={ds.indexOf(b) + k} co={34} /></span>
                  <span className="chu"><b>{b.ten}</b><span className="tt">{nen ? chu : TEN_TRANG_THAI[t]}</span></span>
                  <BieuTuong ten="toi" co={18} />
                </Link></li>;
              })}</ul>
              {ds.length > baiTrongLuong(ds, bai.ma).length && <button type="button" className="xem-ca" aria-expanded={coMo} aria-label={`${coMo ? "Thu gọn" : `Xem cả ${ds.length} bài`}, chủ đề ${ten}`} onClick={() => bat(k)}>{coMo ? "Thu gọn" : `Xem cả ${ds.length} bài`}<BieuTuong ten={coMo ? "len" : "xuong"} co={20} /></button>}
            </li>;
          })}
        </ul>
        </div>
      </section>
      </div>
      <svg className="doi-chan" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 62C220 4 420 14 640 52s390 30 560-24v92H0z" fill="#8DBBA8" /><path d="M0 100C260 56 520 62 760 90s320 14 440-14v44H0z" fill="#5C9A82" />
      </svg>
    </main>
  );
}

/** Tờ đề có dấu đúng và ngôi sao, cho lối vào Đề kiểm tra */
const HinhDe = () => <svg width="52" height="52" viewBox="0 0 56 56" fill="#FCFEFA" stroke="#17324D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
  <rect x="8" y="6" width="34" height="44" rx="5" />
  <path d="M15 18l3 3 5-6M28 19h8M15 30l3 3 5-6M28 31h8M15 42h13" fill="none" />
  <path d="M43 31l3.6 7.4 8 1.1-5.8 5.6 1.4 7.9-7.2-3.8-7.2 3.8 1.4-7.9-5.8-5.6 8-1.1z" fill="#F6B73C" />
</svg>;

/** Bỏ dấu để gõ "phan so" vẫn tìm được "Phân số" */
const boDau = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").trim();

/** Danh sách bài theo chủ đề và trạng thái. Lớp 3–5 có thêm ô tìm và lọc. */
export function DanhSachBai() {
  const mon = useLocation().pathname.split("/")[2] as Mon;
  // Đổi môn bằng cách nào (biển, nút Back) thì ô tìm và bộ lọc cũng trở về như lúc đầu
  return <DanhSachMon key={mon} mon={mon} />;
}

function DanhSachMon({ mon }: { mon: Mon }) {
  const { be, td } = useBe();
  const { hash } = useLocation();
  const { bai: danhDau, chu } = baiDanhDau(be.lop, td, mon);
  const [tim, datTim] = useState(""), [loc, datLoc] = useState<TrangThaiBai | "tat-ca">("tat-ca");
  const khop = chuDeCuaLop(be.lop, mon).map((c, k) => ({ ...c, k, bai: c.bai.map((b, i) => ({ b, i, tt: trangThaiBai(td, b.ma) })).filter(({ b, tt }) => (loc === "tat-ca" || tt === loc) && boDau(`${b.ten} ${c.ten}`).includes(boDau(tim))) })).filter((c) => c.bai.length);
  useEffect(() => { if (hash) document.querySelector(hash)?.scrollIntoView(); }, [hash]);
  if (!monCuaLop(be.lop).includes(mon)) return <Navigate to="/mon/toan" replace />;
  nhoMon(be.id, mon);
  return (
    <main className="trang ds-bai san co-thanh" data-lop={be.lop}>
      <DauVuon mon={mon} />
      {monCuaLop(be.lop).length > 1 && <nav aria-label="Chọn môn">
        <NhomChon nhan="Môn học" lop="mon-chon" giaTri={mon} muc={mucMon(be.lop, true)} />
      </nav>}
      <div className="dau-ds">
        <h1>{TEN_MON[mon]} lớp {be.lop}</h1>
        {/* Đề kiểm tra chưa có môn Tiếng Anh */}
        {mon !== "tieng-anh" && <Link className="loi-vao-de" to="/de-kiem-tra">
          <HinhDe />
          <span><b>Đề kiểm tra</b><span>Thử sức của em</span></span>
          <BieuTuong ten="toi" co={22} />
        </Link>}
      </div>
      {be.lop >= 3 && <form className="tim-bai" role="search" onSubmit={(e) => e.preventDefault()}>
        <label className="o-tim"><BieuTuong ten="tim" /><span className="an">Tìm bài</span><input type="search" value={tim} placeholder="Tìm bài" autoComplete="off" onChange={(e) => datTim(e.target.value)} /></label>
        <fieldset className="loc"><legend className="an">Lọc theo trạng thái</legend>
          {(["tat-ca", "moi", "dang-luyen", "vung"] as const).map((x) => <label key={x}><input type="radio" name="loc" checked={loc === x} onChange={() => datLoc(x)} /><span>{x === "tat-ca" ? "Tất cả" : TEN_TRANG_THAI[x]}</span></label>)}</fieldset>
      </form>}
      {!khop.length && <div className="khong-thay" role="status"><Cay trangThai="moi" co={72} /><p>Không có bài nào như vậy.</p><button className="nut phu" onClick={() => { datTim(""); datLoc("tat-ca"); }}>Xem tất cả bài</button></div>}
      <div className="cac-chu-de">
      {khop.map(({ ten, bai, k }) => {
        const ds = chuDeCuaLop(be.lop, mon)[k].bai, vung = ds.filter((x) => trangThaiBai(td, x.ma) === "vung").length;
        return (
          <section key={ten} id={`luong-${k}`} className="luong-bai" data-mau={k % 4}>
            <div className="dau-cd">
              <span className="hoa-chu-de" aria-hidden="true"><Cay trangThai="vung" giong={k} co={30} /></span>
              <h2><span className="bien">{ten}</span></h2>
              <span className="dem">{vung}/{ds.length} vững<i><b style={{ width: `${(vung / ds.length) * 100}%` }} /></i></span>
            </div>
            <ul>{bai.map(({ b, i, tt }) => {
              return <li key={b.ma}><Link to={`/bai/${b.ma}`} className={b.ma === danhDau.ma ? "nen-hoc" : ""}>
                <span className="o-cay"><Cay trangThai={tt} giong={i + k} co={34} /></span>
                <span className="chu"><b>{b.ten}</b><span className={`tt tt-${tt}`}>{b.ma === danhDau.ma ? chu : TEN_TRANG_THAI[tt]}</span></span>
                <BieuTuong ten="toi" co={20} />
              </Link></li>;
            })}</ul>
          </section>
        );
      })}
      </div>
    </main>
  );
}
