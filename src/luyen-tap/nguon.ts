import type { CauHoi, MucDo } from "../kieu";
import { CAU_KHAC, CAU_TV } from "../noi-dung";
import { bam } from "../noi-dung/xao";
import { BO_SINH } from "../toan";
import type { BoSinh } from "../toan/cong-cu";

/** Nguồn câu của một bài. Câu soạn sẵn có thêm hatCo: danh sách hạt đúng bằng các câu đang có. */
export interface NguonCau extends BoSinh { hatCo?: (mucDo?: MucDo, mau?: string) => number[] }

/**
 * Câu soạn sẵn đóng vai một "bộ sinh đề": hạt giống chọn câu trong nhóm (mức độ, mẫu).
 * Nhờ vậy lượt 10 câu, ôn lại và đồng bộ dùng chung một cách lưu với Toán.
 */
function boSoanSan(ma: string, ds: CauHoi[]): NguonCau {
  const mau: BoSinh["mau"] = { 1: {}, 2: {}, 3: {} };
  const nhom = new Map<string, CauHoi[]>();
  // Hạt là số băm từ mã câu: thêm, bớt, xếp lại câu ở bản sau thì lượt dở và lịch sử vẫn trỏ đúng câu cũ
  const theoHat = new Map(ds.map((c) => [bam(c.id), c]));
  for (const c of ds) {
    const k = `${c.mucDo}|${c.mau}`;
    nhom.set(k, [...(nhom.get(k) ?? []), c]);
    mau[c.mucDo][c.mau] = () => c as never;
  }
  return {
    ma, mau,
    hatCo: (mucDo, tenMau) => ds.filter((c) => (!mucDo || c.mucDo === mucDo) && (!tenMau || c.mau === tenMau)).map((c) => bam(c.id)),
    sinhDe(hat: number, mucDo: MucDo, tenMau?: string) {
      const dung = theoHat.get(hat);
      if (dung) return dung;
      const kho = (tenMau && nhom.get(`${mucDo}|${tenMau}`)) || ds.filter((c) => c.mucDo === mucDo);
      const chon = kho.length ? kho : ds;
      return chon[Math.abs(hat) % chon.length];
    },
  };
}

const theoBai = new Map<string, CauHoi[]>();
for (const c of [...CAU_TV, ...CAU_KHAC]) theoBai.set(c.maBai, [...(theoBai.get(c.maBai) ?? []), c]);

/** Mọi nguồn câu hỏi, tra theo mã bài */
export const NGUON: Record<string, NguonCau> = { ...BO_SINH, ...Object.fromEntries([...theoBai].map(([ma, ds]) => [ma, boSoanSan(ma, ds)])) };
