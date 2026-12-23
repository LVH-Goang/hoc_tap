import { gopTienDo } from "../luyen-tap/gop";
import { sBe, sTienDo, tienDoMoi, type Be, type LuotHoc, type TienDo, type TraLoiLuu } from "./kieu-luu";

/** Một đợt ghi nhiều dòng (nhập tệp sao lưu) */
export interface DotGhi { be: Be[]; tienDo: TienDo[]; traLoi: TraLoiLuu[]; luotHoc: LuotHoc[] }

/** Cửa duy nhất để đọc ghi dữ liệu. Màn hình không gọi thẳng IndexedDB; chặng 1B thêm đồng bộ sau giao diện này. */
export interface KhoDuLieu {
  /** false khi trình duyệt chặn lưu, dữ liệu chỉ còn trong lần mở này */
  benVung: boolean;
  dsBe(): Promise<Be[]>;
  luuBe(be: Be): Promise<void>;
  docTienDo(beId: string): Promise<TienDo>;
  luuTienDo(td: TienDo): Promise<void>;
  ghiTraLoi(dong: TraLoiLuu): Promise<void>;
  dsTraLoi(beId: string): Promise<TraLoiLuu[]>;
  ghiLuotHoc(luot: LuotHoc): Promise<void>;
  dsLuotHoc(beId: string): Promise<LuotHoc[]>;
  docCaiDat(khoa: string): Promise<string | undefined>;
  luuCaiDat(khoa: string, giaTri: string): Promise<void>;
  /**
   * Ghi cả đợt trong một giao dịch: lỗi thì không dòng nào được ghi. Bé, câu trả lời, lượt chỉ thêm mã chưa có;
   * tiến độ gộp với bản đang có (gopTienDo). Trả số dòng đã thêm.
   */
  ghiNhieu(dot: DotGhi): Promise<{ be: number; traLoi: number; luotHoc: number }>;
  // Dành cho đồng bộ (chặng 1B). Màn hình không dùng.
  /** Câu trả lời chưa gửi lên máy chủ, cũ trước, tối đa `toiDa` */
  dsTraLoiChuaGui(beId: string, toiDa: number): Promise<TraLoiLuu[]>;
  dsLuotHocChuaGui(beId: string, toiDa: number): Promise<LuotHoc[]>;
  /**
   * Đánh dấu kết quả gửi. Mã không có trong kho thì bỏ qua.
   * "da-gui": máy chủ đã nhận (daGui). "bi-tu-choi": máy chủ từ chối (biTuChoi), dòng ở lại kho, không còn nằm trong hàng đợi.
   */
  danhDauDaGui(loai: "traLoi" | "luotHoc", ids: string[], ketQua?: "da-gui" | "bi-tu-choi"): Promise<void>;
  /** Xoá mọi bé, tiến độ, câu trả lời và cài đặt trên máy này (đăng xuất ở máy dùng chung). Không đụng dữ liệu trên máy chủ. */
  xoaTatCa(giuBe?: string[]): Promise<void>;
  /** Xoá dữ liệu của một bé trên máy này */
  xoaBe(beId: string): Promise<void>;
  /** Thêm bé `moi` và xoá bé `cuId` cùng một lúc (đặt lại tiến độ): lỗi thì giữ nguyên bé cũ, không bao giờ còn cả hai */
  thayBe(cuId: string, moi: Be): Promise<void>;
}

const theoGio = (a: TraLoiLuu, b: TraLoiLuu) => a.luc.localeCompare(b.luc);

/** Kho trong bộ nhớ, dùng khi trình duyệt không cho lưu */
/** Khi xoá dữ liệu máy vẫn giữ: lệnh xoá bé đang chờ gửi (bỏ đi thì bé đã xoá sống lại) và cờ của các bé được giữ. */
const giuCaiDat = (khoa: string, giu: Set<string>) => khoa === "beXoaCho" || khoa.startsWith("xoaChu:") || giu.has(khoa.slice(khoa.indexOf(":") + 1));

export function khoTam(): KhoDuLieu {
  const be = new Map<string, Be>(), td = new Map<string, TienDo>(), cd = new Map<string, string>(), tl = new Map<string, TraLoiLuu>(), lh = new Map<string, LuotHoc>();
  return {
    benVung: false,
    async dsBe() { return [...be.values()]; },
    async luuBe(b) { be.set(b.id, b); },
    async docTienDo(id) { return td.get(id) ?? tienDoMoi(id); },
    async luuTienDo(t) { td.set(t.beId, t); },
    async ghiTraLoi(d) { tl.set(d.id, d); },
    async dsTraLoi(id) { return [...tl.values()].filter((x) => x.beId === id); },
    async ghiLuotHoc(l) { lh.set(l.id, l); },
    async dsLuotHoc(id) { return [...lh.values()].filter((x) => x.beId === id); },
    async docCaiDat(k) { return cd.get(k); },
    async luuCaiDat(k, v) { cd.set(k, v); },
    async ghiNhieu(dot) {
      // Gộp tiến độ trước (bước duy nhất có thể ném lỗi), sau đó mới ghi: không có await giữa chừng nên ghi trọn đợt
      const tdMoi = new Map<string, TienDo>();
      for (const t of dot.tienDo) { const cu = tdMoi.get(t.beId) ?? td.get(t.beId); tdMoi.set(t.beId, cu ? gopTienDo(cu, t) : t); }
      const them = <T>(m: Map<string, T>, ds: T[], khoa: (x: T) => string) => { let n = 0; for (const x of ds) if (!m.has(khoa(x))) { m.set(khoa(x), x); n++; } return n; };
      const kq = { be: them(be, dot.be, (x) => x.id), traLoi: them(tl, dot.traLoi, (x) => x.id), luotHoc: them(lh, dot.luotHoc, (x) => x.id) };
      for (const [k, t] of tdMoi) td.set(k, t);
      return kq;
    },
    async dsTraLoiChuaGui(id, n) { return [...tl.values()].filter((x) => x.beId === id && !x.daGui && !x.biTuChoi).sort(theoGio).slice(0, n); },
    async dsLuotHocChuaGui(id, n) { return [...lh.values()].filter((x) => x.beId === id && !x.daGui && !x.biTuChoi).sort((a, b) => a.batDau.localeCompare(b.batDau)).slice(0, n); },
    async danhDauDaGui(loai, ids, kq = "da-gui") { const m = loai === "traLoi" ? tl : lh; for (const i of ids) { const x = m.get(i); if (x) m.set(i, { ...x, ...(kq === "da-gui" ? { daGui: true } : { biTuChoi: true }) } as never); } },
    async xoaTatCa(giuBe = []) {
      const giu = new Set(giuBe);
      for (const k of be.keys()) if (!giu.has(k)) be.delete(k);
      for (const k of td.keys()) if (!giu.has(k)) td.delete(k);
      for (const k of cd.keys()) if (!giuCaiDat(k, giu)) cd.delete(k);
      for (const [k, x] of tl) if (!giu.has(x.beId)) tl.delete(k);
      for (const [k, x] of lh) if (!giu.has(x.beId)) lh.delete(k);
    },
    async xoaBe(id) { be.delete(id); td.delete(id); for (const [k, x] of tl) if (x.beId === id) tl.delete(k); for (const [k, x] of lh) if (x.beId === id) lh.delete(k); },
    async thayBe(cuId, moi) { await this.xoaBe(cuId); be.set(moi.id, moi); },
  };
}

const PHIEN_BAN_KHO = 2;
const cho = <T>(yc: IDBRequest<T>) => new Promise<T>((ok, loi) => { yc.onsuccess = () => ok(yc.result); yc.onerror = () => loi(yc.error); });

function moDb(ten: string): Promise<IDBDatabase> {
  return new Promise((ok, loi) => {
    const yc = indexedDB.open(ten, PHIEN_BAN_KHO);
    yc.onupgradeneeded = (e) => {
      const db = yc.result;
      // Phiên bản sau thêm khối "if (e.oldVersion < 2)" nối tiếp, không sửa khối cũ.
      if (e.oldVersion < 1) {
        db.createObjectStore("be", { keyPath: "id" });
        db.createObjectStore("tienDo", { keyPath: "beId" });
        db.createObjectStore("nhatKy", { autoIncrement: true }).createIndex("beNgay", ["beId", "ngay"]);
        db.createObjectStore("caiDat");
        db.createObjectStore("hong", { autoIncrement: true });
      }
      if (e.oldVersion < 2) {
        db.deleteObjectStore("nhatKy"); // bản thử cũ chưa có mã UUID, không dùng ở màn hình nào
        db.createObjectStore("traLoi", { keyPath: "id" }).createIndex("be", "beId");
        db.createObjectStore("luotHoc", { keyPath: "id" }).createIndex("be", "beId");
      }
    };
    yc.onsuccess = () => ok(yc.result);
    yc.onerror = () => loi(yc.error);
    yc.onblocked = () => loi(new Error("Kho đang bị tab khác giữ"));
  });
}

export async function moKho(ten = "khu-vuon-hoc-tap"): Promise<KhoDuLieu> {
  let db: IDBDatabase;
  try {
    if (typeof indexedDB === "undefined" || !indexedDB) return khoTam();
    db = await moDb(ten);
    db.onversionchange = () => db.close();
  } catch {
    return khoTam();
  }
  const doc = async (kho: string, khoa: IDBValidKey): Promise<unknown> => cho(db.transaction(kho).objectStore(kho).get(khoa));
  const ghi = (kho: string, gt: unknown, khoa?: IDBValidKey) => new Promise<void>((ok, loi) => {
    const gd = db.transaction(kho, "readwrite");
    gd.objectStore(kho).put(gt, khoa);
    gd.oncomplete = () => ok();
    gd.onerror = gd.onabort = () => loi(gd.error);
  });
  const theoBe = async (kho: string, beId: string): Promise<unknown[]> => cho(db.transaction(kho).objectStore(kho).index("be").getAll(beId));
  const xoaHoacThay = (beId: string, moi?: Be) => new Promise<void>((ok, loi) => {
    const gd = db.transaction(["be", "tienDo", "traLoi", "luotHoc"], "readwrite");
    gd.oncomplete = () => ok(); gd.onerror = gd.onabort = () => loi(gd.error);
    try {
      if (moi) gd.objectStore("be").put(moi);
      gd.objectStore("be").delete(beId); gd.objectStore("tienDo").delete(beId);
      for (const t of ["traLoi", "luotHoc"]) { const c = gd.objectStore(t).index("be").openCursor(beId); c.onsuccess = () => { if (c.result) { c.result.delete(); c.result.continue(); } }; }
    } catch (e) { gd.abort(); loi(e); }
  });
  return {
    benVung: true,
    async dsBe() {
      const tho: unknown[] = await cho(db.transaction("be").objectStore("be").getAll());
      return tho.flatMap((x) => { const k = sBe.safeParse(x); return k.success ? [k.data] : []; });
    },
    async luuBe(b) {
      await ghi("be", b);
      // Xin trình duyệt đừng tự dọn dữ liệu học khi máy gần đầy. Bị từ chối thì vẫn dùng bình thường.
      try { void navigator.storage?.persist?.().catch(() => {}); } catch { /* trình duyệt cũ */ }
    },
    async docTienDo(id) {
      const tho = await doc("tienDo", id);
      if (tho === undefined) return tienDoMoi(id);
      const k = sTienDo.safeParse(tho);
      if (k.success) return k.data;
      await ghi("hong", tho); // giữ bản hỏng để còn cứu được, rồi bắt đầu bản mới
      return tienDoMoi(id);
    },
    luuTienDo: (t) => ghi("tienDo", t),
    ghiTraLoi: (d) => ghi("traLoi", d),
    dsTraLoi: (id) => theoBe("traLoi", id) as Promise<TraLoiLuu[]>,
    ghiLuotHoc: (l) => ghi("luotHoc", l),
    dsLuotHoc: (id) => theoBe("luotHoc", id) as Promise<LuotHoc[]>,
    async docCaiDat(k) { const v = await doc("caiDat", k); return typeof v === "string" ? v : undefined; },
    luuCaiDat: (k, v) => ghi("caiDat", v, k),
    ghiNhieu(dot) {
      return new Promise((ok, loi) => {
        const gd = db.transaction(["be", "tienDo", "traLoi", "luotHoc", "hong"], "readwrite");
        const kq = { be: 0, traLoi: 0, luotHoc: 0 };
        gd.oncomplete = () => ok(kq); gd.onerror = gd.onabort = () => loi(gd.error);
        try {
          for (const [ten, dem, ds] of [["be", "be", dot.be], ["traLoi", "traLoi", dot.traLoi], ["luotHoc", "luotHoc", dot.luotHoc]] as const) {
            const kho = gd.objectStore(ten), thay = new Set<string>();
            for (const x of ds) {
              if (thay.has(x.id)) continue;
              thay.add(x.id);
              const g = kho.count(x.id);
              g.onsuccess = () => { if (g.result === 0) { kho.add(x); kq[dem]++; } };
            }
          }
          const kho = gd.objectStore("tienDo");
          for (const t of dot.tienDo) {
            const g = kho.get(t.beId);
            g.onsuccess = () => {
              const cu = sTienDo.safeParse(g.result);
              if (g.result !== undefined && !cu.success) gd.objectStore("hong").put(g.result);
              kho.put(cu.success ? gopTienDo(cu.data, t) : t);
            };
          }
        } catch (e) { gd.abort(); loi(e); }
      });
    },
    async dsTraLoiChuaGui(id, n) { return ((await theoBe("traLoi", id)) as TraLoiLuu[]).filter((x) => !x.daGui && !x.biTuChoi).sort(theoGio).slice(0, n); },
    async dsLuotHocChuaGui(id, n) { return ((await theoBe("luotHoc", id)) as LuotHoc[]).filter((x) => !x.daGui && !x.biTuChoi).sort((a, b) => a.batDau.localeCompare(b.batDau)).slice(0, n); },
    danhDauDaGui(loai, ids, kq = "da-gui") {
      // Một giao dịch: đọc rồi ghi lại bản đã đánh dấu, không đè lên bản mới hơn
      return new Promise<void>((ok, loi) => {
        const gd = db.transaction(loai, "readwrite"), kho = gd.objectStore(loai);
        for (const i of ids) { const g = kho.get(i); g.onsuccess = () => { if (g.result) kho.put({ ...g.result, ...(kq === "da-gui" ? { daGui: true } : { biTuChoi: true }) }); }; }
        gd.oncomplete = () => ok(); gd.onerror = gd.onabort = () => loi(gd.error);
      });
    },
    xoaTatCa(giuBe = []) {
      const giu = new Set(giuBe);
      return new Promise<void>((ok, loi) => {
        const ten = ["be", "tienDo", "caiDat", "traLoi", "luotHoc", "hong"], gd = db.transaction(ten, "readwrite");
        gd.objectStore("hong").clear();
        // be và tienDo có khoá là mã bé; caiDat lọc theo tên khoá; traLoi và luotHoc lọc theo beId trong dòng
        for (const t of ["be", "tienDo", "caiDat"]) {
          const c = gd.objectStore(t).openCursor();
          c.onsuccess = () => { const x = c.result; if (!x) return; const k = String(x.key); if (!(t === "caiDat" ? giuCaiDat(k, giu) : giu.has(k))) x.delete(); x.continue(); };
        }
        for (const t of ["traLoi", "luotHoc"]) {
          const c = gd.objectStore(t).openCursor();
          c.onsuccess = () => { const x = c.result; if (!x) return; if (!giu.has((x.value as { beId: string }).beId)) x.delete(); x.continue(); };
        }
        gd.oncomplete = () => ok(); gd.onerror = gd.onabort = () => loi(gd.error);
      });
    },
    xoaBe: (beId) => xoaHoacThay(beId),
    thayBe: (cuId, moi) => xoaHoacThay(cuId, moi),
  };
}
