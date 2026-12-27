import { expect, test, type Locator, type Page } from "@playwright/test";
import type { CauHoi } from "../src/kieu";
import { BAI } from "../src/noi-dung";
import { cauDangLam, dongMau, taoBe } from "./chung";

/** Bấm Tab tới khi phần tử đang chọn khớp điều kiện */
async function tabToi(page: Page, khop: string) {
  for (let i = 0; i < 100; i++) { // Vườn lớp 4 nay có 17 bài Toán, cần nhiều lần Tab hơn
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

/** Điền đáp án đúng của câu đang hiện, không chạm chuột */
async function traLoiBangPhim(page: Page, c: CauHoi) {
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
}

for (const [lop, ma] of [[2, "T2-03"], [3, "T3-04"], [4, "T4-07"], [1, "T1-08"]] as const) test(`làm trọn một lượt chỉ bằng bàn phím: ${ma}`, async ({ page }) => {
  await page.goto("/be-moi");
  await tabToi(page, 'input[name="lop"]'); await page.keyboard.press("Space"); for (let i = 1; i < lop; i++) await page.keyboard.press("ArrowRight");
  await bam(page, ".be-moi button.chinh"); await page.waitForURL(/vuon/);
  await expect(page.locator("button.luong").first()).toBeVisible(); // địa chỉ đổi trước khi vườn vẽ xong: đếm ngay thì ra 0, không luống nào được mở
  for (let n = await page.locator("button.luong").count(); n > 0; n--) await bam(page, 'button.luong[aria-expanded="false"]'); // mở hết các luống ở Vườn
  await bam(page, `a[href$="/bai/${ma}"]`); await bam(page, ".chan .phu");
  for (let i = 0; i < 10; i++) {
    await expect(page.getByRole("img", { name: `Câu ${i + 1} trên 10` })).toBeVisible();
    const c = await cauDangLam(page);
    await traLoiBangPhim(page, c);
    await bam(page, ".chan .chinh"); await expect(page.getByText("Đúng rồi!")).toBeVisible();
    await page.waitForTimeout(400); await page.keyboard.press("Enter"); // nút tiếp tự được chọn sẵn
  }
  await expect(page.getByRole("heading", { name: "Đúng 10 trên 10 câu" })).toBeVisible();
});

/** Tab tới đúng phần tử bé thấy rồi bấm Enter */
async function phimToi(page: Page, dich: Locator) {
  await expect(dich).toBeVisible();
  for (let i = 0; i < 80; i++) {
    if (await dich.evaluate((e) => e === document.activeElement)) return page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
  }
  throw new Error(`Không Tab tới được ${dich}`);
}

test("chỉ bằng phím: từ Vườn vào một bài, trả lời một câu, về Vườn, vào một trò chơi và qua màn mở", async ({ page }) => {
  await taoBe(page, 3);
  await expect(page.locator("button.luong").first()).toBeVisible();
  for (let n = await page.locator("button.luong").count(); n > 0; n--) await bam(page, 'button.luong[aria-expanded="false"]');
  await phimToi(page, page.getByRole("link", { name: new RegExp(`^${BAI["T3-04"].ten}`) }));
  await phimToi(page, page.getByRole("link", { name: "Làm bài luôn" }));
  await expect(page.getByRole("img", { name: "Câu 1 trên 10" })).toBeVisible();
  await traLoiBangPhim(page, await cauDangLam(page));
  await phimToi(page, page.getByRole("button", { name: "Trả lời", exact: true }));
  await expect(page.getByText("Đúng rồi!")).toBeVisible();
  await phimToi(page, page.getByRole("link", { name: "Nghỉ, về vườn" }));

  const thanh = page.getByRole("navigation", { name: "Thanh chính" });
  await phimToi(page, thanh.getByRole("link", { name: "Trò chơi" }));
  await phimToi(page, page.getByRole("main").getByRole("link", { name: /^Hái quả/ }));
  await expect(page.getByRole("heading", { name: "Hái quả" })).toBeVisible();
  await phimToi(page, page.getByRole("button", { name: "Ra vườn hái quả" }));
  await expect(page.getByText("Quả 1/10")).toBeVisible();
  // Qua màn mở rồi thì quả trên cây cũng với tới được bằng phím
  const qua = page.getByRole("list", { name: "Quả trên cây" }).getByRole("button");
  await expect(qua).toHaveCount(6);
  await phimToi(page, qua.last());
  await expect(page.getByText(/^\s*(Đúng rồi!|Thử lại nhé)/).first()).toBeVisible();
});
