/** Viết câu trả lời của bé thành chữ để đọc lại: ở phần chữa câu và khi phụ huynh báo câu sai. */
import type { CauHoi, TraLoi } from "../kieu";

/** Bỏ dòng để trống của bài giải, giữ ô đáp số ở cuối: số thứ tự dòng trong nhận xét khớp với những gì bé thấy */
export const boDongTrong = (x: string[]) => [...x.slice(0, -1).filter((d) => d.trim()), x[x.length - 1] ?? ""];

/** Số bé gõ liền viết lại như trong sách: 4 426 671. Đáp án của câu không tách hàng nghìn (như năm 1945) thì giữ nguyên */
const tachNghin = (s: string, dapAn: string) => {
  const lien = s.replace(/[\s\u00a0]/g, "");
  return /^\d{4,}(,\d+)?$/.test(lien) && !/^\d{4}/.test(dapAn) ? lien.replace(/^\d+/, (n) => n.replace(/\B(?=(\d{3})+$)/g, "\u00a0")) : s;
};

export const vietTraLoi = (c: CauHoi, x: TraLoi): string => {
  if (typeof x === "boolean") return x ? "Đúng" : "Sai";
  if (c.dang === "giai-toan" && Array.isArray(x)) {
    const so = tachNghin((x[x.length - 1] ?? "").trim(), c.dapAn);
    return [...boDongTrong(x).slice(0, -1), `Đáp số: ${so ? `${so}${!c.donVi || so.endsWith("%") ? "" : c.donVi === "%" ? "%" : ` ${c.donVi}`}` : "chưa viết"}`].join("\n");
  }
  if (Array.isArray(x)) return c.dang === "noi" ? c.veTrai.map((v, i) => `${v} → ${x[i]}`).join("\n") : x.join("; ");
  if (typeof x === "object") return x.phut ? `${x.gio} giờ ${x.phut} phút` : `${x.gio} giờ`;
  const s = c.dang === "dien-so" && c.kieuSo === "phan-so" ? `{${x}}` : c.dang === "dien-so" ? tachNghin(x, c.dapAn) : x;
  return c.dang === "dien-so" && c.donVi ? `${s}${c.donVi === "%" ? "" : " "}${c.donVi}` : s;
};
