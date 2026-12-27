import { useEffect, useId, useRef, useState, type ComponentType } from "react";
import type { CauHoi, TraLoi } from "../kieu";
import { TEN_TRANH } from "../noi-dung/tranh-anh";
import { Tranh } from "../thanh-phan/tranh";
import { ChuToan } from "../thanh-phan/ChuToan";
import { MatDongHo } from "../thanh-phan/Hinh";
import { BieuTuong } from "../thanh-phan/Ve";
import { GiaiToan, VietCau } from "./TuLuan";

type Dang<D extends CauHoi["dang"]> = Extract<CauHoi, { dang: D }>;
interface PropsChung { giaTri: TraLoi | null; doi: (x: TraLoi | null) => void; khoa: boolean; /** Câu trả lời vừa bị chấm sai, còn tô đỏ tới khi bé chọn câu khác */ sai?: TraLoi | null; /** Bé bấm Xoá trên số đang tô đỏ: bỏ màu đỏ */ boSai?: () => void; /** giaTri đã được chấm đúng */ dung?: boolean; /** Câu nối Tiếng Anh: chạm ô từ bên trái thì phát giọng Anh */ docTu?: (x: string) => void; /** Nút bé bấm khi làm xong câu tự luận; đề kiểm tra không có nút "Trả lời" */ nutXong?: string }
interface Props<D extends CauHoi["dang"]> extends PropsChung { cau: Dang<D> }
type Kq = "dung" | "sai" | undefined;

/** Phân số {a/b} trong nhãn cho trình đọc màn hình đọc thành "a phần b" */
const docPhanSo = (x: string) => x.replace(/\{(\d+)\/(\d+)\}/g, "$1 phần $2");

type HinhChon = Record<string, string> | undefined;
/** Mã tranh của một lựa chọn; chữ lạ như "constructor" không lấy nhầm thuộc tính có sẵn */
const maTranh = (h: HinhChon, x: string) => (h && Object.hasOwn(h, x) ? h[x] : undefined);
const tenTranh = (ma: string) => TEN_TRANH[ma] ?? "hình";
/** Chữ để đọc cho một lựa chọn: lựa chọn bằng tranh thì dùng tên tiếng Việt của tranh */
const nhanChon = (h: HinhChon, x: string) => { const ma = maTranh(h, x); return ma ? tenTranh(ma) : x; };
/** Tranh to thay chữ, kèm tên ẩn cho trình đọc màn hình */
const NoiDung = ({ h, x }: { h: HinhChon; x: string }) => {
  const ma = maTranh(h, x);
  return ma ? <><Tranh ma={ma} moTa="" /><span className="an">{tenTranh(ma)}</span></> : <span><ChuToan>{x}</ChuToan></span>;
};

/** Lời giải của câu có tranh: hiện lại tranh đúng kèm chữ, để hiểu đáp án khi các ô chọn đã ẩn */
export function DapAnTranh({ cau }: { cau: CauHoi }) {
  const h = cau.hinhLuaChon;
  if (!h || (cau.dang !== "chon" && cau.dang !== "noi")) return null;
  const ds = cau.dang === "chon" ? [{ x: cau.dapAn, chu: cau.dapAn }] : cau.dapAn.map((x, i) => ({ x, chu: cau.veTrai[i] }));
  return <ul className="dap-tranh">
    {ds.map(({ x, chu }) => { const ma = maTranh(h, x); return ma ? <li key={x}><Tranh ma={ma} /><b>{chu}</b></li> : null; })}
  </ul>;
}

/** Dấu ✓ hoặc ✕ ở góc ô, kèm chữ cho trình đọc màn hình: đúng sai không chỉ dựa vào màu */
const Dau = ({ kq }: { kq: Kq }) => kq ? <><i className="dau-kq" data-kq={kq}><BieuTuong ten={kq === "dung" ? "dung" : "dong"} co={18} /></i><span className="an">{kq === "dung" ? ", đúng" : ", chưa đúng"}</span></> : null;

/** Câu nối, sắp xếp sai: chỉ đánh dấu cả khung, không nói cặp hay mảnh nào sai */
const KhungSai = ({ chu }: { chu: string }) => <><i className="khung-sai" aria-hidden="true"><BieuTuong ten="dong" co={16} />Chưa đúng</i><span className="an">{chu}</span></>;

/** Nhóm nút chọn dùng radio thật để bàn phím và trình đọc màn hình chạy sẵn */
function DsChon({ ten, ds, chon, doi, khoa, lop, nhan, sai, dung, tranh }: { tranh?: HinhChon; ten: string; ds: string[]; chon: string | null; doi: (x: string) => void; khoa: boolean; lop: string; nhan: string; sai: string | null; dung?: boolean }) {
  // Lời thoại nhiều dòng thì căn trái; chỉ có dấu so sánh thì phóng to
  const kieu = ds.some((x) => x.includes("\n")) ? " nhieu-dong" : ds.every((x) => /^[<>=]$/.test(x.trim())) ? " dau-so-sanh" : "";
  return (
    <fieldset className={`ds-chon ${lop}${kieu}${tranh ? " tranh-chon" : ""}`} disabled={khoa}>
      <legend className="an">{nhan}</legend>
      {ds.map((x) => {
        const kq: Kq = chon === x ? (dung ? "dung" : undefined) : chon === null && sai === x ? "sai" : undefined;
        return (
          <label key={x} className="o-chon" data-kq={kq}>
            <input type="radio" name={ten} value={x} checked={chon === x} onChange={() => doi(x)} />
            <span><NoiDung h={tranh} x={x} /></span>
            <Dau kq={kq} />
          </label>
        );
      })}
    </fieldset>
  );
}

const Chon = ({ cau, giaTri, doi, khoa, sai, dung }: Props<"chon">) => {
  const dai = Math.max(...cau.luaChon.map((x) => x.replace(/\{(\d+)\/\d+\}/g, "$1").length));
  const tranh = cau.hinhLuaChon, ba = cau.luaChon.length === 3 && (!!tranh || dai <= 3);
  return <DsChon tranh={tranh} sai={(sai ?? null) as string | null} dung={dung} ten={cau.id} ds={cau.luaChon} chon={giaTri as string | null} doi={doi} khoa={khoa} nhan="Chọn một đáp án" lop={ba ? "ba-cot" : !tranh && dai > 11 ? "mot-cot" : "hai-cot"} />;
};

const chuDungSai = (x: TraLoi | null) => x === null ? null : x ? "Đúng" : "Sai";
const DungSai = ({ cau, giaTri, doi, khoa, sai, dung }: Props<"dung-sai">) =>
  <DsChon sai={chuDungSai(sai ?? null)} dung={dung} ten={cau.id} ds={["Đúng", "Sai"]} chon={chuDungSai(giaTri)} doi={(x) => doi(x === "Đúng")} khoa={khoa} nhan="Chọn đúng hoặc sai" lop="hai-cot dung-sai" />;

/** Điền số: gõ bàn phím thật hoặc bấm bàn phím số trên màn hình */
function DienSo({ cau, giaTri, doi, khoa, sai, boSai, dung }: Props<"dien-so">) {
  const phanSo = cau.kieuSo === "phan-so";
  const s = (giaTri as string | null) ?? "";
  const [oMau, datOMau] = useState(false);
  const [tu, mau = ""] = phanSo ? s.split("/") : [s];
  const ghi = (t: string, m: string) => doi(phanSo ? (t || m ? `${t}/${m}` : null) : t || null);
  const loc = (x: string) => x.replace(phanSo ? /\D/g : /[^\d.,\s]/g, "").slice(0, 15);
  // Số vừa bị chấm sai hiện mờ đỏ trong ô trống: gõ hay bấm số mới là thay luôn
  const cu = giaTri === null && typeof sai === "string" ? sai : null;
  const [tuCu, mauCu = ""] = phanSo ? (cu ?? "").split("/") : [cu ?? ""];
  // Sửa một ô của phân số vừa sai thì ô kia giữ nguyên số cũ, không tự biến mất
  const ghiTu = (x: string) => ghi(x, cu === null ? mau : mauCu), ghiMau = (x: string) => ghi(cu === null ? tu : tuCu, x);
  // Xoá trên số đỏ: ô đang chọn trống hẳn
  const xoaCu = () => { if (phanSo) ghi(oMau ? tuCu : "", oMau ? "" : mauCu); else doi(null); boSai?.(); };
  const them = (c: string) => {
    if (c === "xoa" && cu !== null) return xoaCu();
    if (phanSo && oMau) ghiMau(loc(c === "xoa" ? mau.slice(0, -1) : mau + c));
    else ghiTu(loc(c === "xoa" ? tu.slice(0, -1) : tu + c));
  };
  const kq: Kq = dung ? "dung" : cu !== null ? "sai" : undefined;
  const o = (v: string, d: (x: string) => void, nhan: string, laMau: boolean) =>
    <input className="o-dien" type="text" inputMode="none" autoComplete="off" aria-label={nhan} value={v} readOnly={khoa} data-dang={phanSo && oMau === laMau || undefined}
      data-kq={kq} placeholder={(laMau ? mauCu : tuCu) || undefined} size={Math.max(3, v.length + 1, ((laMau ? mauCu : tuCu)?.length ?? 0) + 1)} onFocus={() => datOMau(laMau)} onKeyDown={(e) => { if (cu !== null && !khoa && (e.key === "Backspace" || e.key === "Delete")) { e.preventDefault(); xoaCu(); } }} onChange={(e) => d(loc(e.target.value))} />;
  const phim = ["1", "2", "3", "4", "5", "xoa", "6", "7", "8", "9", "0", cau.kieuSo === "thap-phan" ? "," : ""];
  return (
    <div className="dien-so">
      <div className="hang-dien">
        {phanSo ? <span className="dien-phan-so">{o(tu, ghiTu, "Tử số", false)}<i />{o(mau, ghiMau, "Mẫu số", true)}</span> : o(tu, ghiTu, "Nhập đáp án", false)}
        {cau.donVi && <span className="don-vi">{cau.donVi}</span>}
        {kq && <i className="dau-kq" data-kq={kq}><BieuTuong ten={kq === "dung" ? "dung" : "dong"} co={18} /></i>}
        {kq && <span className="an">{kq === "dung" ? "Đúng" : `Con vừa viết ${cu}, chưa đúng`}</span>}
      </div>
      {!khoa && <div className="ban-phim">
        {phim.map((p) => p ? <button key={p} type="button" disabled={khoa} onClick={() => them(p)} aria-label={p === "xoa" ? "Xoá một số" : p === "," ? "Dấu phẩy" : p}>{p === "xoa" ? <BieuTuong ten="xoa" co={30} /> : p}</button> : null)}
      </div>}
    </div>
  );
}

/** Nối: chạm ô bên trái rồi chạm ô bên phải */
function Noi({ cau, giaTri, doi, khoa, sai, dung, docTu }: Props<"noi">) {
  const trong = () => cau.veTrai.map(() => "");
  const cap = (giaTri as string[] | null) ?? trong();
  // Vừa sai: vẫn vẽ các dây cũ nét đứt, chạm ô bên phải là nối từ đầu
  const cu = giaTri === null && Array.isArray(sai) ? sai : null;
  const hien = cu ?? cap;
  const kq: Kq = dung ? "dung" : cu ? "sai" : undefined;
  const [chonTruoc, datDangChon] = useState<number | null>(0);
  const dangChon = cu ? chonTruoc ?? 0 : chonTruoc;
  const n = cau.veTrai.length;
  const ma = useId();
  const noiVao = (x: string) => {
    if (dangChon === null) return;
    const moi = cap.map((c, i) => (i === dangChon ? x : c === x ? "" : c));
    doi(moi);
    const tiep = moi.findIndex((c) => !c);
    datDangChon(tiep < 0 ? null : tiep);
  };
  return (
    <div className={`noi${cau.hinhLuaChon ? " co-tranh" : ""}`} data-kq={cu ? "sai" : undefined} style={{ gridTemplateRows: `repeat(${n}, 1fr)` }}>
      {cu && <KhungSai chu={docPhanSo(`Các cặp con vừa nối chưa đúng hết: ${cu.map((y, i) => `${cau.veTrai[i]} với ${nhanChon(cau.hinhLuaChon, y)}`).join("; ")}. Con nối lại nhé.`)} />}
      {cau.veTrai.map((x, i) => (
        <button key={x} type="button" className="o-noi" style={{ gridArea: `${i + 1} / 1` }} disabled={khoa} aria-pressed={dangChon === i} onClick={() => { datDangChon(i); docTu?.(x); }} data-kq={dung && cap[i] ? "dung" : undefined} aria-label={docPhanSo(`${x}${cap[i] ? `, đã nối với ${nhanChon(cau.hinhLuaChon, cap[i])}${dung ? ", đúng" : ""}` : ", chưa nối"}`)}>
          <span><ChuToan>{x}</ChuToan></span>{dung && cap[i] && <Dau kq="dung" />}
        </button>
      ))}
      <svg className="day-noi" viewBox={`0 0 100 ${n}`} preserveAspectRatio="none" style={{ gridRow: `1 / ${n + 1}` }} aria-hidden="true">
        {hien.map((x, i) => x && <line key={i} data-kq={kq} x1="0" y1={i + 0.5} x2="100" y2={cau.luaChon.indexOf(x) + 0.5} vectorEffect="non-scaling-stroke" />)}
      </svg>
      {cau.luaChon.map((x, i) => (
        <button key={x} type="button" className="o-noi" style={{ gridArea: `${i + 1} / 3` }} disabled={khoa} data-da-noi={cap.includes(x) || undefined} data-kq={dung && cap.includes(x) ? "dung" : undefined} onClick={() => noiVao(x)} aria-label={docPhanSo(`Nối với ${nhanChon(cau.hinhLuaChon, x)}`)} aria-describedby={`${ma}-${i}`}><NoiDung h={cau.hinhLuaChon} x={x} /></button>
      ))}
      {cau.luaChon.map((x, i) => <span key={x} id={`${ma}-${i}`} hidden>{cap.includes(x) ? `Đã nối với ${docPhanSo(cau.veTrai[cap.indexOf(x)])}` : "Chưa nối"}</span>)}
    </div>
  );
}

/** Sắp xếp: chạm lần lượt theo thứ tự, chạm lại ô đã xếp để lấy ra */
function SapXep({ cau, giaTri, doi, khoa, sai, dung }: Props<"sap-xep">) {
  // Nhớ theo vị trí mảnh, không theo chữ: hai mảnh giống chữ vẫn chọn được cả hai
  const [viTri, datViTri] = useState<number[]>([]);
  const da = giaTri === null ? [] : viTri;
  const cu = giaTri === null && Array.isArray(sai) ? sai : null;
  const kq: Kq = dung ? "dung" : cu ? "sai" : undefined;
  // Vừa sai thì khay vẫn giữ các mảnh, chạm để lấy từng mảnh ra hoặc chạm mảnh bên dưới để xếp lại từ đầu
  const trongKhay = cu ? viTri : da;
  // Mở lại trang sau khi đã đúng thì chỉ xem thứ tự đúng
  const xem = dung && !da.length ? giaTri as string[] : null;
  const xep = (moi: number[]) => { datViTri(moi); doi(moi.length ? moi.map((i) => cau.luaChon[i]) : null); };
  // Mảnh vừa chạm bị ẩn hoặc đổi chỗ nên mất focus: chuyển sang mảnh kế, hết mảnh thì sang nút Trả lời
  const khung = useRef<HTMLDivElement>(null), chuyen = useRef<{ manh: number; hien: boolean } | null>(null);
  const nho = (manh: number, nut: HTMLElement) => { chuyen.current = document.activeElement === nut ? { manh, hien: nut.matches(":focus-visible") } : null; };
  useEffect(() => {
    const c = chuyen.current, o = khung.current;
    if (!c || !o) return;
    chuyen.current = null;
    const ds = [...o.querySelectorAll<HTMLButtonElement>(".cho-xep button")];
    const toi = [...ds.slice(c.manh), ...ds.slice(0, c.manh)].find((b) => !b.disabled) ?? o.closest("main")?.querySelector<HTMLButtonElement>(".chan .chinh");
    toi?.focus({ preventScroll: !c.hien });
  });
  return (
    <div ref={khung} className={`sap-xep${cau.luaChon.some((x) => x.length > 7) ? " dai" : ""}`} data-kq={kq}>
      {cu && <KhungSai chu="Thứ tự con vừa xếp chưa đúng. Con xếp lại nhé." />}
      <ol className="khay" aria-label="Thứ tự con đã xếp">
        {cau.luaChon.map((_, i) => <li key={i}>{xem ? <button type="button" disabled data-kq="dung"><span><ChuToan>{xem[i]}</ChuToan></span><Dau kq="dung" /></button> : i < trongKhay.length ? <button data-kq={dung ? "dung" : undefined} type="button" disabled={khoa} onClick={(e) => { nho(trongKhay[i], e.currentTarget); xep(trongKhay.filter((_, k) => k !== i)); }} aria-label={docPhanSo(`Vị trí ${i + 1}: ${cau.luaChon[trongKhay[i]]}. ${dung ? "Đúng" : "Chạm để lấy ra"}`)}><span><ChuToan>{cau.luaChon[trongKhay[i]]}</ChuToan></span>{dung && <i className="dau-kq" data-kq="dung"><BieuTuong ten="dung" co={18} /></i>}</button> : <span>{i + 1}</span>}</li>)}
      </ol>
      <div className="cho-xep">
        {cau.luaChon.map((x, i) => <button key={i} type="button" className="o-noi" disabled={khoa || da.includes(i)} onClick={(e) => { nho(i, e.currentTarget); xep([...da, i]); }}><span><ChuToan>{x}</ChuToan></span></button>)}
      </div>
    </div>
  );
}

function DongHo({ cau, giaTri, doi, khoa, sai, dung }: Props<"dong-ho">) {
  // Vừa sai thì kim giữ nguyên chỗ cũ (viền đỏ), bé chỉnh tiếp từ đó
  const { gio, phut } = ((giaTri ?? sai) as { gio: number; phut: number } | null | undefined) ?? { gio: 12, phut: 0 };
  const kq: Kq = dung ? "dung" : giaTri === null && sai ? "sai" : undefined;
  const nut = (nhan: string, ten: "len" | "xuong", g: number, p: number) =>
    <button type="button" disabled={khoa} aria-label={nhan} onClick={() => doi({ gio: ((gio + g + 11) % 12) + 1, phut: (phut + p + 60) % 60 })}><BieuTuong ten={ten} co={30} /></button>;
  return (
    <div className="chinh-dong-ho" data-kq={kq}>
      <Dau kq={kq} />
      <svg className="hinh-svg" viewBox="0 0 230 230" role="img" aria-label={`Đồng hồ đang chỉ ${gio} giờ ${phut} phút`} fill="none" stroke="var(--muc)" strokeWidth="2.5" strokeLinecap="round"><MatDongHo gio={gio} phut={phut} /></svg>
      <div className="nut-kim">
        <div>{nut("Tăng giờ", "len", 1, 0)}<output aria-live="polite">{gio} giờ</output>{nut("Giảm giờ", "xuong", -1, 0)}</div>
        {cau.buocPhut < 60 && <div>{nut("Tăng phút", "len", 0, cau.buocPhut)}<output aria-live="polite">{phut} phút</output>{nut("Giảm phút", "xuong", 0, -cau.buocPhut)}</div>}
      </div>
    </div>
  );
}

/** Điền từ (chủ yếu Tiếng Anh): tắt tự sửa chữ của máy để không gợi ý sẵn đáp án */
/** Chữ có dấu tiếng Việt: bàn phím đang bật bộ gõ tiếng Việt (côking, ảe) */
const coDauViet = (s: string) => /đ/i.test(s) || /[\u0300-\u036f]/.test(s.normalize("NFD"));
/** Gõ nhầm bộ gõ thì không chấm, chỉ nhắc (trừ khi chính đáp án có dấu) */
const laTiengAnh = (cau: Dang<"dien-tu">) => cau.maBai.startsWith("A");
const goNham = (cau: Dang<"dien-tu">, x: string) => laTiengAnh(cau) && coDauViet(x) && !coDauViet(cau.dapAn);

function DienTu({ cau, giaTri, doi, khoa, sai, dung, nutXong }: Props<"dien-tu">) {
  const s = typeof giaTri === "string" ? giaTri : "";
  // Từ vừa bị chấm sai hiện mờ đỏ trong ô trống, gõ chữ mới là thay luôn
  const cu = giaTri === null && typeof sai === "string" ? sai : null;
  const kq: Kq = dung ? "dung" : cu !== null ? "sai" : undefined;
  const nham = !khoa && goNham(cau, s);
  return (
    <div className="dien-tu">
      <div className="hang-dien-tu" data-kq={kq}>
        <input className="o-dien-tu" lang={laTiengAnh(cau) ? "en" : "vi"} type="text" aria-label={laTiengAnh(cau) ? "Gõ từ tiếng Anh" : "Gõ câu trả lời"} aria-describedby={nham ? "de-cau nhac-go" : "de-cau"} placeholder={cu ?? "Gõ ở đây"} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="done" maxLength={80} disabled={khoa} data-kq={kq} value={s} onChange={(e) => doi(e.target.value || null)} />
        {kq && <i className="dau-kq" data-kq={kq}><BieuTuong ten={kq === "dung" ? "dung" : "dong"} co={18} /></i>}
        {kq && <span className="an">{kq === "dung" ? "Đúng" : `Con vừa viết ${cu}, chưa đúng`}</span>}
      </div>
      {nham ? <p id="nhac-go" className="nhac-go" role="status">Con đổi bàn phím sang tiếng Anh nhé.</p>
        : !khoa && <p className="ghi-nho">{nutXong === "Nộp bài" ? "Gõ xong, bấm nút Nộp\u00a0bài." : `Gõ xong, bấm Enter hoặc nút ${(nutXong ?? "Trả lời").replace(/ /g, "\u00a0")}.`}</p>}
    </div>
  );
}

const DANG: { [D in CauHoi["dang"]]: ComponentType<Props<D>> } = { chon: Chon, "dien-tu": DienTu, "dung-sai": DungSai, "dien-so": DienSo, noi: Noi, "sap-xep": SapXep, "dong-ho": DongHo, "giai-toan": GiaiToan, "viet-cau": VietCau };
export function CauTraLoi(p: PropsChung & { cau: CauHoi }) {
  const D = DANG[p.cau.dang] as ComponentType<PropsChung & { cau: CauHoi }>;
  return <D {...p} />;
}

/** Đã trả lời đủ để bấm nút chưa */
export function daDu(cau: CauHoi, x: TraLoi | null): boolean {
  if (x === null) return false;
  if (cau.dang === "noi") return Array.isArray(x) && x.every(Boolean);
  if (cau.dang === "sap-xep") return Array.isArray(x) && x.length === cau.luaChon.length;
  if (cau.dang === "giai-toan") return Array.isArray(x) && x.length >= 2 && !!x[x.length - 1].trim() && x.slice(0, -1).some((d) => d.trim() !== "");
  if (cau.dang === "viet-cau") return typeof x === "string" && x.trim().split(/\s+/).filter(Boolean).length >= 1;
  if (cau.dang === "dien-tu") return !!String(x).trim() && !goNham(cau, String(x));
  if (cau.dang === "dien-so" && cau.kieuSo === "phan-so") return /^\d+\/\d+$/.test(String(x));
  return cau.dang !== "dien-so" || /\d/.test(String(x));
}
