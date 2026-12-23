import { createContext, useContext, type ReactNode } from "react";
import type { DichVuQuanTri, DichVuThanhToan } from "./luu-tru/thanh-toan";

/** Màn hình chặng 6 lấy dịch vụ qua hai hook này, không tự tạo dịch vụ (quy tắc 6). main.tsx cấp bản thật hoặc bản giả lập. */
interface Gia { thanhToan: DichVuThanhToan; quanTri: DichVuQuanTri }
const Ctx = createContext<Gia | null>(null);

export function NguonThanhToan({ thanhToan, quanTri, children }: Gia & { children: ReactNode }) {
  return <Ctx.Provider value={{ thanhToan, quanTri }}>{children}</Ctx.Provider>;
}

function dung(): Gia {
  const v = useContext(Ctx);
  if (!v) throw new Error("Hook thanh toán phải nằm trong NguonThanhToan");
  return v;
}
export const useThanhToan = (): DichVuThanhToan => dung().thanhToan;
export const useQuanTri = (): DichVuQuanTri => dung().quanTri;
