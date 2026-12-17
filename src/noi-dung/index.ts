import { sBaiHoc, type BaiHoc, type Lop } from "../kieu";
import l1 from "./toan-lop-1.json" with { type: "json" };
import l2 from "./toan-lop-2.json" with { type: "json" };
import l3 from "./toan-lop-3.json" with { type: "json" };
import l4 from "./toan-lop-4.json" with { type: "json" };
import l5 from "./toan-lop-5.json" with { type: "json" };

export const DS_BAI: BaiHoc[] = [l1, l2, l3, l4, l5].flatMap((f) => sBaiHoc.array().parse(f));
export const BAI: Record<string, BaiHoc> = Object.fromEntries(DS_BAI.map((b) => [b.ma, b]));
export const BAI_THEO_LOP = Object.fromEntries(([1, 2, 3, 4, 5] as Lop[]).map((l) => [l, DS_BAI.filter((b) => b.lop === l)])) as Record<Lop, BaiHoc[]>;

export function chuDeCuaLop(lop: Lop): { ten: string; bai: BaiHoc[] }[] {
  const nhom = new Map<string, BaiHoc[]>();
  for (const b of BAI_THEO_LOP[lop]) nhom.set(b.chuDe, [...(nhom.get(b.chuDe) ?? []), b]);
  return [...nhom].map(([ten, bai]) => ({ ten, bai }));
}
