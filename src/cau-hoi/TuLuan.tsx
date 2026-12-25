/** Hai dạng tự luận: giải toán (từng dòng phép tính + đáp số) và viết câu. Máy chấm bằng luật, không hiểu nghĩa. */
import { useId, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import type { CauHoi, TraLoi } from "../kieu";
import { chamGiaiToan, chamVietCau, type NhanXet } from "../luyen-tap/cham-tu-luan";
import { BieuTuong, DenGoiY } from "../thanh-phan/Ve";
import "./tu-luan.css";

interface Props<D extends CauHoi["dang"]> {
  cau: Extract<CauHoi, { dang: D }>;
  giaTri: TraLoi | null;
  doi: (x: TraLoi | null) => void;
  khoa: boolean;
  sai?: TraLoi | null;
  dung?: boolean;
  /** Tên nút bấm khi làm xong: "Trả lời" lúc luyện tập, "Câu sau" hoặc "Nộp bài" trong đề kiểm tra */
  nutXong?: string;
}

const TOI_DA_DONG = 6;

/** Ctrl+Enter ở bất kỳ ô nào: nộp bài (form của màn làm bài tự xử lý) */
const nopBangPhim = (e: KeyboardEvent<HTMLElement>) => {
  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); e.currentTarget.closest("form")?.requestSubmit(); return true; }
  return false;
};

/** Dấu của một nhận xét: ✓ khi ổn, ! khi cần xem lại, đèn gợi ý khi chỉ là lời nhắc (không phải mục đạt) */
const DauNx = ({ x, co = 16 }: { x: NhanXet; co?: number }) => <i aria-hidden="true">{x.nhac ? <DenGoiY /> : x.ok ? <BieuTuong ten="dung" co={co} /> : "!"}</i>;
const hoaDau = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const kieuNx = (x: NhanXet) => (x.nhac ? "nhac" : String(x.ok));

/** Khối nhận xét của máy; luôn có chữ, không chỉ dựa vào màu. `tinh`: khối nằm yên trong bài chữa, không đọc ngay cho trình đọc màn hình */
export function KhoiNhanXet({ tieuDe, ds, dung, tinh }: { tieuDe: string; ds: NhanXet[]; dung: boolean; tinh?: boolean }) {
  if (!ds.length) return null;
  return (
    <section className="nhan-xet-may" data-kq={dung ? "dung" : "chua"} aria-label={tieuDe} role={tinh ? undefined : "status"}>
      <h3>{tieuDe}</h3>
      <ul>
        {ds.map((x, i) => (
          <li key={i} data-ok={kieuNx(x)}>
            <DauNx x={x} />
            <span><b className="an">{x.nhac ? "Nhắc con: " : x.ok ? "Đã được: " : "Con xem lại: "}</b>{x.chu}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------- Giải toán ----------
// Năm cột, bốn hàng: số bên trái, dấu bên phải. Đáp số phần trăm thì phím "%" thay phím dấu cách.
const PHIM = ["1", "2", "3", "+", "−", "4", "5", "6", "×", ":", "7", "8", "9", "(", ")", ",", "0", "=", " ", "xoa"];
const TEN_PHIM: Record<string, string> = { "+": "Dấu cộng", "−": "Dấu trừ", "×": "Dấu nhân", ":": "Dấu chia", "=": "Dấu bằng", ",": "Dấu phẩy", "(": "Mở ngoặc", ")": "Đóng ngoặc", " ": "Dấu cách", xoa: "Xoá một ký tự", "%": "Phần trăm" };

export function GiaiToan({ cau, giaTri, doi, khoa, sai, dung }: Props<"giai-toan">) {
  const mang = (x: TraLoi | null | undefined): string[] | null => Array.isArray(x) ? (x as string[]) : typeof x === "string" ? ["", x] : null;
  const cu = giaTri === null ? mang(sai) : null;
  // Bài lớp 1, 2 không có bước trung gian là bài một phép tính: mở sẵn một dòng, cần thêm thì bấm "Thêm dòng"
  const motPhepTinh = /^T[12]/.test(cau.maBai) && !cau.ketQuaCan?.length;
  // Mọi ô còn trống thì câu trả lời là null, nên số dòng trống phải nhớ riêng: không thì "Thêm dòng" lúc chưa gõ gì bấm không ăn
  const [soTrong, datSoTrong] = useState(motPhepTinh ? 1 : 2);
  const hien = mang(giaTri) ?? cu ?? Array.from({ length: soTrong + 1 }, () => "");
  const dong = hien.slice(0, -1), dapSo = hien[hien.length - 1] ?? "";
  const ma = useId();
  const [dang, datDang] = useState(0);          // chỉ số ô đang gõ (ô cuối là đáp số)
  // Máy chạm: bình thường dùng bàn phím số của web; bấm "Gõ chữ" thì mở bàn phím của máy để viết cả lời giải
  const [goChu, datGoChu] = useState(false);
  const o = useRef<(HTMLInputElement | null)[]>([]);
  const ghi = (d: string[], ds: string) => { const moi = [...d, ds]; datSoTrong(d.length); doi(moi.every((x) => !x.trim()) ? null : moi); };
  const suaDong = (i: number, v: string) => ghi(dong.map((x, k) => (k === i ? v : x)), dapSo);
  const them = () => { if (dong.length >= TOI_DA_DONG) return; ghi([...dong, ""], dapSo); setTimeout(() => o.current[dong.length]?.focus(), 0); };
  const xoaDong = (i: number) => { ghi(dong.filter((_, k) => k !== i), dapSo); setTimeout(() => o.current[Math.max(0, i - 1)]?.focus(), 0); };
  /** Dòng tính: gõ gì cũng được, kể cả đơn vị và câu lời giải, máy chấm tự bỏ qua. Chỉ đổi dấu cho giống trong sách. */
  const locDong = (x: string) => x.replace(/\*/g, "×").replace(/-/g, "−").slice(0, 80);
  /** Đáp số: chỉ giữ số, đơn vị đã có sẵn bên cạnh ô */
  const locDapSo = (x: string) => x.replace(/[^\d.,\s/%]/g, "").slice(0, 40);
  /** Đổi dấu ngay lúc gõ làm con trỏ nhảy về cuối ô: đặt lại đúng chỗ đang gõ */
  const go = (e: ChangeEvent<HTMLInputElement>, i: number) => {
    const el = e.target, cho = el.selectionStart, moi = locDong(el.value), doiDau = moi !== el.value;
    suaDong(i, moi);
    if (doiDau && cho !== null) requestAnimationFrame(() => el.setSelectionRange(cho, cho));
  };
  const bam = (p: string) => {
    const i = Math.min(dang, dong.length);
    const v = i === dong.length ? dapSo : dong[i];
    const moi = p === "xoa" ? v.slice(0, -1) : v + p;
    if (i === dong.length) ghi(dong, locDapSo(moi)); else suaDong(i, locDong(moi));
  };
  const doiKieuGo = () => {
    flushSync(() => datGoChu(!goChu));
    // Bàn phím của máy chỉ đổi khi ô được chọn lại, và phải ngay trong lần chạm này
    const el = o.current[Math.min(dang, dong.length - 1)];
    el?.blur(); el?.focus();
  };
  const phim = (e: KeyboardEvent<HTMLInputElement>, i: number) => {
    if (nopBangPhim(e)) return;
    if (e.key === "Enter") {
      // Enter ở dòng phép tính: sang ô kế, đang ở dòng cuối còn chỗ thì thêm dòng; Enter ở đáp số nộp bài (form tự xử lý)
      if (i >= dong.length) return;
      e.preventDefault();
      if (i === dong.length - 1 && dong.length < TOI_DA_DONG && dong[i].trim()) them(); else o.current[i + 1]?.focus();
    }
  };
  const ket = dung ? (dong.some((x) => x.trim()) ? chamGiaiToan(cau, hien) : null) : cu ? chamGiaiToan(cau, cu) : null;
  const kq = dung ? "dung" : cu ? "sai" : undefined;
  const nhanDong = (i: number) => ket?.nhanXet.filter((x) => x.chu.startsWith(`Dòng ${i + 1}:`)) ?? [];
  return (
    <div className="giai-toan" data-kq={kq}>
      <p className="tl-goi-y" id={`${ma}-gy`}>Mỗi dòng một phép tính, ví{"\u00a0"}dụ: <b>12{"\u00a0"}+{"\u00a0"}5{"\u00a0"}={"\u00a0"}17</b></p>
      <ol className="cac-dong">
        {dong.map((d, i) => {
          if (khoa && !d.trim()) return null; // làm xong rồi thì không để ô trống
          const nx = nhanDong(i), tot = nx.length ? nx.every((x) => x.ok) : undefined;
          return (
            <li key={i} data-ok={tot === undefined ? undefined : String(tot)}>
              <label htmlFor={`${ma}-d${i}`}>Dòng {i + 1}</label>
              <div className="hang-tl">
                <input id={`${ma}-d${i}`} ref={(e) => { o.current[i] = e; }} className="o-tl" type="text" inputMode={goChu ? "text" : "none"} autoComplete="off" autoCapitalize="off" spellCheck={false}
                  enterKeyHint="next" aria-describedby={`${ma}-gy`} placeholder="Phép tính" value={d} readOnly={khoa}
                  onFocus={() => datDang(i)} onChange={(e) => go(e, i)} onKeyDown={(e) => phim(e, i)} />
                {!khoa && i > 0 && <button type="button" className="nut-nho" onClick={() => xoaDong(i)} aria-label={`Xoá dòng ${i + 1}`}><BieuTuong ten="xoa" co={22} /></button>}
              </div>
              {nx.map((x, k) => <p key={k} className="nx-dong" data-ok={kieuNx(x)}><DauNx x={x} co={14} />{hoaDau(x.chu.replace(/^Dòng \d+:\s*/, ""))}</p>)}
            </li>
          );
        })}
      </ol>
      {!khoa && dong.length < TOI_DA_DONG && <button type="button" className="nut-them" onClick={them}>+ Thêm dòng</button>}
      <div className="dap-so">
        <label htmlFor={`${ma}-ds`}>Đáp số</label>
        <div className="hang-tl">
          <input id={`${ma}-ds`} ref={(e) => { o.current[dong.length] = e; }} className="o-tl o-tl-so" type="text" inputMode="none" autoComplete="off" spellCheck={false}
            enterKeyHint="done" placeholder="Số" value={dapSo} readOnly={khoa} data-kq={kq}
            onFocus={() => datDang(dong.length)} onChange={(e) => ghi(dong, locDapSo(e.target.value))} onKeyDown={(e) => phim(e, dong.length)} />
          {cau.donVi && <span className="don-vi">{cau.donVi}</span>}
        </div>
      </div>
      {!khoa && <button type="button" className="nut-them nut-go-chu" onClick={doiKieuGo}>{goChu ? "Bàn phím số" : "Gõ chữ"}</button>}
      {!khoa && !goChu && <div className="ban-phim ban-phim-toan" role="group" aria-label="Bàn phím phép tính">
        {(cau.donVi === "%" ? PHIM.map((p) => (p === " " ? "%" : p)) : PHIM).map((p) => p === " " ? <button key="cach" type="button" onClick={() => bam(" ")} aria-label={TEN_PHIM[" "]} className="phim-cach">cách</button>
          : <button key={p} type="button" onClick={() => bam(p)} aria-label={TEN_PHIM[p] ?? p}>{p === "xoa" ? <BieuTuong ten="xoa" co={26} /> : p}</button>)}
      </div>}
      {ket && <KhoiNhanXet tieuDe="Máy xem giúp con" ds={ket.nhanXet.filter((x) => !/^Dòng \d+:/.test(x.chu))} dung={!!dung} />}
    </div>
  );
}

// ---------- Viết câu ----------
export function VietCau({ cau, giaTri, doi, khoa, sai, dung, nutXong = "Trả lời" }: Props<"viet-cau">) {
  const cu = giaTri === null && typeof sai === "string" ? sai : null;
  const s = typeof giaTri === "string" ? giaTri : cu ?? "";
  const ma = useId();
  const [daBam, datDaBam] = useState(false);
  const soTu = s.trim() ? s.trim().split(/\s+/).length : 0;
  const du = soTu >= cau.toiThieuTu && (!cau.toiDaTu || soTu <= cau.toiDaTu);
  const qua = !!cau.toiDaTu && soTu > cau.toiDaTu;
  const ket = dung ? chamVietCau(cau, s) : cu !== null ? chamVietCau(cau, cu) : null;
  const kq = dung ? "dung" : cu !== null ? "sai" : undefined;
  const dongNay = ket ? cau.tieuChi.map((t) => ket.nhanXet.find((x) => x.chu.includes(t.ten))) : null;
  return (
    <div className="viet-cau" data-kq={kq}>
      <div className="can-co" id={`${ma}-tc`}>
        <h3>Câu của con cần có:</h3>
        <ul>
          {cau.tieuChi.map((t, i) => {
            const nx = dongNay?.[i];
            return <li key={t.ten} data-ok={nx ? kieuNx(nx) : undefined}>
              {nx ? <DauNx x={nx} co={14} /> : <i aria-hidden="true" />}
              <span>{t.ten}{nx && <b className="an">{nx.nhac ? ", máy chưa tìm thấy, con đọc lại nhé" : nx.ok ? ", đã có" : ", chưa thấy"}</b>}</span>
            </li>;
          })}
        </ul>
      </div>
      <label htmlFor={`${ma}-o`} className="nhan-tl">Con viết ở đây</label>
      <textarea id={`${ma}-o`} className="o-viet" rows={4} lang="vi" autoComplete="off" spellCheck={false} placeholder="Viết câu của con…"
        aria-describedby={`${ma}-tc ${ma}-dem`} maxLength={600} readOnly={khoa} value={s} data-kq={kq}
        onChange={(e) => { datDaBam(true); doi(e.target.value || null); }} onKeyDown={(e) => { nopBangPhim(e); }} />
      <p id={`${ma}-dem`} className="dem-tu" data-du={du} aria-live="polite">
        <i aria-hidden="true">{du ? <BieuTuong ten="dung" co={14} /> : ""}</i>
        {du ? `${soTu} từ, đủ rồi` : qua ? `${soTu} từ, viết gọn lại nhé (nhiều nhất ${cau.toiDaTu} từ)` : `${soTu}/${cau.toiThieuTu} từ${daBam || soTu ? ", viết thêm nhé" : ""}`}
      </p>
      {!khoa && <p className="ghi-nho">Gõ xong, bấm nút {nutXong.replace(/ /g, "\u00a0")}{nutXong !== "Nộp bài" && <span className="phim-tat">, hoặc Ctrl{"\u00a0"}+{"\u00a0"}Enter</span>}.</p>}
      {ket && <KhoiNhanXet tieuDe="Máy xem giúp con" ds={ket.nhanXet.filter((x) => x.nhac || !cau.tieuChi.some((t) => x.chu.includes(t.ten)))} dung={!!dung} />}
      {dung && <p className="cau-mau"><b>Ví dụ:</b> {cau.dapAn}</p>}
      {!ket && <p className="loi-nhan">Máy chỉ kiểm từ khoá và cách viết. Viết xong, con đọc cho bố mẹ nghe nhé.</p>}
    </div>
  );
}
