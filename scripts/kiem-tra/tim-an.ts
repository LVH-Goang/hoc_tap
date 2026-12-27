/** Tìm số thay cho dấu ? trong một phép tính có hai số, bằng phép tính ngược. Dùng cho T3-15 và T5-21. */
import type { Q } from "./dai-so";
import { type May, gt, tach } from "./loi-giai";

export type ThanhPhan = "số hạng" | "số bị trừ" | "số trừ" | "thừa số" | "số bị chia" | "số chia";
export interface An { ten: ThanhPhan; x: Q }

const SO = "\\?|\\d[\\d\\u00a0]*(?:,\\d+)?";
const PT = new RegExp(`^(${SO}) ([+−×:]) (${SO}) = (\\d[\\d\\u00a0]*(?:,\\d+)?)$`);

export function timAn(pt: string, t: May): An {
  const [a, p, b, c] = tach(pt, PT), trai = a === "?";
  if (trai === (b === "?")) throw new Error(`“${pt}” phải có đúng một dấu ?`);
  const k = gt(trai ? b : a), kq = gt(c);
  if (p === "+") return { ten: "số hạng", x: t`${kq} − ${k}` };
  if (p === "×") return { ten: "thừa số", x: t`${kq} : ${k}` };
  if (p === "−") return trai ? { ten: "số bị trừ", x: t`${kq} + ${k}` } : { ten: "số trừ", x: t`${k} − ${kq}` };
  return trai ? { ten: "số bị chia", x: t`${kq} × ${k}` } : { ten: "số chia", x: t`${k} : ${kq}` };
}
