// (k) Không tràn ngang và không che chữ ở 360px, 768px, 1280px cho cả 10 màn hình 1B (và màn chuyển tiến độ), ở cả trạng thái bình thường và trạng thái lỗi.
// Cách đo mượn ý của e2e/khong-tran.spec.ts nhưng viết riêng cho các màn hình mới.
import { expect, test, type Page } from "@playwright/test";
import { MAN_HINH, donXacMinh, emailXacMinh, mayMoi, taoNguon, type Nguon } from "./man-hinh";

const tim = (page: Page) => page.evaluate(() => {
  const loi: string[] = [], rong = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > rong) loi.push(`trang rộng ${document.documentElement.scrollWidth} > ${rong}`);
  const mo = (e: Element) => `${e.tagName.toLowerCase()}${e.getAttribute("class") ? "." + e.getAttribute("class")!.split(" ")[0] : ""} “${(e.textContent ?? "").trim().slice(0, 40)}”`;
  for (const e of document.querySelectorAll<HTMLElement>("main *, dialog[open] *")) {
    if (e instanceof SVGElement || e.closest("svg")) continue;
    const cs = getComputedStyle(e), r = e.getBoundingClientRect();
    if (!r.width || !r.height || cs.visibility === "hidden" || cs.display === "none" || cs.opacity === "0") continue;
    if (e.closest(".an")) continue; // chữ chỉ dành cho trình đọc màn hình
    if (r.right > rong + 1 || r.left < -1) loi.push(`ra ngoài màn hình: ${mo(e)}`);
    // Chữ bị cắt trong khung có overflow ẩn
    if (e.tagName !== "INPUT" && (cs.overflowX === "hidden" || cs.overflowX === "clip" || cs.textOverflow === "ellipsis") && e.scrollWidth > e.clientWidth + 1) loi.push(`chữ bị cắt ngang: ${mo(e)}`);
    if ((cs.overflowY === "hidden" || cs.overflowY === "clip") && e.scrollHeight > e.clientHeight + 2 && e.matches(".nut, label, p, h1, h2, dt, dd, li, summary, span, b")) loi.push(`chữ bị cắt dọc: ${mo(e)}`);
    if (e.matches(".nut, button, label") && e.scrollWidth > e.clientWidth + 1) loi.push(`chữ tràn khung: ${mo(e)}`);
    if (cs.fontSize && parseFloat(cs.fontSize) < 13 && (e.textContent ?? "").trim() && e.children.length === 0) loi.push(`chữ nhỏ dưới 13px (${cs.fontSize}): ${mo(e)}`);
  }
  // Nút và ô nhập không bị phần tử khác che (nút dính ở đáy, hộp thoại...): xét điểm giữa của phần đang thấy trong khung nhìn
  const cao = innerHeight;
  const dau = document.querySelector("dialog[open]");
  for (const e of document.querySelectorAll<HTMLElement>((dau ? "dialog[open] button, dialog[open] input, dialog[open] a.nut" : "main button, main input, main a.nut, summary"))) {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === "hidden") continue;
    const y = Math.min(Math.max(r.top + r.height / 2, 1), cao - 1), x = Math.min(Math.max(r.left + r.width / 2, 1), rong - 1);
    if (r.bottom < 0 || r.top > cao) continue; // chưa tới (cuộn mới thấy)
    const tren = document.elementFromPoint(x, y);
    // Thanh đầu trang dính khi cuộn (chủ dự án yêu cầu): nút trôi dưới nó thì cuộn lên là thấy, không phải lỗi. Riêng ô đang được chọn thì không được khuất.
    if (tren?.closest("nav.dau-ph") && scrollY > 0 && e !== document.activeElement) continue;
    if (tren && tren !== e && !e.contains(tren) && !tren.contains(e) && !(e.closest("label")?.contains(tren))) loi.push(`bị che bởi ${mo(tren)}: ${mo(e)}`);
  }
  return [...new Set(loi)];
});

for (const rong of [360, 768, 1280]) {
  test(`không tràn, không che chữ: mười màn hình 1B và chuyển tiến độ ở ${rong}px (bình thường và lỗi)`, async ({ browser }) => {
    test.setTimeout(600_000);
    const ng: Nguon = await taoNguon();
    const loiTong: string[] = [];
    const cao = rong === 360 ? 740 : 800;
    try {
      for (const man of MAN_HINH) {
        const m = await mayMoi(browser, rong, cao, man.phien === "khong" ? undefined : man.phien === "khoi-phuc" ? ng.phienKhoiPhuc : ng.phien, man.phien === "khoi-phuc");
        try {
          await man.binhThuong(m.page, ng);
          await m.page.evaluate(() => document.fonts.ready); await m.page.waitForTimeout(250);
          loiTong.push(...(await tim(m.page)).map((l) => `${man.ma} ${man.ten} [bình thường]: ${l}`));
          await man.loi(m.page, ng);
          await m.page.waitForTimeout(250);
          loiTong.push(...(await tim(m.page)).map((l) => `${man.ma} ${man.ten} [lỗi: ${man.moTaLoi}]: ${l}`));
          // Hộp hỏi của màn Tài khoản và Hồ sơ bé
          if (man.ma === "g10") {
            await m.ctx.setOffline(false);
            for (const [nut, hop] of [["Xoá toàn bộ dữ liệu gia đình", "Xoá toàn bộ dữ liệu gia đình?"], ["Đăng xuất", "Xoá dữ liệu học trên máy này không?"]] as const) {
              await m.page.getByRole("button", { name: nut }).click(); await expect(m.page.getByRole("dialog", { name: hop })).toBeVisible();
              if (nut.startsWith("Xoá toàn bộ")) { await m.page.getByLabel("Gõ chữ XOA để xác nhận").fill("xoa"); await m.page.getByRole("button", { name: "Xoá tất cả" }).isDisabled(); }
              await m.page.waitForTimeout(250);
              loiTong.push(...(await tim(m.page)).map((l) => `${man.ma} ${man.ten} [hộp hỏi "${hop}"]: ${l}`));
              await m.page.keyboard.press("Escape"); await expect(m.page.getByRole("dialog", { name: hop })).toBeHidden();
            }
          }
          if (man.ma === "g8") {
            await m.page.getByRole("button", { name: "Huỷ" }).click().catch(() => {});
            await m.page.getByRole("button", { name: /^Xoá bé Mít · Lớp [1-5]$/ }).click();
            await expect(m.page.getByRole("dialog", { name: /^Xoá bé Mít · Lớp [1-5]\?$/ })).toBeVisible(); await m.page.waitForTimeout(250);
            loiTong.push(...(await tim(m.page)).map((l) => `${man.ma} ${man.ten} [hộp hỏi xoá bé]: ${l}`));
          }
          if (man.ma === "g4") { const e = emailXacMinh(m.page); if (e) void donXacMinh(e); }
        } catch (e) {
          loiTong.push(`${man.ma} ${man.ten}: KHÔNG VÀO ĐƯỢC MÀN HÌNH: ${(e as Error).message.split("\n").slice(0, 4).join(" | ")}`);
        } finally { await m.ctx.close(); }
      }
    } finally { await ng.don(); }
    expect(loiTong).toEqual([]);
  });
}
