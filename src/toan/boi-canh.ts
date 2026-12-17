import type { May } from "./cong-cu";

/** Đồ vật có hình vẽ trong thanh-phan/Vat.tsx, kèm đúng từ chỉ loại */
export const VAT = [
  { ma: "tao", ten: "quả táo" },
  { ma: "hoa", ten: "bông hoa" },
  { ma: "ca", ten: "con cá" },
  { ma: "bong", ten: "quả bóng" },
  { ma: "la", ten: "chiếc lá" },
  { ma: "ca-rot", ten: "củ cà rốt" },
] as const;
export const vatDem = (r: May) => r.chon(VAT);
