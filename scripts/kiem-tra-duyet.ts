// Chặn bản phát hành khi còn nội dung chưa duyệt. Chỉ đọc và liệt kê, không đổi trạng thái gì.
import { CAU_TV, DS_BAI, DS_BAI_TV } from "../src/noi-dung";
import { BO_SINH } from "../src/toan";
import soTay from "../src/cong-cu/so-tay.json" with { type: "json" };
import { TU_BAT } from "../src/tro-choi/bat-chu-logic";
import chinhTa from "../src/tro-choi/chinh-ta.json" with { type: "json" };
import xepCau from "../src/tro-choi/xep-cau.json" with { type: "json" };
import { docTep, type TepNoiDung } from "./kiem-tra-noi-dung";

export interface MucDuyet { loai: string; ma: string; ten: string; trangThai: string }
/** Bộ sinh chỉ được coi là đã duyệt khi câu của MỌI mẫu đều mang trạng thái "da-duyet". Câu soạn sẵn thì xét từng câu. */
export function mucCanDuyet(baiTv = DS_BAI_TV, cauTv = CAU_TV, tepKhac = docTep().filter((t) => t.mon !== "V"), rieng: NoiDungRieng = RIENG): MucDuyet[] {
  const bai = [...DS_BAI, ...baiTv].map((b) => ({ loai: "Bài giảng", ma: b.ma, ten: b.ten, trangThai: b.trangThai as string }));
  const bo = Object.values(BO_SINH).map((b) => {
    const tt = ([1, 2, 3] as const).flatMap((m) => Object.keys(b.mau[m]).map((t) => b.sinhDe(1, m, t).trangThai as string));
    return { loai: "Bộ sinh đề", ma: b.ma, ten: DS_BAI.find((x) => x.ma === b.ma)?.ten ?? "(chưa có bài giảng)", trangThai: tt.find((x) => x !== "da-duyet") ?? "da-duyet" };
  });
  const cau = cauTv.map((c) => ({ loai: "Câu hỏi", ma: c.maBai, ten: `${c.id}: ${c.de}`, trangThai: c.trangThai as string }));
  return [...bai, ...bo, ...cau, ...mucMonKhac(tepKhac), ...mucRieng(rieng)];
}

/** Nội dung tự viết nằm ngoài src/noi-dung: sổ tay và dữ liệu trò chơi. Thêm nguồn mới thì thêm ở đây (tests/duyet.test.ts đếm lại). */
export interface NoiDungRieng {
  soTay: { id: string; lop: number; ten: string; trangThai?: string }[];
  chinhTa: { lop: number; dung: string; trangThai?: string }[];
  xepCau: { lop: number; cau: string; trangThai?: string }[];
  tuBat: { tu: string; nghia: string; maBai: string; trangThai?: string }[];
}
const RIENG: NoiDungRieng = { soTay, chinhTa: chinhTa.tu, xepCau: xepCau.cau, tuBat: TU_BAT };
function mucRieng({ soTay, chinhTa, xepCau, tuBat }: NoiDungRieng): MucDuyet[] {
  const muc = (loai: string, ma: string, ten: string, trangThai?: string) => ({ loai, ma, ten, trangThai: trangThai ?? "(thiếu)" });
  return [
    ...soTay.map((m) => muc("Sổ tay", m.id, m.ten, m.trangThai)),
    ...chinhTa.map((t) => muc("Chính tả", `lớp ${t.lop}`, t.dung, t.trangThai)),
    ...xepCau.map((c) => muc("Xếp câu", `lớp ${c.lop}`, c.cau, c.trangThai)),
    ...tuBat.map((t) => muc("Bắt chữ", t.maBai, `${t.tu} (${t.nghia})`, t.trangThai)),
  ];
}

/** Môn khác chưa được src/noi-dung/index.ts nạp nên đọc thẳng JSON. File thiếu hay hỏng cũng chặn, không lặng lẽ bỏ qua. */
function mucMonKhac(tep: TepNoiDung[]): MucDuyet[] {
  return tep.flatMap(({ mon, lop, duLieu }) => {
    const d = (duLieu ?? {}) as { bai?: unknown; cauHoi?: unknown; loiDoc?: string };
    if (!Array.isArray(d.bai) || !Array.isArray(d.cauHoi)) return [{ loai: "File", ma: `${mon} lớp ${lop}`, ten: d.loiDoc ?? "thiếu mảng bai hoặc cauHoi", trangThai: "không đọc được" }];
    type Muc = { ma?: string; ten?: string; id?: string; maBai?: string; de?: string; trangThai?: string; doc?: { loi?: string }; hinhLuaChon?: Record<string, string>; tiengAnh?: { tu?: unknown[]; mau?: unknown[] } } | null;
    const tt = (x: Muc) => String(x?.trangThai ?? "(thiếu)");
    return [
      // Trường của Tiếng Anh duyệt chung với bài hoặc câu chứa nó, nên liệt kê kèm để người duyệt biết phải xem cả
      ...(d.bai as Muc[]).map((b) => ({ loai: "Bài giảng", ma: String(b?.ma), ten: `${b?.ten}${b?.tiengAnh ? ` [tiengAnh: ${b.tiengAnh.tu?.length ?? 0} từ, ${b.tiengAnh.mau?.length ?? 0} mẫu câu]` : ""}`, trangThai: tt(b) })),
      ...(d.cauHoi as Muc[]).map((c) => ({ loai: "Câu hỏi", ma: String(c?.maBai), ten: `${c?.id}: ${c?.de}${c?.doc ? ` [doc.loi: ${c.doc.loi}]` : ""}${c?.hinhLuaChon ? ` [hinhLuaChon: ${Object.entries(c.hinhLuaChon).map(([k, v]) => `${k} → ${v}`).join("; ")}]` : ""}`, trangThai: tt(c) })),
    ];
  });
}
export const chuaDuyet = (ds: MucDuyet[]) => ds.filter((x) => x.trangThai !== "da-duyet");

if (process.argv[1]?.replaceAll("\\", "/").endsWith("/kiem-tra-duyet.ts")) {
  const ds = mucCanDuyet(), con = chuaDuyet(ds);
  for (const x of con) console.log(`${x.loai.padEnd(11)} ${x.ma}  ${x.ten}: ${x.trangThai}`);
  if (con.length || !ds.length) {
    console.error(`\nDừng phát hành: còn ${con.length} trên ${ds.length} mục chưa duyệt. Người duyệt đổi trạng thái rồi chạy lại.`);
    process.exitCode = 1;
  } else console.log(`Cả ${ds.length} mục đã duyệt.`);
}
