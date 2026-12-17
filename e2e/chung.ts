import { expect, type Page } from "@playwright/test";
import type { CauHoi } from "../src/kieu";
import { BO_SINH } from "../src/toan";

export async function taoBe(page: Page, lop: number, ten = "") {
  await page.goto("/#/be-moi");
  await page.locator(".hang-lop label").nth(lop - 1).click();
  if (ten) await page.getByLabel(/Biệt danh/).fill(ten);
  await page.getByRole("button", { name: "Vào vườn" }).click();
  await page.waitForURL(/#\/vuon/);
}
/** Đọc tiến độ đang lưu trong IndexedDB */
export const docKho = (page: Page, kho = "tienDo") => page.evaluate((kho) => new Promise<any[]>((ok, loi) => { // eslint-disable-line
  const y = indexedDB.open("khu-vuon-hoc-tap"); y.onerror = () => loi(y.error);
  y.onsuccess = () => { const g = y.result.transaction(kho).objectStore(kho).getAll(); g.onsuccess = () => { y.result.close(); ok(g.result); }; };
}), kho);
export const ghiKho = (page: Page, kho: string, gt: unknown) => page.evaluate(([kho, gt]) => new Promise<void>((ok, loi) => {
  const y = indexedDB.open("khu-vuon-hoc-tap"); y.onerror = () => loi(y.error);
  y.onsuccess = () => { const g = y.result.transaction(kho as string, "readwrite"); try { g.objectStore(kho as string).put(gt); } catch (e) { return loi(e); } g.oncomplete = () => { y.result.close(); ok(); }; };
}), [kho, gt] as const);

/** Câu đang hiện trên màn hình, dựng lại từ lượt đang lưu */
export async function cauDangLam(page: Page): Promise<CauHoi> {
  // Trang vừa mở thì lượt có thể chưa kịp ghi xuống kho: đợi cho có rồi mới đọc
  let l: any; // eslint-disable-line
  await expect.poll(async () => { const [{ beId }] = await docCaiDat(page); l = (await docKho(page)).find((t) => t.beId === beId)?.luot; return !!l; }).toBe(true);
  const c = l.cau[l.viTri];
  return BO_SINH[c.maBai].sinhDe(l.hatTuongTu ?? c.hat, c.mucDo, c.mau);
}
/** Ô ở dưới có thể khuất sau nút dính đáy: cuộn vào giữa màn hình như bé sẽ làm rồi mới bấm */
const chon = async (page: Page, x: string) => {
  const o = page.locator(`.o-chon input[value="${x.replace(/"/g, '\\"')}"]`);
  await o.evaluate((e) => e.scrollIntoView({ block: "center" })); await o.check({ force: true });
};
/** Điền câu trả lời bằng chạm. dung = false thì cố ý trả lời sai. */
export async function dienTraLoi(page: Page, c: CauHoi, dung: boolean) {
  switch (c.dang) {
    case "chon": return chon(page, dung ? c.dapAn : c.luaChon.find((x) => x !== c.dapAn)!);
    case "dung-sai": return chon(page, c.dapAn === dung ? "Đúng" : "Sai");
    case "dien-so": {
      const p = /^\{(\d+)\/(\d+)\}$/.exec(c.dapAn);
      if (p) { await page.getByLabel("Tử số").fill(dung ? p[1] : String(Number(p[1]) + 1)); await page.getByLabel("Mẫu số").fill(p[2]); return; }
      const s = c.dapAn.replace(/ /g, ""), go = dung ? s : `${s}1`;
      for (const k of go) await page.locator(".ban-phim").getByRole("button", { name: k === "," ? "Dấu phẩy" : k, exact: true }).click();
      return;
    }
    case "noi": {
      const ds = dung ? c.dapAn : [...c.dapAn.slice(1), c.dapAn[0]];
      for (const [i, x] of ds.entries()) { await page.locator(".o-noi").nth(i).click(); await page.locator(".noi > .day-noi ~ .o-noi").nth(c.luaChon.indexOf(x)).click(); }
      return;
    }
    case "sap-xep": {
      for (const x of dung ? c.dapAn : [...c.dapAn].reverse()) await page.locator(".cho-xep .o-noi").nth(c.luaChon.indexOf(x)).click();
      return;
    }
    case "dong-ho": {
      for (let i = 0; i < (dung ? c.dapAn.gio % 12 : (c.dapAn.gio + 1) % 12 || 1); i++) await page.getByRole("button", { name: "Tăng giờ" }).click();
      for (let i = 0; i < c.dapAn.phut; i += c.buocPhut) await page.getByRole("button", { name: "Tăng phút" }).click();
    }
  }
}
/** Bé đang học trên máy này */
export const docCaiDat = async (page: Page) => [{ beId: (await docKho(page, "caiDat"))[0] as string }];
