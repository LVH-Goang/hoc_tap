import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import type { BaiChoDuyet } from "../luu-tru/thanh-toan";
import { batKhoaBai } from "../luu-tru/bat-thanh-toan";
import { BAI } from "../noi-dung";
import { useQuanTri } from "../thanh-toan";
import { DangTaiKhung, LoiTai } from "../thanh-phan/GoiHoc";
import { Bt, DongLoi, DongThanhCong, cauLoiApi, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { Cay } from "../thanh-phan/Ve";
import { useVuon } from "../vuon";
import { useManRong } from "./GocPhuHuynh";
import { KhungQuanTri } from "./QuanTriKhung";
import "./thanh-toan.css";

/**
 * Màn hình 16 (C13b): quản trị, nội dung. Tìm bài, xem thử, duyệt hoặc trả lại (kèm ghi chú). Giáo viên dùng được màn này.
 * Đường dẫn đề xuất: /quan-tri/noi-dung
 */
export default function QuanTriNoiDung() {
  return <KhungQuanTri tieuDe="Duyệt nội dung" moTa="Tìm bài, xem thử rồi duyệt hoặc trả lại kèm ghi chú.">{() => <NoiDung />}</KhungQuanTri>;
}

const NHAN: Record<BaiChoDuyet["trangThai"], { chu: string; bt: Parameters<typeof Bt>[0]["ten"]; kieu: string }> = {
  "cho-duyet": { chu: "Chờ duyệt", bt: "dong", kieu: "cho" },
  "da-duyet": { chu: "Đã duyệt", bt: "dung", kieu: "tot" },
  "tra-lai": { chu: "Đã trả lại", bt: "canh-bao", kieu: "luu-y" },
};
const khoaBai = (b: BaiChoDuyet) => `${b.maBai}#${b.phienBan}`;

function NoiDung() {
  const qt = useQuanTri();
  const di = useNavigate();
  const [tuKhoa, datTuKhoa] = useState("");
  const [chiCho, datChiCho] = useState(true);
  const [ds, datDs] = useState<BaiChoDuyet[] | null>(null);
  const [loiTai, datLoiTai] = useState("");
  const [lanTai, datLanTai] = useState(0);
  const [mo, datMo] = useState<string | null>(null);
  const [ghiChu, datGhiChu] = useState("");
  const [loiGhiChu, datLoiGhiChu] = useState("");
  const [loiGui, datLoiGui] = useState("");
  const [xong, datXong] = useState("");
  const { dang, chay } = useDangXuLy();
  const rong = useManRong();
  // Màn bài học chỉ mở được khi máy đang chọn một bé. Tạo hoặc chọn bé ở tab khác xong, quay lại đây thì đọc lại.
  const { be, dsBe, lamMoi } = useVuon();
  const coBe = !!be;
  useEffect(() => {
    if (coBe) return;
    const doc = () => { void lamMoi(); };
    addEventListener("focus", doc);
    return () => removeEventListener("focus", doc);
  }, [coBe, lamMoi]);
  const lanMoiNhat = useRef(0);
  const oGhiChu = useRef<HTMLTextAreaElement>(null);

  // Gõ tới đâu tìm tới đó, nhưng chờ 300 ms sau phím cuối. Kết quả cũ về muộn thì bỏ.
  useEffect(() => {
    const lan = ++lanMoiNhat.current;
    const t = setTimeout(async () => {
      datLoiTai("");
      const r = await qt.dsBai(tuKhoa.trim());
      if (lan !== lanMoiNhat.current) return;
      if (!r.ok) { if (r.loi.ma === "HET_PHIEN") di("/quan-tri", { replace: true }); else datLoiTai(cauLoiApi(r.loi)); return; }
      datDs(r.gt);
    }, ds ? 300 : 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qt, tuKhoa, lanTai, di]);

  const hien = (ds ?? []).filter((b) => !chiCho || b.trangThai === "cho-duyet");

  function moBai(b: BaiChoDuyet) {
    const k = khoaBai(b);
    datMo(mo === k ? null : k); datGhiChu(b.ghiChu ?? ""); datLoiGhiChu(""); datLoiGui("");
    // Màn rộng: phần duyệt nằm ở cột bên phải, đưa con trỏ sang đó
    if (rong && mo !== k) requestAnimationFrame(() => oGhiChu.current?.focus({ preventScroll: true }));
  }

  async function quyetDinh(b: BaiChoDuyet, qd: "duyet" | "tra-lai", e?: FormEvent) {
    e?.preventDefault();
    if (qd === "tra-lai" && !ghiChu.trim()) {
      datLoiGhiChu("Trả lại thì cần ghi chú để người soạn biết sửa gì");
      oGhiChu.current?.focus();
      return;
    }
    datLoiGhiChu(""); datLoiGui("");
    await chay(async () => {
      const r = await qt.duyetBai(b.maBai, b.phienBan, qd, ghiChu.trim());
      if (!r.ok) { if (r.loi.ma === "HET_PHIEN") di("/quan-tri", { replace: true }); else datLoiGui(cauLoiApi(r.loi)); return; }
      datDs((cu) => (cu ?? []).map((x) => (khoaBai(x) === khoaBai(r.gt) ? r.gt : x)));
      datMo(null);
      datXong(qd === "duyet" ? `Đã duyệt bài ${b.maBai}.` : `Đã trả lại bài ${b.maBai}.`);
    });
  }

  const idGhi = (b: BaiChoDuyet) => `ghi-${khoaBai(b).replace("#", "-")}`;
  /** Ghi chú và hai nút quyết định: màn hẹp nằm ngay dưới bài, màn rộng nằm ở cột chi tiết */
  const phanDuyet = (b: BaiChoDuyet) => (
    <form className="tt-duyet" id={idGhi(b)} onSubmit={(e) => void quyetDinh(b, "duyet", e)} noValidate aria-busy={dang}>
      <div className="o-nhap">
        <label htmlFor={`${idGhi(b)}-o`}>Ghi chú (bắt buộc khi trả lại)</label>
        <textarea id={`${idGhi(b)}-o`} ref={oGhiChu} rows={rong ? 6 : 3} value={ghiChu} aria-invalid={loiGhiChu ? true : undefined} aria-describedby={loiGhiChu ? `${idGhi(b)}-loi` : undefined}
          onChange={(e) => { datGhiChu(e.target.value); datLoiGhiChu(""); }} />
        {loiGhiChu && <DongLoi id={`${idGhi(b)}-loi`}>{loiGhiChu}</DongLoi>}
      </div>
      {loiGui && <DongLoi>{loiGui}</DongLoi>}
      <div className="hang-nut">
        <button className="nut chinh" disabled={dang || b.trangThai === "da-duyet"}>{dang ? "Đang lưu…" : "Duyệt bài"}</button>
        <button type="button" className="nut" disabled={dang} onClick={() => void quyetDinh(b, "tra-lai")}>Trả lại</button>
      </div>
    </form>
  );
  const baiMo = hien.find((b) => khoaBai(b) === mo);

  return (
    <>
      <div className="tt-cot-ds">
      <section className="khung-ph tt-loc" aria-label="Tìm bài">
        <div className="o-nhap">
          <label htmlFor="tt-tim">Tìm theo mã hoặc tên bài</label>
          <input id="tt-tim" type="search" inputMode="search" autoComplete="off" spellCheck={false} placeholder="Ví dụ: T3-10 hoặc phân số"
            value={tuKhoa} onChange={(e) => { datTuKhoa(e.target.value); datXong(""); }} />
        </div>
        <label className="o-tich"><input type="checkbox" checked={chiCho} onChange={(e) => datChiCho(e.target.checked)} /><span>Chỉ hiện bài chờ duyệt</span></label>
      </section>

      <div className="dong-bo" data-kieu="cho"><Bt ten="canh-bao" /><span>
        <b>Bản xem thử là bài đóng gói sẵn trong web này,</b> có thể khác phiên bản đang chờ duyệt.
        {batKhoaBai() && " Web đang bán gói: để xem thử bài cần gói, đăng nhập góc phụ huynh trên máy này bằng một tài khoản có VIP."}
        {!coBe && <> Để xem thử, máy này cần {dsBe.length ? "chọn một bé" : "có một hồ sơ bé"}: <Link to={dsBe.length ? "/" : "/be-moi"} target="_blank" rel="noopener noreferrer">{dsBe.length ? "chọn bé" : "tạo hồ sơ bé"}<span className="an">, mở tab mới</span></Link>, rồi quay lại trang này.</>}
      </span></div>

      <div className="tt-tin-chung">{xong && <DongThanhCong>{xong}</DongThanhCong>}</div>

      {loiTai ? <LoiTai chu={loiTai} onThuLai={() => datLanTai((n) => n + 1)} />
        : !ds ? <DangTaiKhung chu="Đang tải danh sách bài…" />
        : hien.length === 0
          ? <section className="khung-ph tt-trong"><p><b>{tuKhoa.trim() ? "Không có bài nào khớp." : chiCho ? "Không còn bài nào chờ duyệt." : "Chưa có bài."}</b></p>
            {chiCho && <p>{giu("Bỏ dấu chọn ở trên để xem cả các bài đã duyệt hoặc đã trả lại.")}</p>}</section>
          : (
            <ul className="tt-bai-ds" aria-label={`${hien.length} bài`}>
              {hien.map((b) => {
                const k = khoaBai(b), dangMo = mo === k, n = NHAN[b.trangThai];
                return (
                  <li key={k} className="khung-ph tt-bai" data-mo={dangMo || undefined}>
                    <div className="tt-bai-dau">
                      <div><b>{giu(b.tieuDe)}</b><span className="tt-nho">{b.maBai}, phiên bản {b.phienBan}</span></div>
                      <span className="nhan-don" data-kieu={n.kieu}><Bt ten={n.bt} co={20} />{n.chu}</span>
                    </div>
                    {b.ghiChu && !dangMo && <p className="tt-ghi"><b>Ghi chú: </b>{b.ghiChu}</p>}
                    <div className="tt-hang-nut">
                      {!Object.hasOwn(BAI, b.maBai) ? <span className="tt-nho">Web này chưa có bài để xem thử</span>
                        : coBe && <a className="nut nho" href={`/bai/${encodeURIComponent(b.maBai)}`} target="_blank" rel="noopener noreferrer">Xem thử<span className="an"> bài {b.maBai}, mở tab mới</span></a>}
                      <button type="button" className="nut nho" aria-expanded={dangMo} aria-controls={idGhi(b)} onClick={() => moBai(b)}>{dangMo ? "Đóng" : "Duyệt hoặc trả lại"}</button>
                    </div>
                    {dangMo && !rong && phanDuyet(b)}
                  </li>
                );
              })}
            </ul>
          )}
      </div>

      {rong && (
        <section className="khung-ph tt-chi-tiet" aria-label="Chi tiết bài">
          {baiMo ? <>
            <p className="tt-nho">{baiMo.maBai}, phiên bản {baiMo.phienBan}</p>
            <h2>{giu(baiMo.tieuDe)}</h2>
            {coBe && Object.hasOwn(BAI, baiMo.maBai) && <p>{giu("Xem thử bài ở tab mới, làm vài câu như học sinh, rồi quay lại đây quyết định.")}</p>}
            {phanDuyet(baiMo)}
          </> : <div className="tt-chua-chon">
            <Cay trangThai="dang-luyen" co={72} />
            <p><b>Chưa chọn bài nào</b></p>
            <p>{giu("Bấm nút duyệt ở một bài bên trái để ghi chú và quyết định tại đây.")}</p>
          </div>}
        </section>
      )}
    </>
  );
}
