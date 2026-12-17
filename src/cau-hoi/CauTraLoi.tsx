import { useState, type ComponentType } from "react";
import type { CauHoi, TraLoi } from "../kieu";
import { ChuToan } from "../thanh-phan/ChuToan";
import { MatDongHo } from "../thanh-phan/Hinh";
import { BieuTuong } from "../thanh-phan/Ve";

type Dang<D extends CauHoi["dang"]> = Extract<CauHoi, { dang: D }>;
interface Props<D extends CauHoi["dang"]> { cau: Dang<D>; giaTri: TraLoi | null; doi: (x: TraLoi | null) => void; khoa: boolean }

/** Nhóm nút chọn dùng radio thật để bàn phím và trình đọc màn hình chạy sẵn */
function NhomChon({ ten, ds, chon, doi, khoa, lop, nhan }: { ten: string; ds: string[]; chon: string | null; doi: (x: string) => void; khoa: boolean; lop: string; nhan: string }) {
  return (
    <fieldset className={`nhom-chon ${lop}`} disabled={khoa}>
      <legend className="an">{nhan}</legend>
      {ds.map((x) => (
        <label key={x} className="o-chon">
          <input type="radio" name={ten} value={x} checked={chon === x} onChange={() => doi(x)} />
          <span><ChuToan>{x}</ChuToan></span>
        </label>
      ))}
    </fieldset>
  );
}

const Chon = ({ cau, giaTri, doi, khoa }: Props<"chon">) => {
  const dai = Math.max(...cau.luaChon.map((x) => x.replace(/\{(\d+)\/\d+\}/g, "$1").length));
  return <NhomChon ten={cau.id} ds={cau.luaChon} chon={giaTri as string | null} doi={doi} khoa={khoa} nhan="Chọn một đáp án" lop={cau.luaChon.length === 3 && dai <= 3 ? "ba-cot" : dai > 11 ? "mot-cot" : "hai-cot"} />;
};

const DungSai = ({ cau, giaTri, doi, khoa }: Props<"dung-sai">) =>
  <NhomChon ten={cau.id} ds={["Đúng", "Sai"]} chon={giaTri === null ? null : giaTri ? "Đúng" : "Sai"} doi={(x) => doi(x === "Đúng")} khoa={khoa} nhan="Chọn đúng hoặc sai" lop="hai-cot dung-sai" />;

/** Điền số: gõ bàn phím thật hoặc bấm bàn phím số trên màn hình */
function DienSo({ cau, giaTri, doi, khoa }: Props<"dien-so">) {
  const phanSo = cau.kieuSo === "phan-so";
  const s = (giaTri as string | null) ?? "";
  const [oMau, datOMau] = useState(false);
  const [tu, mau = ""] = phanSo ? s.split("/") : [s];
  const ghi = (t: string, m: string) => doi(phanSo ? (t || m ? `${t}/${m}` : null) : t || null);
  const loc = (x: string) => x.replace(phanSo ? /\D/g : /[^\d.,\s]/g, "").slice(0, 15);
  const them = (c: string) => {
    if (phanSo && oMau) ghi(tu, loc(c === "xoa" ? mau.slice(0, -1) : mau + c));
    else ghi(loc(c === "xoa" ? tu.slice(0, -1) : tu + c), mau);
  };
  const o = (v: string, d: (x: string) => void, nhan: string, laMau: boolean) =>
    <input className="o-dien" type="text" inputMode="none" autoComplete="off" aria-label={nhan} value={v} readOnly={khoa} data-dang={phanSo && oMau === laMau || undefined}
      size={Math.max(3, v.length + 1)} onFocus={() => datOMau(laMau)} onChange={(e) => d(loc(e.target.value))} />;
  const phim = ["1", "2", "3", "4", "5", "xoa", "6", "7", "8", "9", "0", cau.kieuSo === "thap-phan" ? "," : ""];
  return (
    <div className="dien-so">
      <div className="hang-dien">
        {phanSo ? <span className="dien-phan-so">{o(tu, (x) => ghi(x, mau), "Tử số", false)}<i />{o(mau, (x) => ghi(tu, x), "Mẫu số", true)}</span> : o(tu, (x) => ghi(x, ""), "Nhập đáp án", false)}
        {cau.donVi && <span className="don-vi">{cau.donVi}</span>}
      </div>
      {!khoa && <div className="ban-phim">
        {phim.map((p) => p ? <button key={p} type="button" disabled={khoa} onClick={() => them(p)} aria-label={p === "xoa" ? "Xoá một số" : p === "," ? "Dấu phẩy" : p}>{p === "xoa" ? <BieuTuong ten="xoa" co={30} /> : p}</button> : null)}
      </div>}
    </div>
  );
}

/** Nối: chạm ô bên trái rồi chạm ô bên phải */
function Noi({ cau, giaTri, doi, khoa }: Props<"noi">) {
  const cap = (giaTri as string[] | null) ?? cau.veTrai.map(() => "");
  const [dangChon, datDangChon] = useState<number | null>(0);
  const n = cau.veTrai.length;
  const noiVao = (x: string) => {
    if (dangChon === null) return;
    const moi = cap.map((c, i) => (i === dangChon ? x : c === x ? "" : c));
    doi(moi);
    const tiep = moi.findIndex((c) => !c);
    datDangChon(tiep < 0 ? null : tiep);
  };
  return (
    <div className="noi" style={{ gridTemplateRows: `repeat(${n}, 1fr)` }}>
      {cau.veTrai.map((x, i) => (
        <button key={x} type="button" className="o-noi" style={{ gridArea: `${i + 1} / 1` }} disabled={khoa} aria-pressed={dangChon === i} onClick={() => datDangChon(i)} aria-label={`${x}${cap[i] ? `, đã nối với ${cap[i]}` : ", chưa nối"}`}>
          <ChuToan>{x}</ChuToan>
        </button>
      ))}
      <svg className="day-noi" viewBox={`0 0 100 ${n}`} preserveAspectRatio="none" style={{ gridRow: `1 / ${n + 1}` }} aria-hidden="true">
        {cap.map((x, i) => x && <line key={i} x1="0" y1={i + 0.5} x2="100" y2={cau.luaChon.indexOf(x) + 0.5} vectorEffect="non-scaling-stroke" />)}
      </svg>
      {cau.luaChon.map((x, i) => (
        <button key={x} type="button" className="o-noi" style={{ gridArea: `${i + 1} / 3` }} disabled={khoa} data-da-noi={cap.includes(x) || undefined} onClick={() => noiVao(x)} aria-label={`Nối với ${x}`}><ChuToan>{x}</ChuToan></button>
      ))}
    </div>
  );
}

/** Sắp xếp: chạm lần lượt theo thứ tự, chạm lại ô đã xếp để lấy ra */
function SapXep({ cau, giaTri, doi, khoa }: Props<"sap-xep">) {
  const da = (giaTri as string[] | null) ?? [];
  return (
    <div className={`sap-xep${cau.luaChon.some((x) => x.length > 7) ? " dai" : ""}`}>
      <ol className="khay" aria-label="Thứ tự con đã xếp">
        {cau.luaChon.map((_, i) => <li key={i}>{da[i] ? <button type="button" disabled={khoa} onClick={() => doi(da.length > 1 ? da.filter((x) => x !== da[i]) : null)} aria-label={`Vị trí ${i + 1}: ${da[i]}. Chạm để lấy ra`}><ChuToan>{da[i]}</ChuToan></button> : <span>{i + 1}</span>}</li>)}
      </ol>
      <div className="cho-xep">
        {cau.luaChon.map((x) => <button key={x} type="button" className="o-noi" disabled={khoa || da.includes(x)} onClick={() => doi([...da, x])}><ChuToan>{x}</ChuToan></button>)}
      </div>
    </div>
  );
}

function DongHo({ cau, giaTri, doi, khoa }: Props<"dong-ho">) {
  const { gio, phut } = (giaTri as { gio: number; phut: number } | null) ?? { gio: 12, phut: 0 };
  const nut = (nhan: string, ten: "len" | "xuong", g: number, p: number) =>
    <button type="button" disabled={khoa} aria-label={nhan} onClick={() => doi({ gio: ((gio + g + 11) % 12) + 1, phut: (phut + p + 60) % 60 })}><BieuTuong ten={ten} co={30} /></button>;
  return (
    <div className="chinh-dong-ho">
      <svg className="hinh-svg" viewBox="0 0 230 230" role="img" aria-label={`Đồng hồ đang chỉ ${gio} giờ ${phut} phút`} fill="none" stroke="#17324D" strokeWidth="2.5" strokeLinecap="round"><MatDongHo gio={gio} phut={phut} /></svg>
      <div className="nut-kim">
        <div>{nut("Tăng giờ", "len", 1, 0)}<output aria-live="polite">{gio} giờ</output>{nut("Giảm giờ", "xuong", -1, 0)}</div>
        {cau.buocPhut < 60 && <div>{nut("Tăng phút", "len", 0, cau.buocPhut)}<output aria-live="polite">{phut} phút</output>{nut("Giảm phút", "xuong", 0, -cau.buocPhut)}</div>}
      </div>
    </div>
  );
}

const DANG: { [D in CauHoi["dang"]]: ComponentType<Props<D>> } = { chon: Chon, "dung-sai": DungSai, "dien-so": DienSo, noi: Noi, "sap-xep": SapXep, "dong-ho": DongHo };
export function CauTraLoi(p: { cau: CauHoi; giaTri: TraLoi | null; doi: (x: TraLoi | null) => void; khoa: boolean }) {
  const D = DANG[p.cau.dang] as ComponentType<{ cau: CauHoi; giaTri: TraLoi | null; doi: (x: TraLoi | null) => void; khoa: boolean }>;
  return <D {...p} />;
}

/** Đã trả lời đủ để bấm nút chưa */
export function daDu(cau: CauHoi, x: TraLoi | null): boolean {
  if (x === null) return false;
  if (cau.dang === "noi") return Array.isArray(x) && x.every(Boolean);
  if (cau.dang === "sap-xep") return Array.isArray(x) && x.length === cau.luaChon.length;
  if (cau.dang === "dien-so" && cau.kieuSo === "phan-so") return /^\d+\/\d+$/.test(String(x));
  return cau.dang !== "dien-so" || /\d/.test(String(x));
}
