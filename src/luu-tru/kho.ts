import { sBe, sTienDo, tienDoMoi, type Be, type LuotHoc, type TienDo, type TraLoiLuu } from "./kieu-luu";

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
}

/** Kho trong bộ nhớ, dùng khi trình duyệt không cho lưu */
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
  };
}
