import { expect, test, type Page } from "@playwright/test";
import { cauDangLam, dongMau } from "./chung";

/** Bấm Tab tới khi phần tử đang chọn khớp điều kiện */
async function tabToi(page: Page, khop: string) {
  for (let i = 0; i < 60; i++) {
    if (await page.evaluate((k) => !!document.activeElement?.matches(k), khop)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Không Tab tới được ${khop}`);
}
const bam = async (page: Page, khop: string, phim = "Enter") => { await tabToi(page, khop); await page.keyboard.press(phim); };

/** Chọn ô radio bằng mũi tên */
async function radio(page: Page, gt: string) {
  await tabToi(page, ".o-chon input");
  for (let i = 0; i < 8; i++) { await page.keyboard.press(i ? "ArrowDown" : "Space"); if (await page.evaluate((g) => (document.activeElement as HTMLInputElement).value === g, gt)) return; }
  throw new Error(`Không chọn được ${gt}`);
}
const danhDau = (page: Page, css: string, n: number) => page.evaluate(([c, n]) => { document.querySelectorAll("[data-thu]").forEach((x) => x.removeAttribute("data-thu")); document.querySelectorAll(c as string)[n as number].setAttribute("data-thu", ""); }, [css, n] as const);

for (const [lop, ma] of [[2, "T2-03"], [3, "T3-04"], [4, "T4-07"], [1, "T1-08"]] as const) test(`làm trọn một lượt chỉ bằng bàn phím: ${ma}`, async ({ page }) => {
  await page.goto("/#/be-moi");
  await tabToi(page, 'input[name="lop"]'); await page.keyboard.press("Space"); for (let i = 1; i < lop; i++) await page.keyboard.press("ArrowRight");
  await bam(page, ".be-moi button.chinh"); await page.waitForURL(/vuon/);
  for (let n = await page.locator("button.luong").count(); n > 0; n--) await bam(page, 'button.luong[aria-expanded="false"]'); // mở hết các luống ở Vườn
  await bam(page, `a[href$="/bai/${ma}"]`); await bam(page, ".chan .phu");
  for (let i = 0; i < 10; i++) {
    await expect(page.getByRole("img", { name: `Câu ${i + 1} trên 10` })).toBeVisible();
    const c = await cauDangLam(page);
    if (c.dang === "chon") await radio(page, c.dapAn);
    else if (c.dang === "dung-sai") await radio(page, c.dapAn ? "Đúng" : "Sai");
    else if (c.dang === "dien-so") {
      const p = /^(\d*)\{(\d+)\/(\d+)\}$/.exec(c.dapAn); await tabToi(page, ".o-dien");
      if (p) { await page.keyboard.type(p[2]); await page.keyboard.press("Tab"); await page.keyboard.type(p[3]); } else await page.keyboard.type(c.dapAn.replace(/\s/g, ""));
    } else if (c.dang === "noi") for (const [k, x] of c.dapAn.entries()) {
      await danhDau(page, ".o-noi", k); await bam(page, "[data-thu]"); await danhDau(page, ".o-noi", c.dapAn.length + c.luaChon.indexOf(x)); await bam(page, "[data-thu]");
    } else if (c.dang === "sap-xep") for (const x of c.dapAn) { await danhDau(page, ".cho-xep .o-noi", c.luaChon.indexOf(x)); await bam(page, "[data-thu]"); }
    else if (c.dang === "dien-tu") { await tabToi(page, ".o-dien-tu"); await page.keyboard.type(c.dapAn); }
    else if (c.dang === "giai-toan") {
      await tabToi(page, ".o-tl");
      for (const d of dongMau(c)) { await page.keyboard.type(d); await page.keyboard.press("Enter"); }
      await tabToi(page, ".o-tl-so"); await page.keyboard.type(c.dapAn.replace(/\s/g, ""));
    } else if (c.dang === "viet-cau") { await tabToi(page, ".o-viet"); await page.keyboard.type(c.dapAn); }
    else { for (let k = 0; k < c.dapAn.gio % 12; k++) await bam(page, '[aria-label="Tăng giờ"]'); for (let k = 0; k < c.dapAn.phut; k += c.buocPhut) await bam(page, '[aria-label="Tăng phút"]'); }
    await bam(page, ".chan .chinh"); await expect(page.getByText("Đúng rồi!")).toBeVisible();
    await page.waitForTimeout(400); await page.keyboard.press("Enter"); // nút tiếp tự được chọn sẵn
  }
  await expect(page.getByRole("heading", { name: "Đúng 10 trên 10 câu" })).toBeVisible();
});
