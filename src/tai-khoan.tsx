import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { dichVuChuaCauHinh, moDichVu, type DichVuTaiKhoan, type DongY, type PhienPhuHuynh, type TrangThaiDongBo } from "./luu-tru/tai-khoan";

interface TaiKhoan {
  dv: DichVuTaiKhoan;
  /** null: chưa đăng nhập (bé học thử) */
  phien: PhienPhuHuynh | null;
  /** Đã kiểm tra xong phiên lúc mở web */
  san: boolean;
  dongBo: TrangThaiDongBo;
}
const NguCanh = createContext<TaiKhoan | null>(null);
export function useTaiKhoan(): TaiKhoan {
  const v = useContext(NguCanh);
  if (!v) throw new Error("useTaiKhoan phải nằm trong NguonTaiKhoan");
  return v;
}
export type { DongY };

/**
 * Nằm ngoài NguonVuon. Chưa có cấu hình backend thì `dv.coBackend` là false và không có gì được gọi ra mạng.
 * Chưa đăng nhập thì `phien` là null và dịch vụ thật cũng không gọi mạng.
 */
export function NguonTaiKhoan({ children }: { children: ReactNode }) {
  const [dv, datDv] = useState<DichVuTaiKhoan>(() => dichVuChuaCauHinh());
  const [phien, datPhien] = useState<PhienPhuHuynh | null>(null);
  const [san, datSan] = useState(false);
  const [dongBo, datDongBo] = useState<TrangThaiDongBo>({ loai: "chua-cau-hinh" });
  useEffect(() => {
    let con = true, huy1 = () => {}, huy2 = () => {};
    void (async () => {
      const d = await moDichVu();
      if (!con) return;
      let p: PhienPhuHuynh | null = null;
      try { p = await d.phien(); } catch { /* không đọc được phiên thì coi như chưa đăng nhập */ }
      if (!con) return;
      huy1 = d.ngheDoiPhien((x) => datPhien(x)); huy2 = d.ngheDongBo(datDongBo);
      datDv(d); datPhien(p); datDongBo(d.trangThaiDongBo()); datSan(true);
    })();
    return () => { con = false; huy1(); huy2(); };
  }, []);
  const gt = useMemo(() => ({ dv, phien, san, dongBo }), [dv, phien, san, dongBo]);
  // Không chặn màn hình bé: phiên kiểm tra xong sau thì các màn hình phụ huynh mới đổi theo
  return <NguCanh.Provider value={gt}>{children}</NguCanh.Provider>;
}
