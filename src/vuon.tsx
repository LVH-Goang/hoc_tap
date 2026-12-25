import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { khoTam, moKho, type KhoDuLieu } from "./luu-tru/kho";
import { nhapSaoLuu, xuatSaoLuu, type TepSaoLuu } from "./luu-tru/sao-luu";
import type { Be, LuotHoc, TienDo, TraLoiLuu } from "./luu-tru/kieu-luu";
import { maMoi, tienDoMoi } from "./luu-tru/kieu-luu";
import { quenBe } from "./luu-tru/ke-hoach-ngay";
import { ghiOnXong } from "./luyen-tap/gop";
import { ngayCua } from "./luyen-tap/lich-on";
import { useTaiKhoan } from "./tai-khoan";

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
  /** Đọc lại danh sách bé và tiến độ từ kho, sau khi đồng bộ kéo dữ liệu từ máy khác về */
  lamMoi: () => Promise<void>;
  /** Xoá mọi dữ liệu học trên máy này (đăng xuất ở máy dùng chung). Dữ liệu trên máy chủ giữ nguyên. */
  /** giuBe: mã các bé của tài khoản khác, không được xoá (bắt buộc truyền để nơi gọi không quên) */
  xoaDuLieuMay: (giuBe: string[]) => Promise<void>;
  /** Xoá một bé trên máy này và trên máy chủ nếu đã đăng nhập */
  xoaBe: (id: string) => Promise<void>;
  /** Kho dữ liệu hiện dùng, để dịch vụ đồng bộ đọc ghi. Màn hình không dùng trực tiếp. */
  kho: () => KhoDuLieu;
  /** Sửa hồ sơ một bé mà không đổi bé đang chọn (góc phụ huynh) */
  luuBeGiuChon: (be: Be) => Promise<void>;
  /** Tiến độ của một bé, không nạp lịch sử trả lời */
  docTienDoBe: (id: string) => Promise<TienDo>;
  docDuLieuBe: (id: string) => Promise<TepSaoLuu["be"][number] | undefined>;
  xuatDuLieu: (beIds: string[]) => Promise<TepSaoLuu>;
  nhapDuLieu: (tep: TepSaoLuu) => ReturnType<typeof nhapSaoLuu>;
  /** Xoá tiến độ, giữ hồ sơ: bé nhận mã mới để dữ liệu cũ không bị đồng bộ kéo về. Chỉ dùng cho bé chưa thuộc tài khoản. */
  datLaiTienDo: (id: string) => Promise<void>;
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
  const { dv } = useTaiKhoan();
  const kho = useRef<KhoDuLieu>(khoTam());
  const tdRef = useRef<TienDo | null>(null);
  const [san, datSan] = useState(false);
  const [luuDuoc, datLuuDuoc] = useState(true);
  const [dsBe, datDsBe] = useState<Be[]>([]);
  const [be, datBe] = useState<Be | null>(null);
  const [td, datTd] = useState<TienDo | null>(null);

  const loiGhi = useRef(false);
  // Bé có tiến độ đọc không được: đang giữ bản trắng trong bộ nhớ, không được ghi đè lên bản trong kho
  const khongDoc = useRef(new Set<string>());
  const thu = useCallback(async (viec: Promise<unknown>) => { try { await viec; } catch { loiGhi.current = true; datLuuDuoc(false); } }, []);

  // Việc người lớn vừa bấm (lưu, xoá): ghi hỏng thì phải báo lỗi ra màn hình, không được coi là xong
  const ghiChac = useCallback(async (viec: Promise<unknown>) => {
    try { await viec; } catch (e) { loiGhi.current = true; datLuuDuoc(false); throw new Error("Máy không ghi được dữ liệu. Thay đổi này chưa được lưu.", { cause: e }); }
  }, []);

  // Mở web ở hai tab: quay lại tab nào thì đọc bản mới nhất, để không ghi đè việc bé vừa làm ở tab kia
  useEffect(() => {
    const docLai = async () => {
      const cu = tdRef.current;
      if (document.hidden || !cu || loiGhi.current || !kho.current.benVung) return;
      try {
        const ds = await kho.current.dsBe(); // tab kia có thể vừa thêm hoặc xoá bé
        datDsBe(ds);
        if (!ds.some((x) => x.id === cu.beId)) { if (tdRef.current === cu) { tdRef.current = null; datTd(null); datBe(null); } return; }
        const moi = await kho.current.docTienDo(cu.beId);
        if (tdRef.current !== cu) return;
        khongDoc.current.delete(cu.beId);
        if (JSON.stringify(moi) !== JSON.stringify(cu)) { tdRef.current = moi; datTd(moi); }
      } catch { /* đọc không được thì giữ bản đang có */ }
    };
    addEventListener("focus", docLai); document.addEventListener("visibilitychange", docLai);
    return () => { removeEventListener("focus", docLai); document.removeEventListener("visibilitychange", docLai); };
  }, []);

  useEffect(() => {
    let con = true;
    (async () => {
      const k = await moKho();
      let ds: Be[] = [], dang: Be | null = null, t: TienDo | null = null, docDuoc = true;
      // Đọc lỗi một lần thì thử lại, và vẫn giữ kho thật: thay bằng kho tạm thì mọi việc ghi sau đó "thành công" mà mất hết
      const doc = <T,>(f: () => Promise<T>, neuHong: T) => f().catch(f).catch(() => { docDuoc = false; return neuHong; });
      ds = await doc(() => k.dsBe(), []);
      const id = await doc(() => k.docCaiDat("beDangHoc"), undefined);
      dang = ds.find((b) => b.id === id) ?? null;
      if (dang) {
        const beId = dang.id;
        t = await doc(() => k.docTienDo(beId), null);
        if (!t) { t = tienDoMoi(beId); khongDoc.current.add(beId); }
      }
      if (!con) return;
      kho.current = k; tdRef.current = t;
      datLuuDuoc(k.benVung && docDuoc); datDsBe(ds); datBe(dang); datTd(t); datSan(true);
    })();
    return () => { con = false; };
  }, []);

  // Cho động cơ đồng bộ biết kho (dịch vụ thật nạp sau nên chạy lại khi `dv` đổi): còn dòng chưa gửi sau khi tải lại thì gửi tiếp
  useEffect(() => { if (san) void dv.demChuaGui(kho.current).catch(() => 0); }, [dv, san]);

  const gt = useMemo<Vuon>(() => {
    const lamMoi = async () => {
      try {
        const ds = await kho.current.dsBe(); datDsBe(ds);
        const id = await kho.current.docCaiDat("beDangHoc"), dang = ds.find((x) => x.id === id) ?? null;
        if (dang) { const t = await kho.current.docTienDo(dang.id); khongDoc.current.delete(dang.id); tdRef.current = t; datTd(t); datBe(dang); }
        else if (be && !ds.some((x) => x.id === be.id)) { tdRef.current = null; datTd(null); datBe(null); }
      } catch { /* đọc không được thì giữ nguyên màn hình */ }
    };
    const vao = async (b: Be) => {
      let t = tienDoMoi(b.id);
      try { t = await kho.current.docTienDo(b.id); khongDoc.current.delete(b.id); }
      catch { khongDoc.current.add(b.id); datLuuDuoc(false); }
      tdRef.current = t; datTd(t); datBe(b);
      void thu(kho.current.luuCaiDat("beDangHoc", b.id));
    };
    const baoMoi = () => { if (tdRef.current) dv.baoDuLieuMoi(kho.current, tdRef.current.beId); };
    return {
      dsBe, be, td, luuDuoc,
      kho: () => kho.current,
      lamMoi,
      async luuBeGiuChon(b) {
        await ghiChac(kho.current.luuBe(b));
        void dv.luuBe(b, false);
        datDsBe((ds) => ds.map((x) => (x.id === b.id ? b : x)));
        if (be?.id === b.id) datBe(b);
      },
      docTienDoBe: (id) => kho.current.docTienDo(id),
      docDuLieuBe: async (id) => (await xuatSaoLuu(kho.current, [id])).be[0],
      xuatDuLieu: (beIds) => xuatSaoLuu(kho.current, beIds),
      async nhapDuLieu(tep) {
        const kq = await nhapSaoLuu(kho.current, tep);
        await lamMoi();
        void dv.dongBoNgay(kho.current).then(lamMoi).catch(() => undefined);
        return kq;
      },
      async datLaiTienDo(id) {
        const cu = dsBe.find((x) => x.id === id);
        if (!cu) return;
        const moi = { ...cu, id: maMoi() };
        await ghiChac(kho.current.thayBe(id, moi)); quenBe(id); // một giao dịch: hỏng thì vẫn còn đúng bé cũ
        datDsBe((ds) => ds.map((x) => (x.id === id ? moi : x)));
        if (be?.id === id) { const t = tienDoMoi(moi.id); tdRef.current = t; datTd(t); datBe(moi); void thu(kho.current.luuCaiDat("beDangHoc", moi.id)); }
      },
      async xoaDuLieuMay(giuBe) {
        let conLai: Be[] = [];
        await ghiChac(kho.current.xoaTatCa(giuBe));
        dsBe.filter((x) => !giuBe.includes(x.id)).forEach((x) => quenBe(x.id));
        try { conLai = await kho.current.dsBe(); } catch { /* đã xoá xong, chỉ không đọc lại được */ }
        tdRef.current = null; datTd(null); datBe(null); datDsBe(conLai);
      },
      async xoaBe(id) {
        // Ghi lệnh xoá chờ trước: xoá trên máy mà mất lệnh thì bé sống lại ở lần đồng bộ sau
        let huy = async () => {};
        await ghiChac((async () => { huy = await dv.xepXoaBe(kho.current, id); })());
        try { await ghiChac(kho.current.xoaBe(id)); } // máy không xoá được thì không đụng tới tài khoản
        catch (e) { await huy().catch(() => {}); throw e; }
        quenBe(id);
        void thu(dv.xoaBe(id) as Promise<unknown>);
        datDsBe((ds) => ds.filter((x) => x.id !== id));
        if (be?.id === id) { tdRef.current = null; datTd(null); datBe(null); void thu(kho.current.luuCaiDat("beDangHoc", "")); }
      },
      async chonBe(id) { const b = dsBe.find((x) => x.id === id); if (b) await vao(b); },
      luuBe(b) {
        const viec = (async () => {
          const moi = !dsBe.some((x) => x.id === b.id);
          await ghiChac(kho.current.luuBe(b)); // không ghi được thì ném lỗi, không đổi màn hình, không gửi lên tài khoản
          void dv.luuBe(b, moi);
          datDsBe((ds) => (ds.some((x) => x.id === b.id) ? ds.map((x) => (x.id === b.id ? b : x)) : [...ds, b]));
          if (be?.id === b.id) datBe(b); else await vao(b);
        })();
        viec.catch(() => {}); // nút bấm không chờ kết quả cũng không thành lỗi không ai bắt; nơi chờ vẫn nhận được lỗi
        return viec;
      },
      capNhat(fn) {
        const cu = tdRef.current!, sau = fn(cu);
        const moi = sau === cu ? cu : ghiOnXong(cu, sau, ngayCua(new Date()));
        if (moi !== cu) {
          tdRef.current = moi; datTd(moi);
          if (!khongDoc.current.has(moi.beId)) void thu(kho.current.luuTienDo(moi));
          baoMoi();
        }
        return moi;
      },
      ghiTraLoi(d) { if (tdRef.current) { void thu(kho.current.ghiTraLoi({ ...d, id: maMoi(), beId: tdRef.current.beId }).then(baoMoi)); } },
      ghiLuotHoc(l) { if (tdRef.current) { void thu(kho.current.ghiLuotHoc({ ...l, beId: tdRef.current.beId }).then(baoMoi)); } },
    };
  }, [dsBe, be, td, luuDuoc, thu, ghiChac, dv]);

  return <NguCanh.Provider value={gt}>{san ? children : dangTai}</NguCanh.Provider>;
}
