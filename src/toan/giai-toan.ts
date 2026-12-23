import { vs, type CauTho } from "./cong-cu";

/** Câu cuối của mọi đề tự luận Toán */
export const YEU_CAU = "Con viết phép tính rồi viết đáp số.";

/**
 * Câu tự luận Toán, chấm bằng luật (src/luyen-tap/cham-tu-luan.ts).
 * - loiGiai: một câu gợi cách nghĩ, không có dấu "=".
 * - dong: các dòng phép tính mẫu, mỗi dòng "a + b = c (đơn vị)"; không đặt nhãn có dấu hai chấm trước phép tính vì máy sẽ đọc ":" là phép chia.
 * - ketQuaCan: chỉ điền kết quả trung gian chắc chắn phải có; bài có nhiều cách giải thì bỏ trống.
 * Đáp số luôn tính bằng code của bộ sinh, không gõ tay.
 */
export function giaiToan(de: string, dapAn: number | string, loiGiai: string, dong: readonly string[], t: { donVi?: string; ketQuaCan?: readonly (number | string)[] } = {}): CauTho {
  const d = typeof dapAn === "number" ? vs(dapAn) : dapAn;
  return {
    dang: "giai-toan",
    de: `${de}\n${YEU_CAU}`,
    dapAn: d,
    donVi: t.donVi,
    ketQuaCan: t.ketQuaCan?.length ? t.ketQuaCan.map((x) => (typeof x === "number" ? vs(x) : x)) : undefined,
    giaiThich: [loiGiai, ...dong, `Đáp số: ${d}${t.donVi ? ` ${t.donVi}` : ""}.`],
  };
}
