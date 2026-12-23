/** Ván "Ghép phân số": 3 vòng, mỗi vòng 4 cặp hình và thẻ. Câu lấy từ bộ sinh đề Toán đúng khối lớp. */
import type { Lop } from "../kieu";
import { dungCau } from "../luyen-tap/luot";
import type { NguonTroChoi } from "./ghi-on-logic";

export interface Cap {
  nguon: NguonTroChoi;
  /** Hình vẽ: `nguyen` hình tô kín, rồi một hình tô tu/mau */
  nguyen: number; tu: number; mau: number; kieu: "tron" | "thanh";
  /** Chữ trên thẻ, dạng ChuToan: {3/4} hoặc 2{1/3} */
  the: string;
  giaTri: number;
}
export interface Vong { loiDan: string; goiY: string; cap: Cap[] }
export const SO_VONG = 3;
export const SO_CAP = 4;

type Loai = "mot-phan" | "phan-so" | "rut-gon" | "hon-so" | "lon-hon-1";
const LOI_DAN: Record<Loai, string> = {
  "mot-phan": "Mỗi hình đã tô một phần mấy?",
  "phan-so": "Phân số nào chỉ phần đã tô?",
  "rut-gon": "Chọn phân số tối giản bằng phần đã tô",
  "hon-so": "Hỗn số nào chỉ phần đã tô?",
  "lon-hon-1": "Phân số nào bằng phần đã tô? Mỗi hình tròn là 1",
};
/** Lời nhắc khi ghép nhầm, theo đúng việc bé phải làm ở vòng đó */
const GOI_Y: Record<Loai, string> = {
  "mot-phan": "Đếm xem hình được chia thành mấy phần bằng nhau.",
  "phan-so": "Đếm số phần bằng nhau của một hình, rồi đếm số phần đã tô.",
  "rut-gon": "Viết phân số chỉ phần đã tô, rồi chia cả tử số và mẫu số cho cùng một số.",
  "hon-so": "Đếm số hình tô kín làm phần nguyên, rồi xem hình còn lại tô mấy phần.",
  "lon-hon-1": "Đếm tất cả phần đã tô. Mẫu số là số phần của một hình tròn.",
};
const KE_HOACH: Record<3 | 4 | 5, Loai[]> = {
  3: ["mot-phan", "mot-phan", "mot-phan"],
  4: ["phan-so", "phan-so", "rut-gon"],
  5: ["hon-so", "lon-hon-1", "rut-gon"],
};

function thu(loai: Loai, hat: number): Cap | null {
  const nguon: NguonTroChoi = loai === "mot-phan" ? { maBai: "T3-08", mucDo: 1, mau: "to", hat }
    : loai === "hon-so" ? { maBai: "T5-01", mucDo: 1, mau: "raHS", hat }
    : loai === "lon-hon-1" ? { maBai: "T5-01", mucDo: 1, mau: "raPS", hat }
    : loai === "rut-gon" ? { maBai: "T4-07", mucDo: 2, mau: "rutGon", hat }
    : { maBai: "T4-07", mucDo: 1, mau: "to", hat };
  const c = dungCau(nguon);
  if (c.dang !== "chon" && c.dang !== "dien-so") return null;
  if (loai === "hon-so" || loai === "lon-hon-1") {
    let n: number, a: number, b: number;
    if (loai === "hon-so") {
      const k = /^(\d+)\{(\d+)\/(\d+)\}$/.exec(c.dapAn);
      if (!k) return null;
      [n, a, b] = [+k[1], +k[2], +k[3]];
    } else {
      const k = /^\{(\d+)\/(\d+)\}$/.exec(c.dapAn);
      if (!k) return null;
      b = +k[2]; n = Math.floor(+k[1] / b); a = +k[1] % b;
    }
    if (!n || !a || n > 2) return null; // nhiều hình tròn quá thì khó đếm trên điện thoại
    return { nguon, nguyen: n, tu: a, mau: b, kieu: "tron", the: c.dapAn, giaTri: n + a / b };
  }
  if (loai === "rut-gon") {
    // Hình vẽ đúng phân số chưa rút gọn ở đề, để khi ôn lại bé gặp đúng việc rút gọn
    const k = /\{(\d+)\/(\d+)\}/.exec(c.de);
    if (!k || +k[2] > 12) return null; // nhiều phần quá thì khó đếm
    const tu = +k[1], mau = +k[2];
    return { nguon, nguyen: 0, tu, mau, kieu: hat % 2 ? "tron" : "thanh", the: c.dapAn, giaTri: tu / mau };
  }
  const h = c.hinh;
  if (h?.loai !== "phan-so") return null;
  return { nguon, nguyen: 0, tu: h.tu, mau: h.mau, kieu: h.kieu, the: c.dapAn, giaTri: h.tu / h.mau };
}

/** Trong một vòng không có hai thẻ bằng nhau, để mỗi hình chỉ ghép được với một thẻ */
export function taoVan(lop: Lop, hat: number): Vong[] {
  const khoi = lop === 3 || lop === 4 ? lop : 5;
  let h = hat;
  const daCo = new Set<string>();
  return KE_HOACH[khoi].map((loai) => {
    const cap: Cap[] = [];
    for (let i = 0; cap.length < SO_CAP && i < 2000; i++) {
      const x = thu(loai, h++);
      if (!x || cap.some((y) => Math.abs(y.giaTri - x.giaTri) < 1e-9)) continue;
      const khoa = `${x.nguyen} ${x.tu}/${x.mau}`;
      if (daCo.has(khoa) && i < 200) continue;
      daCo.add(khoa);
      cap.push(x);
    }
    return { loiDan: LOI_DAN[loai], goiY: GOI_Y[loai], cap };
  });
}
