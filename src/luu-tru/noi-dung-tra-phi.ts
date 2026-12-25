/**
 * Bản bán gói: bài giảng và câu hỏi của bài cần gói không nằm trong web mà do máy chủ gửi khi nhà có gói (Edge Function noi-dung-tra-phi).
 * Máy cất lại một bản để bé học khi mất mạng. File này không được nhập src/noi-dung: nó chạy trước khi nội dung được dựng (src/khoi-dong.ts).
 */
export interface GoiNoiDung { phienBan: string; tep: Record<string, unknown> }

const TEN_KHO = "khu-vuon-noi-dung", BANG = "goi", KHOA = "hien-tai";
const mo = () => new Promise<IDBDatabase>((xong, hong) => {
  const yc = indexedDB.open(TEN_KHO, 1);
  yc.onupgradeneeded = () => { yc.result.createObjectStore(BANG); };
  yc.onsuccess = () => xong(yc.result); yc.onerror = () => hong(yc.error); yc.onblocked = () => hong(new Error("kho đang bận"));
});
async function dung<T>(kieu: IDBTransactionMode, viec: (b: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await mo();
  try {
    return await new Promise<T>((xong, hong) => {
      const gd = db.transaction(BANG, kieu), yc = viec(gd.objectStore(BANG));
      gd.oncomplete = () => xong(yc.result); gd.onerror = gd.onabort = () => hong(gd.error);
    });
  } finally { db.close(); }
}
const laGoi = (g: unknown): g is GoiNoiDung => !!g && typeof g === "object" && typeof (g as GoiNoiDung).phienBan === "string" && !!(g as GoiNoiDung).tep && typeof (g as GoiNoiDung).tep === "object";

export async function docGoiNoiDung(): Promise<GoiNoiDung | null> {
  try { const g: unknown = await dung("readonly", (b) => b.get(KHOA)); return laGoi(g) ? g : null; } catch { return null; }
}
/** false: máy không cho cất (chế độ ẩn danh, hết chỗ) */
export async function ghiGoiNoiDung(g: GoiNoiDung): Promise<boolean> {
  // Có trình duyệt treo kho mà không báo gì: quá 15 giây coi như không cất được, để bé còn nút thử lại
  const quaGio = new Promise<false>((x) => setTimeout(() => x(false), 15_000));
  return Promise.race([quaGio, dung("readwrite", (b) => b.put({ phienBan: g.phienBan, tep: g.tep }, KHOA)).then(() => true, () => false)]);
}

/** Gói đã cất, đọc xong trước khi src/noi-dung chạy */
declare global { var __goiNoiDung: GoiNoiDung | undefined }
