/** Góc phụ huynh: mục tiêu tuần và bài giao cho một bé. Chỉ là gợi ý, không khoá gì; lưu trên máy này. */
import { useEffect, useId, useState } from "react";
import { soNgayHocTuan, tuanHoc } from "../luyen-tap/thanh-tich";
import { ngayCua } from "../luyen-tap/lich-on";
import { TOI_DA_GIAO, daXongBaiGiao, docGiaoBai, docMucTieuTuan, ghiGiaoBai, ghiMucTieuTuan, type BaiGiao } from "../luu-tru/ke-hoach-ngay";
import type { Be, TienDo } from "../luu-tru/kieu-luu";
import { BAI, chuDeCuaLop, monCuaBai, monCuaLop, type Mon } from "../noi-dung";
import { TEN_MON } from "../trang/mon";
import { useVuon } from "../vuon";
import { NhomChon } from "./NhomChon";
import { Bt, DongLoi } from "./PhuHuynh";

const LOI_GHI = "Máy chưa lưu được, thử lại nhé.";
const vietNgay = (ngay: string) => { const [, t, n] = ngay.split("-"); return `${Number(n)}/${Number(t)}`; };

/** Phải đặt `key` theo mã bé để không lẫn dữ liệu của bé trước */
export function PhViecCuaBe({ be }: { be: Be }) {
  const { docTienDoBe } = useVuon();
  const [td, datTd] = useState<TienDo | null>(null);
  const [loi, datLoi] = useState(false), [lan, datLan] = useState(0);
  useEffect(() => {
    let con = true;
    datLoi(false);
    docTienDoBe(be.id).then((x) => { if (con) datTd(x); }, () => { if (con) datLoi(true); });
    return () => { con = false; };
  }, [be.id, lan]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loi) return (
    <section className="khung-ph" aria-label="Giao bài và mục tiêu tuần">
      <h2>Giao bài và mục tiêu tuần</h2>
      <DongLoi>Máy chưa đọc được việc học của {be.bietDanh}.</DongLoi>
      <button type="button" className="nut" onClick={() => datLan((n) => n + 1)}>Thử lại</button>
    </section>
  );
  if (!td) return <section className="khung-ph"><p role="status">Đang mở…</p></section>;
  return <>
    <MucTieu be={be} td={td} />
    <GiaoBai be={be} td={td} />
  </>;
}

function MucTieu({ be, td }: { be: Be; td: TienDo }) {
  const [muc, datMuc] = useState(() => docMucTieuTuan(be.id) ?? 0);
  const [loi, datLoi] = useState("");
  const homNay = ngayCua(new Date());
  const soNgay = soNgayHocTuan(td, homNay);
  const dat = muc > 0 && soNgay >= muc;
  const chon = (m: number) => {
    ghiMucTieuTuan(be.id, m || null);
    const da = docMucTieuTuan(be.id) ?? 0;
    datMuc(da); datLoi(da === m ? "" : LOI_GHI);
  };
  return (
    <section className="khung-ph ph-muc-tieu" aria-label={`Mục tiêu tuần của ${be.bietDanh}`}>
      <h2>Mục tiêu tuần của {be.bietDanh}</h2>
      <p className="ghi-chu">Số ngày muốn bé học mỗi tuần. Bấm là lưu ngay, chỉ lưu trên máy này.</p>
      {loi && <DongLoi>{loi}</DongLoi>}
      <NhomChon<number> lop="ph-so-ngay" nhan={`Số ngày học mỗi tuần của ${be.bietDanh}`} giaTri={muc} onChon={chon}
        muc={[...[1, 2, 3, 4, 5, 6, 7].map((n) => ({ giaTri: n, noiDung: `${n}`, tenDayDu: `${n} ngày` })), { giaTri: 0, noiDung: "Không đặt" }]} />
      <p className="ph-da-hoc">Tuần này {be.bietDanh} đã học <b>{muc ? `${soNgay}/${muc}` : soNgay} ngày</b>.</p>
      <ol className="ph-tuan" aria-label="Các ngày trong tuần này">
        {tuanHoc(td, homNay).map((n) => (
          <li key={n.ngay} data-hoc={n.soCau > 0 || undefined} data-nay={n.homNay || undefined}>
            <span aria-hidden="true">{n.soCau > 0 && <Bt ten="dung" />}</span>
            <b>{n.thu}</b>
            <span className="an">{n.soCau > 0 ? "đã học" : "chưa học"}{n.homNay ? ", hôm nay" : ""}</span>
          </li>
        ))}
      </ol>
      {dat && <p className="dong-bo ph-nhac" data-kieu="tot"><Bt ten="dung" /><span>Đã đạt mục tiêu tuần này.</span></p>}
    </section>
  );
}

function GiaoBai({ be, td }: { be: Be; td: TienDo }) {
  const [ds, datDs] = useState<BaiGiao[]>(() => docGiaoBai(be.id).filter((g) => BAI[g.maBai]));
  const [mo, datMo] = useState(false);
  const [monChon, datMon] = useState<Mon | null>(null);
  const [loi, datLoi] = useState("");
  const idChon = useId();
  const cacMon = monCuaLop(be.lop);
  const mon = monChon && cacMon.includes(monChon) ? monChon : cacMon[0];
  const soLuot = (ma: string) => td.bai[ma]?.soLuot ?? 0;
  const daGiao = new Set(ds.map((g) => g.maBai));
  const day = ds.length >= TOI_DA_GIAO;

  const ghi = (moi: BaiGiao[]) => {
    ghiGiaoBai(be.id, moi);
    const da = docGiaoBai(be.id);
    datDs(da);
    datLoi(da.length === moi.length ? "" : LOI_GHI);
  };
  const bo = (ma: string) => ghi(ds.filter((g) => g.maBai !== ma));
  const bat = (ma: string) => {
    if (daGiao.has(ma)) bo(ma);
    else if (!day) ghi([...ds, { maBai: ma, ngay: ngayCua(new Date()), luotLucGiao: soLuot(ma) }]);
  };

  return (
    <section className="khung-ph ph-giao" aria-label={`Giao bài cho ${be.bietDanh}`}>
      <h2>Giao bài cho {be.bietDanh}</h2>
      <p className="ghi-chu">Chọn tối đa {TOI_DA_GIAO} bài muốn bé làm. Đây chỉ là gợi ý, bé vẫn học được mọi bài. Danh sách chỉ lưu trên máy này.</p>
      {loi && <DongLoi>{loi}</DongLoi>}
      <p role="status"><b>Đã giao {ds.length}/{TOI_DA_GIAO} bài</b>{day && ". Bỏ một bài để giao bài khác."}</p>
      {ds.length > 0 && <ul className="ph-ds-giao">
        {ds.map((g) => {
          const bai = BAI[g.maBai], xong = daXongBaiGiao(g, soLuot(g.maBai));
          return (
            <li key={g.maBai} data-mon={monCuaBai(g.maBai)}>
              <span className="ph-bai">
                <b>{bai.ten}</b>
                <small><span className="ph-nhan-mon">{TEN_MON[monCuaBai(g.maBai)]}{bai.lop !== be.lop && ` lớp ${bai.lop}`}</span> Giao ngày {vietNgay(g.ngay)}</small>
                <span className="ph-tt" data-xong={xong || undefined}>{xong && <Bt ten="dung" />}{xong ? "Đã làm xong" : "Chưa làm"}</span>
              </span>
              <button type="button" className="nut nho" aria-label={`Bỏ bài ${bai.ten}`} onClick={() => bo(g.maBai)}>Bỏ</button>
            </li>
          );
        })}
      </ul>}
      <button type="button" className="nut" aria-expanded={mo} aria-controls={idChon} onClick={() => datMo(!mo)}>{mo ? "Chọn xong" : "Chọn bài để giao"}</button>
      {mo && <div id={idChon} className="ph-chon-bai">
        {cacMon.length > 1 && <NhomChon nhan="Môn của bài giao" giaTri={mon} onChon={datMon} muc={cacMon.map((m) => ({ giaTri: m, noiDung: TEN_MON[m] }))} />}
        {chuDeCuaLop(be.lop, mon).map(({ ten, bai }) => {
          const so = bai.filter((b) => daGiao.has(b.ma)).length;
          return (
            <details key={`${mon}-${ten}`}>
              <summary><b>{ten}</b><span>{so ? `đã giao ${so}` : `${bai.length} bài`}</span></summary>
              <ul>
                {bai.map((b) => {
                  const chon = daGiao.has(b.ma);
                  return (
                    <li key={b.ma}>
                      <button type="button" aria-pressed={chon} disabled={!chon && day} onClick={() => bat(b.ma)}>
                        <i aria-hidden="true">{chon && <Bt ten="dung" />}</i>
                        <span>{b.ten}{soLuot(b.ma) > 0 && <small>Bé đã làm {soLuot(b.ma)} lượt</small>}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </details>
          );
        })}
      </div>}
    </section>
  );
}
