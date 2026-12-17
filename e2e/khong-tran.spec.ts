import { expect, test, type Page } from "@playwright/test";
import { BAI_THEO_LOP, DS_BAI } from "../src/noi-dung";
import { BO_SINH } from "../src/toan";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { docCaiDat, ghiKho, taoBe } from "./chung";

/** Tìm chữ bị cắt, tràn ngang hoặc tràn khỏi khung hình. Trả danh sách mô tả lỗi. */
const tim = (page: Page) => page.evaluate(() => {
  const loi: string[] = [], rong = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > rong) loi.push(`trang rộng ${document.documentElement.scrollWidth} > ${rong}`);
  for (const e of document.querySelectorAll<HTMLElement | SVGElement>("main *")) {
    if (e.closest(".an, .canh-troi") || e instanceof SVGElement && e.tagName !== "text") continue;
    const r = e.getBoundingClientRect(); if (!r.width || getComputedStyle(e).opacity === "0") continue;
    const ten = `${e.tagName}.${e.getAttribute("class") ?? ""} “${(e.textContent ?? "").slice(0, 40)}”`;
    if (r.right > rong + 1 || r.left < -1) loi.push(`ra ngoài màn hình: ${ten}`);
    if (e.tagName === "text") { const k = e.closest("svg")!.getBoundingClientRect(); if (r.left < k.left - 2 || r.right > k.right + 2 || r.top < k.top - 4 || r.bottom > k.bottom + 4) loi.push(`chữ ra ngoài hình: ${ten}`); }
    else if (e.matches(".o-chon > span, .o-noi, .khay button, .nut, .bien, td, th, li, .don-vi") && (e.scrollWidth > e.clientWidth + 1)) loi.push(`chữ tràn khung: ${ten}`);
  }
  // Hai chữ trong cùng một hình đè lên nhau
  for (const s of document.querySelectorAll(".o-hinh svg")) {
    const t = [...s.querySelectorAll("text")].map((x) => [x.textContent, x.getBoundingClientRect()] as const);
    t.forEach(([a, r], i) => t.slice(i + 1).forEach(([b, q]) => { if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 2 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > r.height * 0.35) loi.push(`chữ đè nhau: “${a}” và “${b}”`); }));
  }
  // Đang có gợi ý thì bé phải thấy gợi ý và mọi ô trả lời, không bị nút dính ở cuối che
  const chan = document.querySelector(".lam-bai .chan"), goiY = document.querySelector(".goi-y");
  // Lúc đang làm (chưa cuộn) cũng phải thấy mọi phương án chọn
  if (chan && !goiY && !document.querySelector(".phan-hoi:not(:empty)") && innerWidth < 900) {
    const tren = chan.getBoundingClientRect().top;
    for (const e of document.querySelectorAll(".o-chon")) if (e.getBoundingClientRect().bottom > tren + 8) { loi.push(`phương án bị nút Trả lời che: “${e.textContent}”`); break; }
  }
  if (chan && goiY && innerWidth < 900) {
    const tren = chan.getBoundingClientRect().top;
    for (const e of document.querySelectorAll(".ban-phim button, .o-chon, .o-noi, .nut-kim button")) if (e.getBoundingClientRect().bottom > tren + 8) { loi.push(`bị nút Trả lời che: “${e.textContent}”`); break; }
    if (goiY.getBoundingClientRect().bottom < 40) loi.push("gợi ý bị cuộn khuất");
  }
  return [...new Set(loi)];
});

for (const rong of [360, 768, 1024, 1280]) for (const lop of [1, 2, 3, 4, 5]) {
  test(`không tràn, không che chữ: lớp ${lop} ở ${rong}px`, async ({ page }) => {
    test.setTimeout(900_000);
    const nhat: string[] = []; const ghi = (x: string) => { nhat.push(x); if (nhat.length > 30) nhat.shift(); };
    page.on("console", (m) => ghi("console " + m.type() + ": " + m.text())); page.on("pageerror", (e) => ghi("pageerror: " + e.message)); page.on("requestfailed", (q) => ghi("hong: " + q.url() + " " + q.failure()?.errorText)); page.on("crash", () => ghi("CRASH")); page.on("framenavigated", (fr) => ghi("den " + fr.url()));
    await page.emulateMedia({ reducedMotion: "reduce" }); // đo khi trang đã cuộn xong, không đo giữa lúc đang cuộn mượt
    await page.setViewportSize({ width: rong, height: rong === 360 ? 740 : 800 });
    const loi: string[] = [], soat = async (o: string) => loi.push(...(await tim(page)).map((l) => `${o}: ${l}`));
    await page.goto("/#/be-moi"); await page.waitForSelector(".be-moi"); await soat("bé mới");
    await taoBe(page, lop, "Bông Hoa Nhỏ Xinh Xắn"); await page.evaluate(() => document.fonts.ready); await soat("vườn");
    await page.goto("/#/mon/toan"); await page.waitForSelector(".luong-bai"); await soat("danh sách");
    for (const b of BAI_THEO_LOP[lop as 1]) {
      await page.goto(`/#/bai/${b.ma}`);
      for (let i = 0; i < b.baiGiang.length; i++) { await page.getByRole("img", { name: `Bước ${i + 1} trên ${b.baiGiang.length}` }).waitFor(); await soat(`${b.ma} bước ${i + 1}`); if (i < b.baiGiang.length - 1) await page.getByRole("button", { name: "Tiếp", exact: true }).click(); }
    }
    // Mọi mẫu câu của lớp, gom vào một lượt rồi mở từng câu ở trạng thái khó nhất: đang xem lời giải và đang làm
    // 1024px (máy tính bảng ngang) dùng chung bố cục với 1280px nên chỉ soát các màn hình và bài giảng
    const cau = rong === 1024 ? [] : Object.values(BO_SINH).filter((b) => Number(b.ma[1]) === lop).flatMap((b) => ([1, 2, 3] as const).flatMap((m) => Object.keys(b.mau[m]).flatMap((mau) => (rong === 360 ? [11, 23, 37] : [11]).map((hat) => ({ maBai: b.ma, mucDo: m, mau, hat, vai: "bai-nay" })))));
    const ma = DS_BAI.find((b) => b.lop === lop)!.ma, td = tienDoMoi((await docCaiDat(page))[0].beId);
    for (const [i, c] of cau.entries()) for (const daSai of c.hat !== 11 ? [0] : rong === 360 ? [0, 1, 2] : [0, 2]) {
      await page.goto("/#/vuon");
      await ghiKho(page, "tienDo", { ...td, luot: { id: "thu", maBai: ma, batDau: "2026-12-16T00:00:00Z", cau: [c], ketQua: daSai ? [{ dung: false, sao: false, giay: 5 }] : [], viTri: 0, daSai, hatTuongTu: null } });
      await page.goto(`/?${i}.${daSai}#/bai/${ma}/lam`); await page.waitForSelector(".khung-bai").catch(async (e) => { throw new Error(`${c.maBai}/${c.mau} trạng thái ${daSai} không hiện. Đang ở ${page.url()}, trang ghi: ${JSON.stringify(await page.evaluate(async () => ({ goc: document.querySelector("#goc")?.innerHTML.slice(0, 200), tt: document.readyState, sw: !!navigator.serviceWorker.controller, kho: await caches.keys(), tep: performance.getEntriesByType("resource").map((x) => x.name.split("/").pop() + ":" + Math.round(x.duration)) })))}\n${nhat.join("\n")}\n${e.message}`); }); if (daSai === 1) await page.waitForTimeout(250); /* chờ trang cuộn tới gợi ý rồi mới đo */ await soat(`${c.maBai}/${c.mucDo}/${c.mau}/hạt ${c.hat}${["", " gợi ý", " lời giải"][daSai]}`);
    }
    await page.goto("/#/"); await page.waitForSelector(".ds-be"); await soat("chọn bé");
    expect(loi).toEqual([]);
  });
}
