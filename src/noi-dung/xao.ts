import type { CauHoi } from "../kieu";

/** Số 31 bit băm từ chữ (FNV-1a), vừa cột số nguyên trên máy chủ */
export function bam(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) % 2147483647;
}

/** Xáo lựa chọn của câu soạn sẵn để đáp án không nằm theo thứ tự người soạn. Cùng câu luôn ra cùng thứ tự. */
export function xao(c: CauHoi): CauHoi {
  if (c.dang !== "chon" && c.dang !== "noi" && c.dang !== "sap-xep") return c;
  const luaChon = c.luaChon.map((x, i) => [bam(`${c.id}|${i}|${x}`), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  // Sắp xếp hay nối mà hiện sẵn đúng thứ tự (thẳng hàng) thì bé khỏi làm: dịch đi một vị trí
  if ((c.dang === "sap-xep" || c.dang === "noi") && luaChon.join("|") === c.dapAn.join("|")) luaChon.push(luaChon.shift()!);
  return { ...c, luaChon };
}
