import { expect, test } from "@playwright/test";
import { BAI_THEO_LOP, DS_BAI } from "../src/noi-dung";
import { BO_SINH } from "../src/toan";
import { tienDoMoi } from "../src/luu-tru/kieu-luu";
import { docCaiDat, ghiKho, moHetLuong, taoBe, timTran as tim } from "./chung";

for (const rong of [360, 768, 1024, 1280]) for (const lop of [1, 2, 3, 4, 5]) {
  test(`không tràn, không che chữ: lớp ${lop} ở ${rong}px`, async ({ page }) => {
    test.setTimeout(900_000);
    const nhat: string[] = []; const ghi = (x: string) => { nhat.push(x); if (nhat.length > 30) nhat.shift(); };
    page.on("console", (m) => ghi("console " + m.type() + ": " + m.text())); page.on("pageerror", (e) => ghi("pageerror: " + e.message)); page.on("requestfailed", (q) => ghi("hong: " + q.url() + " " + q.failure()?.errorText)); page.on("crash", () => ghi("CRASH")); page.on("framenavigated", (fr) => ghi("den " + fr.url()));
    await page.emulateMedia({ reducedMotion: "reduce" }); // đo khi trang đã cuộn xong, không đo giữa lúc đang cuộn mượt
    await page.setViewportSize({ width: rong, height: rong === 360 ? 740 : 800 });
    const loi: string[] = [], soat = async (o: string) => loi.push(...(await tim(page)).map((l) => `${o}: ${l}`));
    await page.goto("/be-moi"); await page.waitForSelector(".be-moi"); await soat("bé mới");
    await taoBe(page, lop, "Bông Hoa Nhỏ Xinh Xắn"); await page.evaluate(() => document.fonts.ready); await soat("vườn");
    await moHetLuong(page); await soat("vườn mở hết bài");
    for (const b of BAI_THEO_LOP[lop as 1]) {
      await page.goto(`/bai/${b.ma}`);
      for (let i = 0; i < b.baiGiang.length; i++) { await page.getByRole("img", { name: `Bước ${i + 1} trên ${b.baiGiang.length}` }).waitFor(); await soat(`${b.ma} bước ${i + 1}`); if (i < b.baiGiang.length - 1) await page.getByRole("button", { name: "Tiếp", exact: true }).click(); }
    }
    // Mọi mẫu câu của lớp, gom vào một lượt rồi mở từng câu ở trạng thái khó nhất: đang xem lời giải và đang làm
    // 1024px (máy tính bảng ngang) dùng chung bố cục với 1280px nên chỉ soát các màn hình và bài giảng
    const cau = rong === 1024 ? [] : Object.values(BO_SINH).filter((b) => Number(b.ma[1]) === lop).flatMap((b) => ([1, 2, 3] as const).flatMap((m) => Object.keys(b.mau[m]).flatMap((mau) => (rong === 360 ? [11, 23, 37] : [11]).map((hat) => ({ maBai: b.ma, mucDo: m, mau, hat, vai: "bai-nay" })))));
    const ma = DS_BAI.find((b) => b.lop === lop)!.ma, td = tienDoMoi((await docCaiDat(page))[0].beId);
    for (const c of cau) for (const daSai of c.hat !== 11 ? [0] : rong === 360 ? [0, 1, 2] : [0, 2]) {
      await page.goto("/bieu-tuong.svg"); // cùng nguồn nên ghi được kho, mà không phải mở cả web: nhanh gấp đôi và không có màn nào ghi đè
      await ghiKho(page, "tienDo", { ...td, luot: { id: "thu", maBai: ma, batDau: "2026-12-16T00:00:00Z", cau: [c], ketQua: daSai ? [{ dung: false, sao: false, giay: 5 }] : [], viTri: 0, daSai, hatTuongTu: null } });
      await page.goto(`/bai/${ma}/lam`); await page.waitForSelector(".khung-bai", { timeout: 20_000 }).catch(async (e) => { throw new Error(`${c.maBai}/${c.mau} trạng thái ${daSai} không hiện. Đang ở ${page.url()}, trang ghi: ${JSON.stringify(await page.evaluate(async () => ({ goc: document.querySelector("#goc")?.innerHTML.slice(0, 200), tt: document.readyState, sw: !!navigator.serviceWorker.controller, kho: await caches.keys(), tep: performance.getEntriesByType("resource").map((x) => x.name.split("/").pop() + ":" + Math.round(x.duration)) })))}\n${nhat.join("\n")}\n${e.message}`); }); if (daSai === 1) await page.waitForTimeout(250); /* chờ trang cuộn tới gợi ý rồi mới đo */ await soat(`${c.maBai}/${c.mucDo}/${c.mau}/hạt ${c.hat}${["", " gợi ý", " lời giải"][daSai]}`);
    }
    await page.goto("/"); await expect(page.getByRole("heading", { name: "Ai vào vườn hôm nay?" })).toBeVisible(); await soat("chọn bé");
    expect(loi).toEqual([]);
  });
}
