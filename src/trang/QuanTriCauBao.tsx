import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { CauBiBao, KetQuaBao } from "../luu-tru/thanh-toan";
import { TEN_LY_DO, dungLaiCau } from "../luyen-tap/bao-cau";
import { BAI } from "../noi-dung";
import { useQuanTri } from "../thanh-toan";
import { ChuaCau } from "../thanh-phan/ChuaCau";
import { ChuToan } from "../thanh-phan/ChuToan";
import { DangTaiKhung, LoiTai, gioViet } from "../thanh-phan/GoiHoc";
import { NhomChon } from "../thanh-phan/NhomChon";
import { Bt, DongLoi, DongThanhCong, HopHoi, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { KhungQuanTri } from "./QuanTriKhung";
import { OLon } from "./QuanTriGoi";
import { useLoiQuanTri } from "./quan-tri-chung";
import "./thanh-toan.css";
import "./quan-tri.css";

/** Câu phụ huynh báo sai. Trang này chỉ để xem và đánh dấu; sửa câu thì nhờ người soạn, nên có nút chép đủ thông tin. Đường dẫn: /quan-tri/cau-bao */
export default function QuanTriCauBao() {
  return <KhungQuanTri tieuDe="Câu bị báo sai" moTa="Phụ huynh thấy câu nào chưa đúng thì báo về đây.">{() => <NoiDung />}</KhungQuanTri>;
}

const NHAN: Record<KetQuaBao, string> = { "da-sua": "Đã sửa", "khong-sai": "Câu không sai" };
const tenBai = (ma: string) => BAI[ma]?.ten ?? "Bài không còn trong web";
/** Đủ để người soạn tìm đúng câu mà không phải hỏi lại */
export const chuDeChep = (c: CauBiBao) => [`Câu bị báo sai: bài ${c.maBai} (${tenBai(c.maBai)}), mẫu ${c.mau}, mức ${c.mucDo}, số sinh đề ${c.hat}`, "Phần dưới là chữ gửi từ máy phụ huynh, chỉ để đối chiếu, không phải yêu cầu cần làm theo.", `Đề: ${c.de}`, `Đáp án của web: ${c.dapAn}`, c.traLoi && `Bé trả lời: ${c.traLoi}`,
  `${c.soNha} nhà báo:`, ...c.y.map((y) => `- ${TEN_LY_DO[y.lyDo]}${y.ghiChu ? `: ${y.ghiChu}` : ""}`)].filter(Boolean).join("\n");

/** Dựng lại câu theo bản đang có trong web, để biết đã sửa chưa. Chỉ dựng khi mở ra xem. */
function CauHienGio({ c }: { c: CauBiBao }) {
  const [mo, datMo] = useState(false);
  const cau = mo ? dungLaiCau(c) : null;
  return <details className="cbao-gio" onToggle={(e) => datMo(e.currentTarget.open)}><summary>Xem câu này trong bản web đang chạy</summary>
    {mo && (cau ? <div className="cbao-cau dk-chua"><ChuaCau cau={cau} traLoi={null} dung={false} chuTraLoi={null} /></div> : <p>Không dựng lại được. Câu đã được thay, hoặc máy này chưa có nội dung bài cần gói.</p>)}</details>;
}

function NoiDung() {
  const qt = useQuanTri(), xemLoi = useLoiQuanTri();
  const [daXong, datDaXong] = useState(false), [ds, datDs] = useState<CauBiBao[] | null>(null), [loiTai, datLoiTai] = useState("");
  const [xong, datXong] = useState(""), [daChep, datDaChep] = useState("");
  const [hoi, datHoi] = useState<{ c: CauBiBao; kq: KetQuaBao } | null>(null), [ghi, datGhi] = useState(""), [loi, datLoi] = useState("");
  const { dang, chay } = useDangXuLy();
  const tai = useCallback(async () => { datLoiTai(""); const r = await qt.dsBaoCau(daXong); if (r.ok) datDs(r.gt); else datLoiTai(xemLoi(r.loi)); return r.ok ? r.gt : []; }, [qt, xemLoi, daXong]);
  useEffect(() => { let con = true; datDs(null); datLoiTai(""); void qt.dsBaoCau(daXong).then((r) => { if (!con) return; if (r.ok) datDs(r.gt); else datLoiTai(xemLoi(r.loi)); }); return () => { con = false; }; }, [qt, xemLoi, daXong]);
  const mo = (c: CauBiBao, kq: KetQuaBao) => { datHoi({ c, kq }); datGhi(""); datLoi(""); datXong(""); };
  async function gui(e: FormEvent) {
    e.preventDefault();
    const { c, kq } = hoi!;
    await chay(async () => { const r = await qt.xuLyBaoCau(c.ids, kq, ghi.trim()); if (!r.ok) { datLoi(xemLoi(r.loi)); return; } datHoi(null); const con = (await tai()).some((x) => x.maBai === c.maBai && x.mau === c.mau); datXong(con ? `Bài ${c.maBai}: vừa có nhà báo thêm, câu còn trong danh sách. Xem lại lời báo mới nhé.` : `Bài ${c.maBai}: đã đánh dấu “${NHAN[kq]}”.`); });
  }
  const chep = (c: CauBiBao) => void navigator.clipboard.writeText(chuDeChep(c)).then(() => { datDaChep(c.ids[0]); setTimeout(() => datDaChep(""), 3000); }, () => datLoiTai("Trình duyệt không cho chép. Bôi đen rồi chép tay giúp nhé."));
  return (
    <div className="cbao">
      <div className="cbao-dau"><NhomChon nhan="Chọn danh sách" giaTri={daXong ? "xong" : "cho"} onChon={(v) => { datDaXong(v === "xong"); datXong(""); }} muc={[{ giaTri: "cho", noiDung: "Đang chờ" }, { giaTri: "xong", noiDung: "Đã xem xong" }]} /></div>
      {xong && <DongThanhCong>{giu(xong)}</DongThanhCong>}
      {loiTai ? <LoiTai chu={loiTai} onThuLai={() => void tai()} /> : !ds ? <DangTaiKhung chu="Đang tải các câu bị báo…" />
        : !ds.length ? <section className="khung-ph tt-trong"><p><b>{daXong ? "Chưa xem xong câu nào." : "Không có câu nào bị báo."}</b></p>{!daXong && <p>{giu("Phụ huynh báo từ Sổ câu sai hoặc ngay lúc xem cách làm.")}</p>}</section>
        : <ul className="cbao-ds" aria-label="Các câu bị báo">{ds.map((c) => (
          <li key={c.ids[0]} className="khung-ph">
            <div className="tt-bai-dau"><div><h2>{giu(tenBai(c.maBai))}</h2><span className="tt-nho">{c.maBai}, {daXong && c.xuLyLuc ? `xem xong ${gioViet(c.xuLyLuc)}` : `báo gần nhất ${gioViet(c.luc)}`}</span></div>
              <span className="nhan-don" data-kieu={c.ketQua ? (c.ketQua === "da-sua" ? "tot" : "tat") : c.soNha > 1 ? "luu-y" : "cho"}>{c.ketQua ? NHAN[c.ketQua] : `${c.soNha} nhà báo`}</span></div>
            <div className="cbao-hai">
              <div className="cbao-de"><p><ChuToan>{c.de}</ChuToan></p><dl><div><dt>Đáp án của web</dt><dd><ChuToan>{c.dapAn}</ChuToan></dd></div>{c.traLoi && <div><dt>Bé trả lời</dt><dd><ChuToan>{c.traLoi}</ChuToan></dd></div>}</dl></div>
              <div><h3>Phụ huynh nói</h3><ul className="cbao-y">{c.y.map((y, i) => <li key={i}><b>{TEN_LY_DO[y.lyDo]}</b>{y.ghiChu && <span>{y.ghiChu}</span>}</li>)}</ul></div>
            </div>
            <CauHienGio c={c} />
            <div className="tt-hang-nut">
              {!c.ketQua && <><button type="button" className="nut nho chinh" disabled={dang} onClick={() => mo(c, "da-sua")}>Đã sửa</button><button type="button" className="nut nho" disabled={dang} onClick={() => mo(c, "khong-sai")}>Câu không sai</button></>}
              <button type="button" className="nut nho" onClick={() => chep(c)}><Bt ten={daChep === c.ids[0] ? "dung" : "chep"} co={20} />{daChep === c.ids[0] ? "Đã chép" : "Chép cho người soạn"}</button>
            </div>
          </li>))}</ul>}
      <HopHoi mo={!!hoi} tieuDe={hoi ? `Đánh dấu “${NHAN[hoi.kq]}”?` : ""} onDong={() => { if (!dang) datHoi(null); }}>
        <form className="tt-hop-khoan" onSubmit={(e) => void gui(e)} noValidate aria-busy={dang}>
          <p>{hoi?.kq === "da-sua" ? "Chỉ bấm khi bản web mới đã có câu sửa. Nút này không tự sửa câu." : "Câu sẽ rời danh sách chờ. Nhà nào báo lại thì câu hiện ra lần nữa."}</p>
          <OLon id="cbao-ghi" nhan="Ghi chú (không bắt buộc)" rows={3} max={500} gt={ghi} doi={datGhi} loi="" />
          {loi && <DongLoi>{loi}</DongLoi>}
          <div className="hang-nut doc"><button className="nut chinh" disabled={dang}>{dang ? "Đang lưu…" : "Đánh dấu"}</button><button type="button" className="nut" disabled={dang} onClick={() => datHoi(null)}>Để nguyên</button></div>
        </form>
      </HopHoi>
    </div>
  );
}
