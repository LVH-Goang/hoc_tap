// Bản phát hành phải chặn MỌI nội dung tự viết còn "cho-duyet", kể cả sổ tay và dữ liệu trò chơi.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chuaDuyet, mucCanDuyet } from "../scripts/kiem-tra-duyet";
import { BO_SINH } from "../src/toan";
import { TU_BAT } from "../src/tro-choi/bat-chu-logic";

/** Mọi đối tượng có "trangThai" trong một file JSON, đếm thẳng từ file chứ không qua hàm của web */
const mucTrongTep = (x: unknown): number =>
  Array.isArray(x) ? x.reduce((t: number, y) => t + mucTrongTep(y), 0)
    : x && typeof x === "object" ? ("trangThai" in x ? 1 : 0) + Object.values(x).reduce((t: number, y) => t + mucTrongTep(y), 0) : 0;
const demJson = (tep: string) => mucTrongTep(JSON.parse(readFileSync(tep, "utf8")));
const tepJson = readdirSync("src", { recursive: true }).map(String).filter((f) => f.endsWith(".json")).map((f) => `src/${f.replaceAll("\\", "/")}`);

const RIENG = [
  { tep: "src/cong-cu/so-tay.json", loai: "Sổ tay" },
  { tep: "src/tro-choi/chinh-ta.json", loai: "Chính tả" },
  { tep: "src/tro-choi/xep-cau.json", loai: "Xếp câu" },
];

describe("chặn phát hành: sổ tay và trò chơi", () => {
  const ds = mucCanDuyet();
  const cua = (loai: string) => ds.filter((x) => x.loai === loai);

  it.each(RIENG)("$tep: mỗi mục đều được quét", ({ tep, loai }) => {
    expect(demJson(tep)).toBeGreaterThan(0);
    expect(cua(loai).length).toBe(demJson(tep));
  });
  it("từ của trò Bắt chữ đều được quét", () => {
    expect(cua("Bắt chữ").map((x) => x.ten)).toEqual(TU_BAT.map((t) => expect.stringContaining(t.tu)));
  });
  it("không sót file JSON nào trong src: thêm file nội dung mới mà quên quét thì hỏng ở đây", () => {
    const tong = tepJson.reduce((t, f) => t + demJson(f), 0);
    expect(ds.length).toBe(tong + TU_BAT.length + Object.keys(BO_SINH).length);
  });
  it("mỗi nguồn: cho-duyet hay thiếu trạng thái thì bị liệt kê, da-duyet thì không", () => {
    for (const nguon of ["soTay", "chinhTa", "xepCau", "tuBat"] as const) {
      const muc = (trangThai?: string) => {
        const m = { id: "st-x", ten: "x", lop: 1, dung: "x", cau: "x", tu: "x", nghia: "x", trangThai };
        return chuaDuyet(mucCanDuyet([], [], [], { soTay: [], chinhTa: [], xepCau: [], tuBat: [], [nguon]: [m] }))
          .filter((x) => x.loai !== "Bộ sinh đề" && x.loai !== "Bài giảng"); // hai loại này luôn lấy từ code Toán
      };
      expect(muc("cho-duyet"), nguon).toHaveLength(1);
      expect(muc(undefined), nguon).toHaveLength(1);
      expect(muc("da-duyet"), nguon).toEqual([]);
    }
  });
});
