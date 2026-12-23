/** Siêu thị mini (C9b): giá, đơn mua và tiền đúng phạm vi số của lớp 1–3. */
import type { Lop } from "../kieu";
import type { May } from "../toan/cong-cu";
import type { NguonTroChoi } from "./ghi-on-logic";

export const HANG = [
  { ma: "tao", ten: "Táo" }, { ma: "ca-rot", ten: "Cà rốt" }, { ma: "sua", ten: "Sữa" },
  { ma: "banh", ten: "Bánh" }, { ma: "but", ten: "Bút" }, { ma: "bong", ten: "Bóng" },
] as const;
export type MaHang = (typeof HANG)[number]["ma"];
export const SO_DON = 5;

export type LopSieuThi = 1 | 2 | 3;
export const lopSieuThi = (lop: Lop): LopSieuThi => (lop >= 3 ? 3 : (lop as LopSieuThi));

/** Lớp 1: trong phạm vi 10. Lớp 2: tròn trăm, đến 1000. Lớp 3: tròn nghìn, đến 100 000. */
export const CAP: Record<LopSieuThi, { donVi: string; to: number[]; soMon: number[]; tongToiDa: number; toDua: number[] }> = {
  1: { donVi: "xu", to: [1, 2, 5], soMon: [2, 2, 2, 2, 2], tongToiDa: 9, toDua: [10] },
  2: { donVi: "đồng", to: [100, 200, 500], soMon: [2, 2, 2, 2, 2], tongToiDa: 900, toDua: [500, 1000] },
  3: { donVi: "đồng", to: [1000, 2000, 5000, 10000, 20000, 50000], soMon: [2, 2, 3, 3, 3], tongToiDa: 90000, toDua: [50000, 100000] },
};

export type Gia = Record<MaHang, number>;
export function taoGia(lop: LopSieuThi, r: May): Gia {
  const so = lop === 1 ? r.xao([1, 2, 3, 4, 5, 6]) : lop === 2 ? r.xao([1, 2, 3, 4, 5, 6]).map((x) => x * 100) : r.khac(6, 3, 28).map((x) => x * 1000);
  return Object.fromEntries(HANG.map((h, i) => [h.ma, so[i]])) as Gia;
}

export interface Don {
  mon: MaHang[];
  tong: number;
  /** "tra": bé trả đúng số tiền. "thoi": khách đưa tờ lớn, bé trả lại tiền thừa. */
  kieu: "tra" | "thoi";
  dua: number;
  dapAn: number;
  /** kiểu câu trong bộ Toán để đưa vào lịch ôn khi bé chưa làm đúng */
  on: NguonTroChoi;
}

const ON: Record<LopSieuThi, Record<Don["kieu"], Omit<NguonTroChoi, "hat">>> = {
  1: { tra: { maBai: "T1-04", mucDo: 2, mau: "cong" }, thoi: { maBai: "T1-04", mucDo: 2, mau: "tru" } },
  2: { tra: { maBai: "T2-04", mucDo: 1, mau: "tronTram" }, thoi: { maBai: "T2-04", mucDo: 1, mau: "tru" } },
  3: { tra: { maBai: "T3-03", mucDo: 1, mau: "tronNghin" }, thoi: { maBai: "T3-03", mucDo: 1, mau: "tronNghin" } },
};
const KIEU: Don["kieu"][] = ["tra", "thoi", "tra", "thoi", "thoi"];

export function taoDon(lop: LopSieuThi, gia: Gia, i: number, r: May): Don {
  const c = CAP[lop], kieu = KIEU[i % KIEU.length];
  const mon = r.lap(() => r.lay(HANG, c.soMon[i % c.soMon.length]).map((h) => h.ma), (ds) => ds.reduce((a, m) => a + gia[m], 0) <= c.tongToiDa);
  const tong = mon.reduce((a, m) => a + gia[m], 0);
  const dua = kieu === "thoi" ? c.toDua.find((x) => x > tong)! : tong;
  return { mon, tong, kieu, dua, dapAn: kieu === "thoi" ? dua - tong : tong, on: { ...ON[lop][kieu], hat: r.so(1, 1_000_000) } };
}
