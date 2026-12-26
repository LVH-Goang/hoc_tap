import { useState } from "react";
import { Link } from "react-router";
import { BaiGiaoCuaBe } from "../thanh-phan/BaiGiao";
import { KeHoachHomNay } from "../thanh-phan/KeHoachHomNay";
import { DaiTieuDe } from "../thanh-phan/DaiTieuDe";
import { DauVuon } from "../thanh-phan/DauVuon";
import { CanhDo, ChauCay, DoiDoTrangTri } from "../thanh-phan/TrangTri";
import type { Lop } from "../kieu";
import { docDauVao, type DauVaoLuu } from "../luu-tru/ke-hoach-ngay";
import type { TienDo } from "../luu-tru/kieu-luu";
import { baiGoiY } from "../luyen-tap/ke-hoach";
import { BAI, baiCuaLop, chuDeCuaLop, monCuaLop, thieuNoiDung, type Mon } from "../noi-dung";
import { ngayCua } from "../luyen-tap/lich-on";
import { NGUON } from "../luyen-tap/nguon";
import { MUC_TIEU_NGAY, TEN_TRANG_THAI, demOnTheoMon, hetGio, trangThaiBai } from "../luyen-tap/luot";
import { BieuTuong, Cay, ConVat, VatG } from "../thanh-phan/Ve";
import { useGiong } from "../thanh-phan/am-thanh";
import { HetGio } from "../thanh-phan/TrangThai";
import { NhomChon, type MucChon } from "../thanh-phan/NhomChon";
import { useKhoaBai } from "../goi-hoc";
import type { XetKhoa } from "../luyen-tap/khoa-goi";
import { useBe } from "../vuon";
import { TEN_MON, TEN_NGAN, monDangHoc, nhoMon } from "./mon";
import "./vuon.css";

/** Hình của ô chủ đề, lần lượt theo thứ tự luống */
const HINH_CHU_DE = ["tao", "ca", "hoa", "bong", "la", "ca-rot"];

/** Nút chọn môn (chỉ môn lớp này có bài) */
const HINH: Record<Mon, Parameters<typeof BieuTuong>[0]["ten"]> = { toan: "cong", "tieng-viet": "sach", "tieng-anh": "chu-abc", "tu-nhien-xa-hoi": "dia-cau", "khoa-hoc": "binh", "tin-hoc": "may-tinh" };
const mucMon = (lop: Lop): MucChon<Mon>[] => monCuaLop(lop).map((m) => ({
  giaTri: m, du_lieu: m,
  tenDayDu: TEN_NGAN[m] === TEN_MON[m] ? undefined : TEN_MON[m],
  noiDung: <><BieuTuong ten={HINH[m]} co={24} />{TEN_NGAN[m] === TEN_MON[m] ? <span>{TEN_MON[m]}</span> : <><span className="ten-dai">{TEN_MON[m]}</span><span className="ten-ngan">{TEN_NGAN[m]}</span></>}</>,
}));

/** Bài hiện ngay trong luống ở màn rộng: nhiều nhất 4; dài hơn thì còn 3, luôn có bài nên học */
function baiTrongLuong<T extends { ma: string }>(ds: T[], nen: string): T[] {
  if (ds.length <= 4) return ds;
  const dau = Math.max(0, Math.min(ds.findIndex((b) => b.ma === nen) - 1, ds.length - 3));
  return ds.slice(dau, dau + 3);
}

/** Bài được đánh dấu, giống nhau ở Vườn và Bài học: bài đang làm dở của môn (lượt hiện tại, hoặc lượt đã cất), không có thì bài nên học */
function baiDanhDau(lop: Lop, td: TienDo, mon: Mon, dv: DauVaoLuu | null, khoa: XetKhoa) {
  const cuaMon = baiCuaLop(lop, mon);
  // Bài dở mà nay cần gói và máy không có nội dung thì không mời làm tiếp
  // Lượt ôn mượn mã của câu đầu tiên: không phải bài đó đang dở
  const maDo = [td.luot?.loai === "on" ? undefined : td.luot?.maBai, ...Object.keys(td.luotDo).filter((m) => td.luotDo[m].loai !== "on")].find((m) => m && !(khoa(m) && thieuNoiDung(m)) && (cuaMon.some((b) => b.ma === m) || dv?.hong[mon]?.includes(m)));
  const bai = (maDo && BAI[maDo]) || baiGoiY(lop, td, mon, dv, khoa);
  return { bai, maDo, chu: maDo ? "Đang làm dở" : "Nên học bài này" };
}

/** Trang chính: mỗi chủ đề một thẻ, mỗi bài một cây lớn theo bài học */
export function KhuVuon() {
  const { be, td } = useBe(), khoa = useKhoaBai();
  const homNay = ngayCua(new Date());
  const [, veLai] = useState(0);
  // Chủ đề nào đang mở hết các bài (số thứ tự luống). Đổi môn thì gập lại
  const [mo, datMo] = useState<{ mon: Mon; k: number[] }>({ mon: monDangHoc(be, td), k: [] });
  const mon = monDangHoc(be, td);
  const dangMo = mo.mon === mon ? mo.k : [];
  const bat = (k: number) => datMo({ mon, k: dangMo.includes(k) ? dangMo.filter((x) => x !== k) : [...dangMo, k] });
  // Máy không có giọng Tiếng Anh thì mục ôn chỉ gồm câu nghe được để dành, không đếm
  const { trangThai: giong } = useGiong();
  const { bai, maDo, chu } = baiDanhDau(be.lop, td, mon, docDauVao(be.id), khoa);
  const soCau = td.ngay[homNay]?.soCau ?? 0, dat = soCau >= MUC_TIEU_NGAY;
  const { tong: tongOn } = demOnTheoMon(td, be.lop, homNay, giong === "khong");
  const tt = trangThaiBai(td, bai.ma);
  const dangLam = td.luot?.maBai === bai.ma && td.luot.loai !== "on" ? td.luot : maDo ? td.luotDo[bai.ma] : undefined;
  const diToi = NGUON[bai.ma] && (maDo || td.bai[bai.ma]?.daHocGiang) ? `/bai/${bai.ma}/lam` : `/bai/${bai.ma}`;
  const nghi = hetGio(be.phutMoiNgay, td, homNay);
  const phan = Math.min(1, soCau / MUC_TIEU_NGAY);
  return (
    <main className="trang san co-thanh khung-rong vuon" data-lop={be.lop} data-mon={mon}>
      <DauVuon mon={mon} />
      <DaiTieuDe mon={mon} nhan={`Vườn của em · Lớp ${be.lop}`} tieuDe={<><span className="an">Vườn </span>{TEN_MON[mon]}<span className="an"> lớp {be.lop}</span></>}>
        <Link className="nut v-de" to={`/de-kiem-tra?mon=${mon}`}><HinhDe />Đề kiểm tra<BieuTuong ten="toi" co={20} /></Link>
      </DaiTieuDe>
      {monCuaLop(be.lop).length > 1 && <NhomChon nhan="Chọn môn" lop="mon-chon" giaTri={mon} muc={mucMon(be.lop)} onChon={(m) => { nhoMon(be.id, m); veLai((n) => n + 1); }} />}
      <div className="v-khu">
        <section className="v-hoc-tiep" aria-label="Học tiếp">
          {nghi ? <HetGio /> : <>
            <div className="cay-dang-hoc"><CanhDo /><ConVat ma={be.conVat} co={150} /><ChauCay><Cay trangThai={tt} giong={bai.ma.charCodeAt(4)} co={120} /></ChauCay></div>
            <div className="v-loi">
              <p className="nhan-hoa">{maDo ? "Đang làm dở" : "Bài nên học"}</p>
              <p className="v-ten">{bai.ten}</p>
              <p className="tien-do-bai">{bai.lop < be.lop ? `Bài lớp ${bai.lop} · ` : ""}{dangLam ? `Đang ở câu ${Math.min(dangLam.viTri + 1, dangLam.cau.length)}/${dangLam.cau.length}` : TEN_TRANG_THAI[tt]}</p>
              <Link className="nut cam to" to={diToi}>{td.bai[bai.ma] || maDo ? "Học tiếp" : "Bắt đầu học"}<BieuTuong ten="toi" co={28} /></Link>
            </div>
          </>}
        </section>
        <BaiGiaoCuaBe />
        <section className="v-chu-de" aria-labelledby="v-cd">
          <h2 id="v-cd">Các chủ đề</h2>
          <ul className="cac-luong">
            {chuDeCuaLop(be.lop, mon).map(({ ten, bai: ds }, k) => {
              const coMo = dangMo.includes(k), ngan = baiTrongLuong(ds, bai.ma), hien = coMo ? ds : ngan;
              const vung = ds.filter((b) => trangThaiBai(td, b.ma) === "vung").length;
              return <li key={ten} className="the-khoi" data-mo={coMo || undefined}>
                <button type="button" className="luong" aria-expanded={coMo} aria-label={`${ten}, ${vung}/${ds.length} bài vững`} onClick={() => bat(k)}>
                  <span className="v-hinh" aria-hidden="true"><svg viewBox="0 0 48 48"><VatG ma={HINH_CHU_DE[k % HINH_CHU_DE.length]} /></svg></span>
                  <span className="v-ten-cd">{ten}</span>
                  <span className="v-mui"><BieuTuong ten={coMo ? "len" : "xuong"} co={22} /></span>
                  <span className="dem"><span className="vach"><i style={{ width: `${(vung / ds.length) * 100}%` }} /></span><span>Đã thuộc <span className="lien">{vung}/{ds.length} bài</span></span></span>
                </button>
                <ul className="bai-luong">{hien.map((b) => {
                  const t = trangThaiBai(td, b.ma), nen = b.ma === bai.ma, khoaBai = !nen && khoa(b.ma);
                  return <li key={b.ma}><Link to={`/bai/${b.ma}`} className={nen ? "nen-hoc" : ""} data-khoa={khoaBai || undefined}>
                    <span className="o-cay"><Cay trangThai={t} giong={ds.indexOf(b) + k} co={34} /></span>
                    <span className="chu"><b>{b.ten}</b><span className={`tt tt-${t}`}>{nen ? chu : khoaBai ? "Cần gói học" : TEN_TRANG_THAI[t]}</span></span>
                    <BieuTuong ten={khoaBai ? "khoa" : "toi"} co={khoaBai ? 24 : 20} />
                  </Link></li>;
                })}</ul>
                {ds.length > ngan.length && <button type="button" className="xem-ca" aria-expanded={coMo} aria-label={`${coMo ? "Thu gọn" : `Xem cả ${ds.length} bài`}, chủ đề ${ten}`} onClick={() => bat(k)}>{coMo ? "Thu gọn" : `Xem cả ${ds.length} bài`}</button>}
              </li>;
            })}
          </ul>
        </section>
        <aside className="v-phu" aria-label="Hôm nay của em">
          {!nghi && <KeHoachHomNay onCon={tongOn} boNghe={giong === "khong"} />}
          <div className="the-khoi gon muc-tieu">
            <span className="v-vong" role="progressbar" aria-label="Mục tiêu hôm nay" aria-valuemin={0} aria-valuemax={MUC_TIEU_NGAY} aria-valuenow={Math.min(soCau, MUC_TIEU_NGAY)}>
              <svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="33" /><circle cx="40" cy="40" r="33" pathLength="100" strokeDasharray={`${phan * 100} 100`} opacity={phan ? 1 : 0} /></svg>
              <b aria-hidden="true">{dat ? <BieuTuong ten="dung" co={34} /> : soCau}</b>
            </span>
            <div><b>{dat ? "Vườn hôm nay đã đủ nước!" : `Hôm nay: ${soCau}/${MUC_TIEU_NGAY} câu`}</b>
              <span className="phan-thuong">{dat ? "Đúng ngay lần đầu vẫn được 1 sao." : "Đúng ngay lần đầu được 1 sao."}</span></div>
          </div>
          <div className="the-khoi gon v-do"><DoiDoTrangTri /></div>
        </aside>
      </div>
    </main>
  );
}

/** Tờ đề có dấu đúng, cho lối vào Đề kiểm tra */
const HinhDe = () => <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6zM15 3v4h4M9 12l1.500 1.500L13 11M9 17.500h6" /></svg>;
