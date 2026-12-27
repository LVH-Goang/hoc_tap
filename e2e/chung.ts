import { expect, type Page } from "@playwright/test";
import type { CauHoi } from "../src/kieu";
import { NGUON } from "../src/luyen-tap/nguon";

export async function taoBe(page: Page, lop: number, ten = "") {
  await page.goto("/be-moi");
  await page.locator(".hang-lop label").nth(lop - 1).click();
  if (ten) await page.getByLabel(/Biệt danh/).fill(ten);
  await page.getByRole("button", { name: "Vào vườn" }).click();
  await page.waitForURL(/\/vuon/);
  // Địa chỉ đổi trước khi màn vườn vẽ xong: đợi thanh chính hiện ra, không thì lần chuyển trang kế tiếp dùng lại form cũ
  await expect(page.getByRole("navigation", { name: "Thanh chính" })).toBeVisible();
}
/** Màn hẹp: thanh bên quản trị ẩn sau nút ba gạch, phải mở ra trước khi bấm mục */
export async function moDanhMuc(page: Page) {
  await page.locator(".tt-qt-thanh").waitFor({ state: "attached" });
  const nut = page.getByRole("button", { name: "Danh mục quản trị" });
  if (await nut.isVisible() && await nut.getAttribute("aria-expanded") === "false") await nut.click();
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
  // NGUON gồm cả câu soạn sẵn: bài Tiếng Việt, Tiếng Anh và lượt ôn nhiều môn không có trong BO_SINH
  return NGUON[c.maBai].sinhDe(l.hatTuongTu ?? c.hat, c.mucDo, c.mau);
}
/** Lời khen sau khi trả lời đúng. Câu viết câu: máy chỉ kiểm được hình thức nên không khen "Đúng rồi!". daSua: đã sai một lần ở câu này. */
export const loiKhen = (c: CauHoi, daSua = false) => (c.dang === "viet-cau" ? "Đủ các phần máy kiểm được!" : daSua ? "Con sửa được rồi!" : "Đúng rồi!");
/** Ô ở dưới có thể khuất sau nút dính đáy: cuộn vào giữa màn hình như bé sẽ làm rồi mới bấm */
const chon = async (page: Page, x: string) => {
  const o = page.locator(`.o-chon input[value="${x.replace(/["\\]/g, "\\$&").replace(/\n/g, "\\a ")}"]`);
  // "instant": trang đặt cuộn mượt, ô còn đang trôi thì cú bấm force trượt ra ngoài
  await o.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" })); await o.check({ force: true });
};
/**
 * Các dòng phép tính mẫu của câu giải toán, rút từ lời giải thích như bé đọc: "Số cây: 12 + 5 = 17." cho "12 + 5 = 17".
 * Không có dòng nào thì ném lỗi: câu giải toán phải có lời giải mẫu đọc được.
 */
export function dongMau(c: CauHoi): string[] {
  const ds = c.giaiThich.flatMap((x) => x.split(/(?<=\S):\s/)).flatMap((s) => [...s.matchAll(/[\d(][\d\s,+−×:()=]*=[\d\s,+−×:()=]*/g)].map((k) => k[0].replace(/[\s,:(]+$/, "").trim())).filter((d) => /\d$/.test(d));
  if (!ds.length) throw new Error(`Câu ${c.id} không có dòng phép tính mẫu trong lời giải thích`);
  return ds;
}
/** Điền câu trả lời bằng chạm. dung = false thì cố ý trả lời sai. Ô tự luận giữ chữ cũ sau lần sai, và nút Trả lời chỉ mở khi bé sửa chữ: lần sai thứ hai phải gõ khác lần đầu. */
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
      // Sau lần trả lời sai, kim giữ nguyên chỗ cũ: phải chỉnh từ giờ đang thấy, không giả định bắt đầu lúc 12 giờ
      const nhan = await page.getByRole("img", { name: /^Đồng hồ đang chỉ/ }).getAttribute("aria-label");
      const [, gio, phut] = /(\d+) giờ (\d+) phút/.exec(nhan!)!.map(Number);
      let dich = c.dapAn.gio % 12;
      if (!dung) { dich = (dich + 1) % 12; if (dich === gio % 12 && c.dapAn.phut === phut) dich = (dich + 1) % 12; }
      const buocGio = (dich - (gio % 12) + 12) % 12, buocKim = c.buocPhut < 60 ? ((c.dapAn.phut - phut + 60) % 60) / c.buocPhut : 0;
      for (let i = 0; i < buocGio; i++) await page.getByRole("button", { name: "Tăng giờ" }).click();
      for (let i = 0; i < buocKim; i++) await page.getByRole("button", { name: "Tăng phút" }).click();
      // Đúng sẵn chỗ kim đang đứng thì vẫn phải chạm một cái mới bấm được "Trả lời"
      if (!buocGio && !buocKim) for (const ten of ["Tăng giờ", "Giảm giờ"]) await page.getByRole("button", { name: ten }).click();
      return;
    }
    case "giai-toan": {
      const oSo = page.getByLabel("Đáp số", { exact: true }), saiMot = `${c.dapAn.replace(/[^\d]/g, "") || "0"}1`;
      const ds = dung ? dongMau(c) : ["1 + 1 = 2"], dapSo = dung ? c.dapAn : (await oSo.inputValue()).replace(/\s/g, "") === saiMot ? `${saiMot}1` : saiMot;
      // Nút "+ Thêm dòng" biến mất khi đủ dòng tối đa của web: không còn chỗ thì báo lỗi rõ, không bấm mãi
      const oDong = page.getByLabel(/^Dòng \d+$/);
      for (let thu = 0; await oDong.count() < ds.length; thu++) {
        const truoc = await oDong.count(), them = page.getByRole("button", { name: "+ Thêm dòng" });
        if (thu > ds.length + 2 || !(await them.count())) throw new Error(`Câu ${c.id} cần ${ds.length} dòng nhưng web chỉ có ${truoc} ô "Dòng" và ${await them.count() ? "bấm thêm không tăng" : "hết nút Thêm dòng"}`);
        await them.click();
        await expect.poll(() => oDong.count(), { message: `bấm "+ Thêm dòng" mà số ô Dòng vẫn là ${truoc}` }).toBeGreaterThan(truoc);
      }
      for (const [i, d] of ds.entries()) await page.getByLabel(`Dòng ${i + 1}`, { exact: true }).fill(d);
      await oSo.fill(dapSo);
      return;
    }
    case "viet-cau": {
      const o = page.getByLabel("Con viết ở đây");
      await o.fill(dung ? c.dapAn : (await o.inputValue()) === "a" ? "b" : "a");
      return;
    }
  }
}
/** Bé đang học trên máy này */
export const docCaiDat = async (page: Page) => [{ beId: (await docKho(page, "caiDat"))[0] as string }];
/** Cổng phụ huynh nay là PIN 4 số (không còn câu chọn số). PIN mặc định dùng cho mọi test. */
export const PIN_MAC_DINH = "2468";
const oPin = (page: Page) => page.getByLabel("Mã PIN 4 số", { exact: true });
const oPinMoi = (page: Page) => page.getByLabel("PIN mới (4 số)", { exact: true });
const oPinLai = (page: Page) => page.getByLabel("Nhập lại PIN", { exact: true });
/** Đợi cổng hiện: trả "doc" (đã có PIN, hỏi PIN) hoặc "dat" (máy chưa có PIN, bắt đặt) */
export async function cauCong(page: Page): Promise<"doc" | "dat"> {
  await expect(oPin(page).or(oPinMoi(page))).toBeVisible();
  return (await oPin(page).count()) ? "doc" : "dat";
}
/** Có đang đứng ở cổng không (không đợi) */
export const dangODauCong = async (page: Page) => (await page.getByRole("heading", { name: "Dành cho phụ huynh", level: 1 }).count()) > 0;
/** Lần đầu: đặt PIN, nhập lại, đọc mã khôi phục hiện ra, rồi bấm "Đã ghi lại". Trả mã khôi phục như bé thấy (ABCD-EFGH). */
export async function datPinLanDau(page: Page, pin = PIN_MAC_DINH): Promise<string> {
  expect(await cauCong(page), "máy mới phải bắt đặt PIN").toBe("dat");
  await oPinMoi(page).fill(pin); await oPinLai(page).fill(pin);
  await page.getByRole("button", { name: "Đặt PIN", exact: true }).click();
  const ma = (await page.locator(".ph-ma").innerText()).trim();
  expect(ma).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  await page.getByRole("button", { name: "Đã ghi lại, mở góc phụ huynh" }).click();
  return ma;
}
/** Qua cổng: máy chưa có PIN thì đặt, đã có thì nhập PIN */
export async function moCong(page: Page, pin = PIN_MAC_DINH) {
  if (await cauCong(page) === "dat") { await datPinLanDau(page, pin); return; }
  await oPin(page).fill(pin);
  await page.getByRole("button", { name: "Mở", exact: true }).click();
}

/**
 * Dịch vụ thanh toán giả lập (có giaLapCongTra, giaLapCongTraSoTien) lấy từ props của NguonThanhToan trong cây React.
 * Web không có nút nào giả làm cổng trả tiền, nên test đứng vai cổng bằng cách này. `ham` là thân hàm, dùng biến `g`.
 */
export const giaLap = (page: Page, ham: string) => page.evaluate(`(() => {
  const m = document.querySelector("main") ?? document.body, k = Object.keys(m).find((x) => x.startsWith("__reactFiber$"));
  let g = null;
  for (let f = m[k]; f && !g; f = f.return) if (f.memoizedProps && f.memoizedProps.giaLapCongTra) g = f.memoizedProps;
  if (!g) throw new Error("Không thấy dịch vụ thanh toán giả lập: bản build chưa bật VITE_THANH_TOAN_GIA_LAP=1 hoặc chưa ở màn chặng 6");
  ${ham}
})()`);

/** Tìm chữ bị cắt, tràn ngang hoặc tràn khỏi khung hình. Trả danh sách mô tả lỗi. */
/** boQuaCuon: bỏ qua phần tử nằm trong dải cuộn ngang có chủ ý (hàng số câu của đề kiểm tra) */
export const timTran = (page: Page, boQuaCuon = false) => page.evaluate((boQuaCuon) => {
  const loi: string[] = [], rong = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > rong) loi.push(`trang rộng ${document.documentElement.scrollWidth} > ${rong}`);
  for (const e of document.querySelectorAll<HTMLElement | SVGElement>("main *")) {
    if (e.closest(".an, .canh-troi") || e instanceof SVGElement && e.tagName !== "text") continue;
    if (boQuaCuon && (function cuon(x: Element | null): boolean { return !!x && x.tagName !== "MAIN" && (/auto|scroll/.test(getComputedStyle(x).overflowX) || cuon(x.parentElement)); })(e.parentElement)) continue;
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
}, boQuaCuon);

/** Màn Vườn không còn danh sách bài riêng: mở hết các luống để thấy mọi bài của môn đang xem */
export async function moHetLuong(page: Page) {
  const dong = page.locator('button.luong[aria-expanded="false"]');
  await expect(page.locator("button.luong").first()).toBeVisible();
  for (let n = await dong.count(); n > 0; n = await dong.count()) await dong.first().click();
}

/** Nút tên bé ở đầu trang mở bảng hồ sơ (không còn là link tới Góc của em) */
export const nutHoSo = (page: Page, ten?: string) => page.getByRole("button", { name: ten ? new RegExp(`^Hồ sơ của ${ten.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}, `) : /^Hồ sơ của /, });
/** Đi tới Góc của em như bé: bấm tên bé, rồi bấm "Huy hiệu của em" trong bảng hồ sơ */
export async function vaoGocCuaEm(page: Page, ten?: string) {
  await nutHoSo(page, ten).click();
  await page.getByRole("dialog").getByRole("link", { name: "Huy hiệu của em" }).click();
  await expect(page.getByRole("heading", { name: "Góc của em" })).toBeVisible();
}

/** Đổi màn hình ngay trong web, không tải lại trang (như bấm một link bên trong). Dùng khi phiên chỉ nằm trong bộ nhớ, ví dụ dịch vụ giả lập. */
export const diToi = (page: Page, duong: string) => page.evaluate((d) => { history.pushState(null, "", d); dispatchEvent(new PopStateEvent("popstate")); }, duong);
