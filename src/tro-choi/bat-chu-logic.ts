/** Ván "Bắt chữ tiếng Anh": hiện hình, chọn từ đúng. Chỉ dùng từ đã có trong bài giảng Tiếng Anh (test đối chiếu). */
import type { Lop, MucDo } from "../kieu";
import { CAU_KHAC } from "../noi-dung";
import { bam } from "../noi-dung/xao";
import type { NguonTroChoi } from "./ghi-on-logic";

export const SO_CAU_BAT = 10;

/** Mẫu câu của bài dùng để ôn lại từ bắt sai */
export const MAU_BAI: Record<string, string> = {
  "A1-02": "nhìn hình chọn từ", "A2-01": "nhìn hình chọn từ", "A2-02": "nhìn hình chọn từ",
  "A4-02": "điền từ", "A5-01": "nối hoạt động", "A5-02": "chọn tên nghề",
};

export interface TuBat {
  tu: string;
  nghia: string;
  maBai: string;
  /** các từ cùng nhóm làm lựa chọn nhiễu cho nhau */
  nhom: "mau" | "co-the" | "quan-ao" | "viec-ngay" | "so-thich" | "nghe";
  trangThai: "cho-duyet" | "da-duyet";
}
const nhom = (nhomTu: TuBat["nhom"], maBai: string, ds: [string, string][]): TuBat[] =>
  ds.map(([tu, nghia]) => ({ tu, nghia, maBai, nhom: nhomTu, trangThai: "cho-duyet" }));

/** Chỉ có từ mà hình vẽ không thể nhầm với từ khác cùng nhóm */
export const TU_BAT: TuBat[] = [
  ...nhom("mau", "A1-02", [["red", "màu đỏ"], ["green", "màu xanh lá cây"], ["yellow", "màu vàng"], ["white", "màu trắng"]]),
  ...nhom("co-the", "A2-01", [["eye", "mắt"], ["ear", "tai"], ["nose", "mũi"], ["mouth", "miệng"], ["head", "đầu"], ["hand", "bàn tay"]]),
  ...nhom("quan-ao", "A2-02", [["hat", "cái mũ"], ["shirt", "áo sơ mi"], ["dress", "váy liền"], ["coat", "áo khoác"], ["shoes", "đôi giày"], ["socks", "đôi tất"]]),
  ...nhom("viec-ngay", "A4-02", [["get up", "thức dậy"], ["have breakfast", "ăn sáng"], ["go to school", "đi học"], ["do homework", "làm bài tập"], ["go to bed", "đi ngủ"]]),
  ...nhom("so-thich", "A5-01", [["read books", "đọc sách"], ["play football", "đá bóng"], ["ride a bike", "đi xe đạp"], ["draw pictures", "vẽ tranh"], ["listen to music", "nghe nhạc"], ["cook", "nấu ăn"]]),
  ...nhom("nghe", "A5-02", [["teacher", "giáo viên"], ["doctor", "bác sĩ"], ["pilot", "phi công"], ["farmer", "nông dân"], ["singer", "ca sĩ"]]),
];

export interface CauBat {
  nguon: NguonTroChoi;
  tu: string;
  nghia: string;
  luaChon: string[];
}

const tron = <T,>(ds: T[], khoa: (x: T) => string) => [...ds].sort((a, b) => bam(khoa(a)) - bam(khoa(b)));
const nguonCua = (t: TuBat): NguonTroChoi => {
  const mau = MAU_BAI[t.maBai];
  const mucDo: MucDo = CAU_KHAC.find((c) => c.maBai === t.maBai && c.mau === mau)?.mucDo ?? 1;
  return { maBai: t.maBai, mau, mucDo, hat: bam(`bat-chu|${t.tu}`) };
};

/** Lớp 3 ôn từ lớp 1–2. Lớp 4, 5: ưu tiên từ của lớp mình, thiếu thì thêm từ lớp dưới. */
export function taoVanBat(lop: Lop, hat: number): CauBat[] {
  const xep = tron(TU_BAT.filter((t) => +t.maBai[1] <= lop), (t) => `${hat}|${t.tu}`);
  const uu = [...xep.filter((t) => +t.maBai[1] === lop), ...xep.filter((t) => +t.maBai[1] !== lop)];
  return tron(uu.slice(0, SO_CAU_BAT), (t) => `${hat + 1}|${t.tu}`).map((t) => {
    const nhieu = tron(TU_BAT.filter((x) => x.nhom === t.nhom && x.tu !== t.tu), (x) => `${hat}|${t.tu}|${x.tu}`).slice(0, 2);
    return { nguon: nguonCua(t), tu: t.tu, nghia: t.nghia, luaChon: tron([t, ...nhieu], (x) => `${hat + 2}|${t.tu}|${x.tu}`).map((x) => x.tu) };
  });
}
