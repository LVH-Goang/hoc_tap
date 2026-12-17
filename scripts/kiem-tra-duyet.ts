// Chặn bản phát hành khi còn nội dung chưa duyệt. Chỉ đọc và liệt kê, không đổi trạng thái gì.
import { DS_BAI } from "../src/noi-dung";
import { BO_SINH } from "../src/toan";

export interface MucDuyet { loai: string; ma: string; ten: string; trangThai: string }
/** Bộ sinh chỉ được coi là đã duyệt khi câu của MỌI mẫu đều mang trạng thái "da-duyet" */
export function mucCanDuyet(): MucDuyet[] {
  const bai = DS_BAI.map((b) => ({ loai: "Bài giảng", ma: b.ma, ten: b.ten, trangThai: b.trangThai as string }));
  const bo = Object.values(BO_SINH).map((b) => {
    const tt = ([1, 2, 3] as const).flatMap((m) => Object.keys(b.mau[m]).map((t) => b.sinhDe(1, m, t).trangThai as string));
    return { loai: "Bộ sinh đề", ma: b.ma, ten: DS_BAI.find((x) => x.ma === b.ma)?.ten ?? "(chưa có bài giảng)", trangThai: tt.find((x) => x !== "da-duyet") ?? "da-duyet" };
  });
  return [...bai, ...bo];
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
