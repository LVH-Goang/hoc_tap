import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router";
import type { DeDaLuu } from "../luu-tru/de-nhap";
import { dichVuDeNhap } from "../luu-tru/de-nhap-supabase";
import { CAU_TOI_DA_MOI_DE, CHU_TOI_DA_TEP, MAU_JSON, docDeNhap } from "../luyen-tap/de-nhap";
import { vietDapAn } from "../luyen-tap/cham";
import { ChuToan } from "../thanh-phan/ChuToan";
import { DangTaiKhung, LoiTai, ngayViet } from "../thanh-phan/GoiHoc";
import { DongLoi, DongThanhCong, HopHoi, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { KhungQuanTri } from "./QuanTriKhung";
import { TEN_MON } from "./mon";
import "./thanh-toan.css";
import "./quan-tri.css";
import "./nhap-de.css";

/** Nhập đề bằng JSON: dán hoặc chọn tệp, xem trước đề đã chia theo môn và lớp rồi lưu. Đường dẫn: /quan-tri/nhap-de */
export default function QuanTriNhapDe() {
  return <KhungQuanTri tieuDe="Nhập đề" moTa="Đề đã lưu hiện ở màn Đề kiểm tra của bé đúng lớp, khi phụ huynh đã đăng nhập." chiQuanTri>{() => <NoiDung />}</KhungQuanTri>;
}

const TRUONG: [string, string][] = [
  ["tenDe", "Tên chung của đề, hiện cho bé."],
  ["mon", "Toán, Tiếng Việt, Tiếng Anh, Tự nhiên và Xã hội, Khoa học hoặc Tin học."],
  ["lop", "Số từ 1 đến 5."],
  ["dang", "Dạng câu, xem bảng dưới. Bỏ trống là trắc nghiệm."],
  ["cauHoi", "Đề bài."],
  ["dapAn", "Đáp án đúng."],
  ["giaiThich", "Cách làm, không bắt buộc."],
];
const DANG: [string, string][] = [
  ["trac-nghiem", "Trắc nghiệm: thêm \"luaChon\" từ 2 mục, \"dapAn\" phải giống hệt một mục."],
  ["dung-sai", "Đúng hoặc sai: \"dapAn\" là true hoặc false, không có dấu nháy."],
  ["dien-so", "Điền một số (12, 3,5 hoặc 1/2), thêm \"donVi\" nếu có."],
  ["dien-tu", "Điền chữ, thêm \"chapNhan\" nếu còn cách viết khác."],
  ["tu-luan", "Môn Toán: bé viết lời giải và đáp số. Môn khác: bé viết câu, thêm \"tuKhoa\" là các từ bắt buộc có. Không có \"tuKhoa\" thì máy chỉ kiểm hình thức câu."],
];
const TEN_DANG: Record<string, string> = { chon: "Trắc nghiệm", "dung-sai": "Đúng hoặc sai", "dien-so": "Điền số", "dien-tu": "Điền chữ", "giai-toan": "Tự luận", "viet-cau": "Tự luận" };

function NoiDung() {
  const dv = dichVuDeNhap, di = useNavigate();
  const [van, datVan] = useState(""), [tenTep, datTenTep] = useState(""), [chep, datChep] = useState("");
  const [ds, datDs] = useState<DeDaLuu[] | null>(null), [loiTai, datLoiTai] = useState("");
  const [loi, datLoi] = useState(""), [xong, datXong] = useState(""), [xoa, datXoa] = useState<DeDaLuu | null>(null);
  const { dang, chay } = useDangXuLy();
  const tep = useRef<HTMLInputElement>(null);
  const cho = useDeferredValue(van);
  const kq = useMemo(() => (cho.trim() ? docDeNhap(cho) : null), [cho]);
  const luuDuoc = !!kq && !kq.loi.length && kq.de.length > 0 && cho === van;

  const xemLoi = useCallback((e: unknown) => {
    if ((e as { ma?: string }).ma === "HET_PHIEN") { di("/quan-tri", { replace: true }); return ""; }
    return e instanceof Error && e.name === "LoiDeNhap" ? e.message : "Chưa làm được, hãy thử lại.";
  }, [di]);
  const tai = useCallback(async () => {
    if (!dv) return;
    datLoiTai("");
    try { datDs(await dv.danhSach()); } catch (e) { datLoiTai(xemLoi(e)); }
  }, [dv, xemLoi]);
  useEffect(() => { void tai(); }, [tai]);

  const doiVan = (x: string) => { datVan(x); datLoi(""); datXong(""); };
  const chonTep = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = ""; // chọn lại đúng tệp đó sau khi sửa vẫn đọc lại
    if (!f) return;
    // Một kí tự tiếng Việt tối đa 3 byte: tệp lớn hơn thế chắc chắn quá dài, khỏi đọc
    if (f.size > CHU_TOI_DA_TEP * 3) { datLoi("Tệp quá lớn, hãy chia thành nhiều lần nhập."); return; }
    try { doiVan(await f.text()); datTenTep(f.name); } catch { datLoi("Không đọc được tệp này."); }
  };
  const chepMau = async () => {
    try { await navigator.clipboard.writeText(MAU_JSON); datChep("Đã chép mẫu."); } catch { datChep("Máy không cho chép. Bấm Xem mẫu rồi chọn và chép tay."); }
  };
  const taiMau = () => {
    const url = URL.createObjectURL(new Blob([MAU_JSON], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url; a.download = "mau-de.json"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const luu = () => void chay(async () => {
    if (!dv || !kq || !luuDuoc) return;
    datLoi(""); datXong("");
    try { await dv.luu(kq.de); datVan(""); datTenTep(""); datXong(`Đã lưu ${kq.de.length} đề.`); await tai(); }
    catch (e) { datLoi(xemLoi(e)); }
  });
  const lamXoa = () => void chay(async () => {
    if (!dv || !xoa) return;
    datLoi(""); datXong("");
    try { await dv.xoa(xoa.id); datXong(`Đã xoá đề “${xoa.ten}”.`); await tai(); }
    catch (e) { datLoi(xemLoi(e)); }
    datXoa(null);
  });

  if (!dv) return <div className="nd"><section className="khung-ph tt-trong"><p><b>Bản web này chưa nối máy chủ.</b></p><p>Cần cấu hình Supabase thì mới lưu được đề.</p></section></div>;
  return (
    <div className="nd">
      <section className="khung-ph nd-khoi" aria-labelledby="nd-mau">
        <h2 id="nd-mau">1. Lấy tệp mẫu</h2>
        <p>Chép mẫu, thay bằng câu hỏi của bạn. Một tệp trộn được nhiều môn, nhiều lớp; web tự chia thành từng đề (mỗi đề tối đa {CAU_TOI_DA_MOI_DE} câu).</p>
        <div className="nd-nut">
          <button type="button" className="nut" onClick={() => void chepMau()}>Chép mẫu</button>
          <button type="button" className="nut" onClick={taiMau}>Tải mẫu</button>
          <p role="status">{chep}</p>
        </div>
        <details><summary>Xem mẫu</summary><pre className="nd-ma cuon-dep" tabIndex={0}>{MAU_JSON}</pre></details>
        <details><summary>Các trường và các dạng câu</summary>
          <div className="nd-giai">
            <div><h3>Trường</h3><dl>{TRUONG.map(([t, g]) => <div key={t}><dt><code>{t}</code></dt><dd>{g}</dd></div>)}</dl></div>
            <div><h3>Dạng câu ("dang")</h3><dl>{DANG.map(([t, g]) => <div key={t}><dt><code>{t}</code></dt><dd>{g}</dd></div>)}</dl></div>
          </div>
        </details>
      </section>

      <section className="khung-ph nd-khoi" aria-labelledby="nd-dan">
        <h2 id="nd-dan">2. Dán nội dung hoặc chọn tệp</h2>
        <div className="nd-nut">
          <button type="button" className="nut" onClick={() => tep.current?.click()}>Chọn tệp .json</button>
          <p>{tenTep}</p>
        </div>
        <input ref={tep} type="file" accept=".json,application/json" hidden onChange={(e) => void chonTep(e)} />
        <label className="nd-nhan" htmlFor="nd-van">Nội dung JSON</label>
        <textarea id="nd-van" className="nd-van cuon-dep" rows={10} spellCheck={false} value={van} onChange={(e) => { doiVan(e.target.value); datTenTep(""); }} placeholder={'{ "tenDe": "...", "cau": [ ... ] }'} />
        {xong && <DongThanhCong>{xong}</DongThanhCong>}
        {loi && <DongLoi>{loi}</DongLoi>}
      </section>

      {kq && <section className="khung-ph nd-khoi" aria-labelledby="nd-xem" aria-live="polite">
        <h2 id="nd-xem">3. Xem trước</h2>
        {kq.loi.length > 0 && <div className="nd-loi">
          <p><b>Có {kq.loi.length} lỗi, sửa hết mới lưu được.</b></p>
          <ul className="cuon-dep" tabIndex={0}>{kq.loi.map((l, i) => <li key={i}>{l}</li>)}</ul>
        </div>}
        {kq.de.map((d) => <details key={`${d.mon}-${d.lop}`} className="nd-de">
          <summary><span className="nd-mon" data-mon={d.mon}>Lớp {d.lop} · {TEN_MON[d.mon]}</span><b>{d.ten}</b><span>{d.cau.length} câu</span></summary>
          <ol>{d.cau.map((c, i) => <li key={i}>
            <p><span className="nd-dang">{TEN_DANG[c.dang]}</span><ChuToan>{c.de}</ChuToan></p>
            {c.dang === "chon" && <p className="nd-phu">Lựa chọn: {c.luaChon.join(" | ")}</p>}
            <p className="nd-phu">Đáp án: <b><ChuToan>{vietDapAn(c)}</ChuToan></b></p>
            <p className="nd-phu">Giải thích bé sẽ thấy: <ChuToan>{c.giaiThich.join(" ")}</ChuToan></p>
            {c.dang === "viet-cau" && c.tieuChi.every((t) => t.chiNhac) && <p className="nd-nhac">Không có "tuKhoa": máy chỉ kiểm hình thức câu (số từ, viết hoa, dấu cuối câu), không biết đúng ý hay không.</p>}
          </li>)}</ol>
        </details>)}
        {luuDuoc && <button type="button" className="nut chinh nd-luu" disabled={dang} onClick={luu}>{dang ? "Đang lưu…" : `Lưu ${kq.de.length} đề`}</button>}
      </section>}

      <section className="khung-ph nd-khoi" aria-labelledby="nd-ds">
        <h2 id="nd-ds">Đề đã lưu</h2>
        {loiTai ? <LoiTai chu={loiTai} onThuLai={() => void tai()} /> : !ds ? <DangTaiKhung chu="Đang tải danh sách đề…" />
          : ds.length === 0 ? <p>Chưa có đề nào.</p>
          : <ul className="nd-ds">{ds.map((d) => (
            <li key={d.id}>
              <span className="nd-mon" data-mon={d.mon}>Lớp {d.lop} · {TEN_MON[d.mon]}</span>
              <div><b>{d.ten}</b><span className="nd-phu">{d.soCau} câu · nhập ngày {ngayViet(d.taoLuc)}</span></div>
              <button type="button" className="nut nho" disabled={dang} aria-label={`Xoá đề ${d.ten}, lớp ${d.lop}, ${TEN_MON[d.mon]}`} onClick={() => datXoa(d)}>Xoá</button>
            </li>
          ))}</ul>}
      </section>

      <HopHoi mo={!!xoa} tieuDe="Xoá đề này?" onDong={() => datXoa(null)} chan={<>
        <button type="button" className="nut chinh" autoFocus onClick={() => datXoa(null)}>Giữ lại</button>
        <button type="button" className="nut" disabled={dang} onClick={lamXoa}>{dang ? "Đang xoá…" : "Xoá đề"}</button>
      </>}>
        {xoa && <p>“{xoa.ten}” (Lớp {xoa.lop}, {TEN_MON[xoa.mon]}, {xoa.soCau} câu) sẽ không còn hiện cho bé. Không lấy lại được.</p>}
      </HopHoi>
    </div>
  );
}
