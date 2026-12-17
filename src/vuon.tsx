import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { khoTam, moKho, type KhoDuLieu } from "./luu-tru/kho";
import type { Be, LuotHoc, TienDo, TraLoiLuu } from "./luu-tru/kieu-luu";
import { maMoi, tienDoMoi } from "./luu-tru/kieu-luu";

interface Vuon {
  dsBe: Be[];
  be: Be | null;
  td: TienDo | null;
  /** false khi máy không lưu được tiến độ */
  luuDuoc: boolean;
  chonBe: (id: string) => Promise<void>;
  luuBe: (be: Be) => Promise<void>;
  capNhat: (fn: (td: TienDo) => TienDo) => TienDo;
  ghiTraLoi: (d: Omit<TraLoiLuu, "beId" | "id">) => void;
  ghiLuotHoc: (l: Omit<LuotHoc, "beId">) => void;
}
const NguCanh = createContext<Vuon | null>(null);
export function useVuon(): Vuon {
  const v = useContext(NguCanh);
  if (!v) throw new Error("useVuon phải nằm trong NguonVuon");
  return v;
}
/** Dùng ở các màn hình đã có bé */
export function useBe() {
  const v = useVuon();
  if (!v.be || !v.td) throw new Error("Chưa chọn bé");
  return { ...v, be: v.be, td: v.td };
}

export function NguonVuon({ children, dangTai }: { children: ReactNode; dangTai: ReactNode }) {
  const kho = useRef<KhoDuLieu>(khoTam());
  const tdRef = useRef<TienDo | null>(null);
  const [san, datSan] = useState(false);
  const [luuDuoc, datLuuDuoc] = useState(true);
  const [dsBe, datDsBe] = useState<Be[]>([]);
  const [be, datBe] = useState<Be | null>(null);
  const [td, datTd] = useState<TienDo | null>(null);

  const loiGhi = useRef(false);
  const thu = useCallback(async (viec: Promise<unknown>) => { try { await viec; } catch { loiGhi.current = true; datLuuDuoc(false); } }, []);

  // Mở web ở hai tab: quay lại tab nào thì đọc bản mới nhất, để không ghi đè việc bé vừa làm ở tab kia
  useEffect(() => {
    const docLai = async () => {
      const cu = tdRef.current;
      if (document.hidden || !cu || loiGhi.current || !kho.current.benVung) return;
      try {
        const moi = await kho.current.docTienDo(cu.beId);
        if (tdRef.current === cu && JSON.stringify(moi) !== JSON.stringify(cu)) { tdRef.current = moi; datTd(moi); }
      } catch { /* đọc không được thì giữ bản đang có */ }
    };
    addEventListener("focus", docLai); document.addEventListener("visibilitychange", docLai);
    return () => { removeEventListener("focus", docLai); document.removeEventListener("visibilitychange", docLai); };
  }, []);

  useEffect(() => {
    let con = true;
    (async () => {
      let k = await moKho(), ds: Be[] = [], dang: Be | null = null, t: TienDo | null = null;
      try {
        ds = await k.dsBe();
        const id = await k.docCaiDat("beDangHoc");
        dang = ds.find((b) => b.id === id) ?? null;
        t = dang && (await k.docTienDo(dang.id));
      } catch { k = khoTam(); ds = []; dang = null; t = null; }
      if (!con) return;
      kho.current = k; tdRef.current = t;
      datLuuDuoc(k.benVung); datDsBe(ds); datBe(dang); datTd(t); datSan(true);
    })();
    return () => { con = false; };
  }, []);

  const gt = useMemo<Vuon>(() => {
    const vao = async (b: Be) => {
      let t = tienDoMoi(b.id);
      try { t = await kho.current.docTienDo(b.id); } catch { kho.current = khoTam(); datLuuDuoc(false); } // không ghi bản trắng đè lên bản chưa đọc được
      tdRef.current = t; datTd(t); datBe(b);
      void thu(kho.current.luuCaiDat("beDangHoc", b.id));
    };
    return {
      dsBe, be, td, luuDuoc,
      async chonBe(id) { const b = dsBe.find((x) => x.id === id); if (b) await vao(b); },
      async luuBe(b) {
        await thu(kho.current.luuBe(b));
        datDsBe((ds) => (ds.some((x) => x.id === b.id) ? ds.map((x) => (x.id === b.id ? b : x)) : [...ds, b]));
        if (be?.id === b.id) datBe(b); else await vao(b);
      },
      capNhat(fn) {
        const moi = fn(tdRef.current!);
        if (moi !== tdRef.current) { tdRef.current = moi; datTd(moi); void thu(kho.current.luuTienDo(moi)); }
        return moi;
      },
      ghiTraLoi(d) { if (tdRef.current) void thu(kho.current.ghiTraLoi({ ...d, id: maMoi(), beId: tdRef.current.beId })); },
      ghiLuotHoc(l) { if (tdRef.current) void thu(kho.current.ghiLuotHoc({ ...l, beId: tdRef.current.beId })); },
    };
  }, [dsBe, be, td, luuDuoc, thu]);

  return <NguCanh.Provider value={gt}>{san ? children : dangTai}</NguCanh.Provider>;
}
