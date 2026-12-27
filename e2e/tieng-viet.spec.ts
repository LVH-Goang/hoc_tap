/**
 * Chặng 2: Tiếng Việt trên trình duyệt.
 * Đáp án lấy từ dữ liệu soạn sẵn (src/noi-dung qua src/luyen-tap/nguon.ts) theo lượt đang lưu;
 * đề, đoạn đọc và ô trả lời tìm theo vai trò và chữ bé thấy.
 */
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { CauHoi, Lop } from "../src/kieu";
import { tienDoMoi, type Luot } from "../src/luu-tru/kieu-luu";
import { NGUON } from "../src/luyen-tap/nguon";
import { BAI, BAI_TV_THEO_LOP, CAU_TV } from "../src/noi-dung";
import { bam } from "../src/noi-dung/xao";
import { dienTraLoi, docCaiDat, docKho, ghiKho, loiKhen, moHetLuong, taoBe } from "./chung";

type CauSoanSan = Extract<CauHoi, { dang: "chon" | "dung-sai" | "noi" | "sap-xep" | "viet-cau" }>;

// ---------- Đọc lượt đang lưu ----------

const docLuot = async (page: Page): Promise<Luot | null> => {
  const [{ beId }] = await docCaiDat(page);
  return (await docKho(page)).find((t) => t.beId === beId)?.luot ?? null;
};
/** Đợi kho ghi tới đúng chỗ rồi mới đọc: màn hình đổi trước, IndexedDB ghi sau */
async function doiLuot(page: Page, khop: (l: Luot) => boolean): Promise<Luot> {
  let l: Luot | null = null;
  await expect.poll(async () => { l = await docLuot(page); return !!l && khop(l); }, { message: "lượt trong kho không tới trạng thái mong đợi" }).toBe(true);
  return l!;
}
const dungCauO = (l: Luot): CauSoanSan => {
  const c = l.cau[l.viTri];
  return NGUON[c.maBai].sinhDe(l.hatTuongTu ?? c.hat, c.mucDo, c.mau) as CauSoanSan;
};
const cauThu = async (page: Page, ma: string, i: number) => dungCauO(await doiLuot(page, (l) => l.maBai === ma && l.viTri === i));

// ---------- Màn hình câu hỏi ----------

/** Màn hình phải hiện đúng câu trong dữ liệu: số câu, đề, đoạn đọc */
async function thayCau(page: Page, i: number, c: CauHoi) {
  await expect(page.getByRole("img", { name: `Câu ${i + 1} trên 10` })).toBeVisible();
  for (const dong of c.de.split("\n")) await expect(page.getByRole("heading", { level: 1 })).toContainText(dong);
  if (!c.baiDoc) return void (await expect(page.getByRole("region", { name: "Bài đọc", exact: true })).toHaveCount(0));
  await expect(page.getByRole("heading", { name: c.baiDoc.tieuDe, exact: true })).toBeVisible();
  const doan = page.getByRole("region", { name: c.baiDoc.tieuDe, exact: true });
  await expect(doan).toBeVisible();
  await expect(doan).toContainText(c.baiDoc.chu);
}

const thoatRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+");
// Sau lần chấm sai, ô vừa chọn đọc thêm ", chưa đúng"
const oChon = (page: Page, chu: string) => page.getByRole("radio", { name: new RegExp(`^${thoatRe(chu)}(\\s*, chưa đúng)?$`) });
const manhXep = (page: Page, chu: string) => page.getByRole("button", { name: chu, exact: true, disabled: false }).first();
// Vừa nối sai thì cặp cũ còn hiện đỏ tới khi nối lại, tên đọc là "…, đã nối với …, chưa đúng"
const veTraiChuaNoi = (page: Page, chu: string) => page.getByRole("button", { name: new RegExp(`^${thoatRe(chu)}, (chưa nối|đã nối với .*, chưa đúng)$`) });
const vePhai = (page: Page, chu: string) => page.getByRole("button", { name: `Nối với ${chu}`, exact: true });

/** Điền câu trả lời bằng chạm. dung = false thì cố ý trả lời sai. */
async function dien(page: Page, c: CauSoanSan, dung: boolean) {
  if (c.dang === "chon" || c.dang === "dung-sai") {
    const chu = c.dang === "dung-sai" ? (c.dapAn === dung ? "Đúng" : "Sai") : dung ? c.dapAn : c.luaChon.find((x) => x !== c.dapAn)!;
    const o = oChon(page, chu);
    // Ô ở dưới có thể khuất sau nút dính đáy: cuộn vào giữa màn hình như bé sẽ làm rồi mới bấm
    // "instant": trang đặt cuộn mượt, ô còn đang trôi thì cú bấm force trượt ra ngoài
    await o.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    await o.check({ force: true });
  } else if (c.dang === "noi") {
    const ds = dung ? c.dapAn : [...c.dapAn.slice(1), c.dapAn[0]];
    for (const [i, x] of ds.entries()) { await veTraiChuaNoi(page, c.veTrai[i]).click(); await vePhai(page, x).click(); }
  } else if (c.dang === "viet-cau") {
    await dienTraLoi(page, c, dung); // câu tự luận: nhập vào ô viết, dùng chung với các spec khác
  } else {
    for (const x of dung ? c.dapAn : [...c.dapAn].reverse()) await manhXep(page, x).click();
  }
}
const traLoi = (page: Page) => page.getByRole("button", { name: "Trả lời", exact: true }).click();
async function sangTiep(page: Page, i: number) {
  await page.waitForTimeout(400); // web chặn bấm đúp trong 350 ms để bé không bỏ qua lời giải
  await page.getByRole("button", { name: i === 9 ? "Xem kết quả" : "Câu tiếp", exact: true }).click();
}
async function lamDung(page: Page, ma: string, tu: number, den: number) {
  for (let i = tu; i < den; i++) {
    const c = await cauThu(page, ma, i);
    await thayCau(page, i, c);
    await dien(page, c, true); await traLoi(page);
    await expect(page.getByText(loiKhen(c))).toBeVisible();
    await sangTiep(page, i);
  }
}

// ---------- Đi tới bài bằng giao diện ----------

const thoat = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Chỉ tìm trong danh sách bài: thẻ Kế hoạch hôm nay (C9d) cũng có link cùng tên bài
const linkBai = (page: Page, ma: string) => page.locator(".bai-luong").getByRole("link", { name: new RegExp(`^${thoat(BAI[ma].ten)}`) });
const nutMon = (page: Page, ten: "Toán" | "Tiếng Việt") => page.getByRole("group", { name: "Chọn môn" }).getByRole("button", { name: ten, exact: true });

/** Đang ở vườn: chọn môn, mở hết các luống, mở bài giảng */
async function moBaiGiang(page: Page, ma: string) {
  await nutMon(page, ma.startsWith("V") ? "Tiếng Việt" : "Toán").click();
  await moHetLuong(page);
  await linkBai(page, ma).click();
  await expect(page.getByRole("img", { name: `Bước 1 trên ${BAI[ma].baiGiang.length}` })).toBeVisible();
}
/** Đi hết các bước bài giảng rồi bấm nút cuối */
async function hocHetBai(page: Page, ma: string, nutCuoi: "Vào luyện tập" | "Viết văn") {
  const so = BAI[ma].baiGiang.length;
  for (let i = 0; i < so; i++) {
    await expect(page.getByRole("img", { name: `Bước ${i + 1} trên ${so}` })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(BAI[ma].baiGiang[i].tieuDe);
    if (i < so - 1) await page.getByRole("button", { name: "Tiếp", exact: true }).click();
  }
  await page.getByRole("button", { name: nutCuoi, exact: true }).click();
}

// ---------- Chuyển môn ----------

test("chuyển môn Toán và Tiếng Việt ngay ở khu vườn", async ({ page }) => {
  await taoBe(page, 3);
  await expect(nutMon(page, "Toán")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "Vườn Toán lớp 3" })).toBeVisible();
  await nutMon(page, "Tiếng Việt").click();
  await expect(nutMon(page, "Tiếng Việt")).toHaveAttribute("aria-pressed", "true");
  await expect(nutMon(page, "Toán")).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByRole("heading", { name: "Vườn Tiếng Việt lớp 3" })).toBeVisible();
  await moHetLuong(page);
  for (const b of BAI_TV_THEO_LOP[3]) await expect(linkBai(page, b.ma)).toBeVisible();
  await expect(page.locator(".bai-luong li")).toHaveCount(BAI_TV_THEO_LOP[3].length);
  await nutMon(page, "Toán").click();
  await expect(page.getByRole("heading", { name: "Vườn Toán lớp 3" })).toBeVisible();
  await expect(linkBai(page, "V3-01")).toHaveCount(0);
});

// ---------- Trọn lượt ở cả năm lớp ----------

/** V1-05, V2-01, V4-05, V5-05: lượt nào cũng có dạng cần thử. V3-01 thì chừng 1 trên 80 lượt không có câu nối (đã đếm 1500 lượt), nên giữ cố định số sinh đề,
 *  lấy từ Date.now() ở LamBai, cho lượt chắc chắn có câu nối. Chỉ đổi Date.now, đồng hồ bấm giờ của web vẫn chạy thật. */
const giuSoSinhDe = (page: Page) => page.addInitScript(() => { Date.now = () => 1_798_160_000_000; });
const BAI_THU: { lop: Lop; ma: string; canCo: "doc" | "sap-xep" | "noi" }[] = [
  { lop: 1, ma: "V1-05", canCo: "doc" },
  { lop: 2, ma: "V2-01", canCo: "sap-xep" },
  { lop: 3, ma: "V3-01", canCo: "noi" },
  { lop: 4, ma: "V4-05", canCo: "doc" },
  { lop: 5, ma: "V5-05", canCo: "doc" },
];

for (const { lop, ma, canCo } of BAI_THU) test(`lớp ${lop}: học ${ma}, làm trọn 10 câu (${canCo}), xem kết quả`, async ({ page }) => {
  await giuSoSinhDe(page);
  const loiTrang: string[] = []; page.on("pageerror", (e) => loiTrang.push(e.message));
  await taoBe(page, lop);
  await moBaiGiang(page, ma);
  await hocHetBai(page, ma, "Vào luyện tập");
  const daGap: CauSoanSan[] = [];
  let daLayRa = false;
  for (let i = 0; i < 10; i++) {
    const c = await cauThu(page, ma, i);
    daGap.push(c);
    expect(c.maBai).toBe(ma);
    await thayCau(page, i, c);
    if (c.dang === "sap-xep" && !daLayRa) { // chạm lại ô đã xếp thì lấy ra được, mảnh bấm lại được
      daLayRa = true;
      await manhXep(page, c.luaChon[0]).click();
      await expect(page.getByRole("button", { name: "Trả lời", exact: true })).toBeDisabled();
      await page.getByRole("button", { name: `Vị trí 1: ${c.luaChon[0]}. Chạm để lấy ra`, exact: true }).click();
      await expect(page.getByRole("button", { name: /^Vị trí 1:/ })).toHaveCount(0);
    }
    if (i === 3) { // sai một lần: có gợi ý, được thử lại
      await dien(page, c, false); await traLoi(page);
      await expect(page.getByText("Thử lại nhé")).toBeVisible();
      await dien(page, c, true); await traLoi(page);
      await expect(page.getByText(loiKhen(c, true))).toBeVisible();
    } else if (i === 5) { // sai hai lần: xem cách làm rồi làm một câu khác
      await dien(page, c, false); await traLoi(page);
      await expect(page.getByText("Thử lại nhé")).toBeVisible();
      await dien(page, c, false); await traLoi(page);
      await expect(page.getByText("Cùng xem cách làm")).toBeVisible();
      await page.waitForTimeout(400);
      await page.getByRole("button", { name: "Làm câu tương tự" }).click();
      await expect(page.getByText("Câu tương tự")).toBeVisible();
      const khac = dungCauO(await doiLuot(page, (l) => l.viTri === 5 && l.hatTuongTu !== null));
      expect(khac.id, "câu tương tự phải là câu khác").not.toBe(c.id);
      await thayCau(page, i, khac);
      await dien(page, khac, true); await traLoi(page);
      await expect(page.getByText(loiKhen(khac))).toBeVisible();
    } else {
      await dien(page, c, true); await traLoi(page);
      await expect(page.getByText(loiKhen(c))).toBeVisible();
    }
    await sangTiep(page, i);
  }
  expect(new Set(daGap.map((c) => c.id)).size, "một lượt không lặp câu").toBe(10);
  if (canCo === "doc") expect(daGap.filter((c) => c.baiDoc).length).toBeGreaterThan(0);
  else expect(daGap.map((c) => c.dang)).toContain(canCo);
  await expect(page.getByRole("heading", { name: "Đúng 8 trên 10 câu" })).toBeVisible();
  await expect(page.getByText(BAI[ma].ten)).toBeVisible();
  const tl = await docKho(page, "traLoi"), lh = await docKho(page, "luotHoc");
  expect(tl).toHaveLength(13); // 10 câu, 1 lần thử lại, 1 lần sai thứ hai, 1 câu tương tự
  expect(tl.every((x) => x.maBai === ma)).toBe(true);
  expect(lh).toHaveLength(1); expect(lh[0]).toMatchObject({ maBai: ma, soCau: 10, soDung: 8 });
  await page.getByRole("link", { name: "Về vườn" }).click();
  await expect(page.getByRole("heading", { name: `Vườn Tiếng Việt lớp ${lop}` })).toBeVisible();
  expect(loiTrang).toEqual([]);
});

// ---------- Chỉ bằng bàn phím ----------

/** Bấm Tab tới khi đúng phần tử đang được chọn */
async function tabToi(page: Page, dich: Locator) {
  for (let i = 0; i < 80; i++) {
    if (await dich.count() && await dich.evaluate((e) => e === document.activeElement)) return;
    await page.keyboard.press("Tab");
  }
  throw new Error(`Không Tab tới được ${dich}`);
}
const bamPhim = async (page: Page, dich: Locator) => { await tabToi(page, dich); await page.keyboard.press("Enter"); };
/** Nhóm radio: Tab vào nhóm rồi đi bằng mũi tên */
async function chonRadio(page: Page, dich: Locator) {
  for (let i = 0; i < 80 && !(await page.evaluate(() => (document.activeElement as HTMLInputElement | null)?.type === "radio")); i++) await page.keyboard.press("Tab");
  for (let i = 0; i < 8; i++) {
    if (await dich.evaluate((e) => e === document.activeElement)) { await page.keyboard.press("Space"); return void (await expect(dich).toBeChecked()); }
    await page.keyboard.press("ArrowDown");
  }
  throw new Error(`Không chọn được ${dich} bằng mũi tên`);
}

for (const { lop, ma, canCo } of BAI_THU.slice(0, 3)) test(`làm trọn một lượt chỉ bằng bàn phím: ${ma} (${canCo})`, async ({ page }) => {
  await giuSoSinhDe(page);
  await page.goto("/be-moi");
  const lopDau = page.getByRole("group", { name: "Con học lớp mấy?" }).getByRole("radio").first();
  await tabToi(page, lopDau); await page.keyboard.press("Space");
  for (let i = 1; i < lop; i++) await page.keyboard.press("ArrowRight");
  await bamPhim(page, page.getByRole("button", { name: "Vào vườn" }));
  await page.waitForURL(/\/vuon/);
  await bamPhim(page, nutMon(page, "Tiếng Việt"));
  for (let n = await page.locator("button.luong").count(); n > 0; n--) await bamPhim(page, page.locator('button.luong[aria-expanded="false"]').first());
  await bamPhim(page, linkBai(page, ma));
  await bamPhim(page, page.getByRole("link", { name: "Làm bài luôn" }));
  const daGap: CauSoanSan[] = [];
  for (let i = 0; i < 10; i++) {
    const c = await cauThu(page, ma, i);
    daGap.push(c);
    await thayCau(page, i, c);
    if (c.dang === "chon") await chonRadio(page, oChon(page, c.dapAn));
    else if (c.dang === "dung-sai") await chonRadio(page, oChon(page, c.dapAn ? "Đúng" : "Sai"));
    else if (c.dang === "noi") for (const [k, x] of c.dapAn.entries()) { await bamPhim(page, veTraiChuaNoi(page, c.veTrai[k])); await bamPhim(page, vePhai(page, x)); }
    else if (c.dang === "viet-cau") { await tabToi(page, page.getByLabel("Con viết ở đây")); await page.keyboard.type(c.dapAn); }
    else for (const x of c.dapAn) await bamPhim(page, manhXep(page, x));
    await bamPhim(page, page.getByRole("button", { name: "Trả lời", exact: true }));
    await expect(page.getByText(loiKhen(c))).toBeVisible();
    await page.waitForTimeout(400);
    await expect(page.getByRole("button", { name: i === 9 ? "Xem kết quả" : "Câu tiếp", exact: true })).toBeFocused();
    await page.keyboard.press("Enter");
  }
  if (canCo === "doc") expect(daGap.filter((c) => c.baiDoc).length).toBeGreaterThan(0);
  else expect(daGap.map((c) => c.dang)).toContain(canCo);
  await expect(page.getByRole("heading", { name: "Đúng 10 trên 10 câu" })).toBeVisible();
});

// ---------- Tải lại giữa lượt ----------

test("tải lại giữa lượt Tiếng Việt thì tiếp đúng câu, đúng trạng thái", async ({ page }) => {
  const ma = "V3-05";
  await taoBe(page, 3);
  await moBaiGiang(page, ma);
  await page.getByRole("link", { name: "Làm bài luôn" }).click();
  await lamDung(page, ma, 0, 3);
  const c = await cauThu(page, ma, 3);
  await thayCau(page, 3, c);
  await dien(page, c, false); await traLoi(page);
  await expect(page.getByText("Thử lại nhé")).toBeVisible();
  const truoc = await doiLuot(page, (l) => l.viTri === 3 && l.daSai === 1);
  await page.reload();
  await thayCau(page, 3, c);
  await expect(page.getByText("Thử lại nhé")).toBeVisible();
  expect(await docLuot(page)).toEqual(truoc);
  await dien(page, c, true); await traLoi(page);
  await expect(page.getByText(loiKhen(c, true))).toBeVisible();
  // Tải lại khi đã trả lời đúng mà chưa bấm sang câu: không phải làm lại
  await doiLuot(page, (l) => l.viTri === 3 && l.xongCau);
  await page.reload();
  await thayCau(page, 3, c);
  await expect(page.getByRole("button", { name: "Trả lời", exact: true })).toHaveCount(0);
  await sangTiep(page, 3);
  await thayCau(page, 4, await cauThu(page, ma, 4));
  expect((await docLuot(page))!.cau).toEqual(truoc.cau);
  expect(await docKho(page, "traLoi")).toHaveLength(5);
});

// ---------- Viết văn ----------

for (const lop of [2, 3, 4, 5] as const) test(`lớp ${lop}: bài viết văn mở được màn viết văn`, async ({ page }) => {
  const bai = BAI_TV_THEO_LOP[lop].find((b) => b.vietVan)!;
  const v = bai.vietVan!;
  await taoBe(page, lop);
  await moBaiGiang(page, bai.ma);
  await hocHetBai(page, bai.ma, "Viết văn");
  await expect(page.getByRole("heading", { name: "Viết văn", exact: true })).toBeVisible();
  await expect(page.getByRole("main")).toContainText(v.deBai);
  await expect(page.getByRole("heading", { name: "Dàn ý" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Câu gợi ý" })).toBeVisible();
  for (const d of [...v.danY, ...v.goiY]) await expect(page.getByRole("main")).toContainText(d);
  const muc = page.getByRole("group", { name: "Viết xong, cùng bố mẹ xem lại" }).getByRole("checkbox");
  await expect(muc).toHaveCount(v.tuKiemTra.length);
  await muc.first().check(); await expect(muc.first()).toBeChecked(); await expect(muc.nth(1)).not.toBeChecked();
  await page.getByRole("link", { name: "Luyện câu" }).click();
  await thayCau(page, 0, await cauThu(page, bai.ma, 0));
});

// ---------- Tràn ngang: 360, 768, 1280 ----------

/** Điện thoại, máy tính bảng dựng, máy tính. Mỗi màn hình soát ở cả ba cỡ. */
const CO_MAN = [{ width: 360, height: 740 }, { width: 768, height: 1024 }, { width: 1280, height: 800 }];

/** Trang cuộn ngang, chữ ra ngoài màn hình hoặc tràn khỏi ô */
const timTran = (page: Page) => page.evaluate(() => {
  const loi: string[] = [], rong = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > rong) loi.push(`trang rộng ${document.documentElement.scrollWidth} > ${rong}`);
  for (const e of document.querySelectorAll<HTMLElement>("main *")) {
    if (e instanceof SVGElement || e.closest("svg, .an")) continue; // hình trang trí và chữ chỉ cho trình đọc màn hình
    const r = e.getBoundingClientRect(); if (r.width <= 1) continue;
    const ten = `${e.tagName} “${(e.textContent ?? "").slice(0, 40)}”`;
    if (r.right > rong + 1 || r.left < -1) loi.push(`ra ngoài màn hình: ${ten}`);
    else if (e.clientWidth && e.scrollWidth > e.clientWidth + 1) loi.push(`chữ tràn khung: ${ten}`);
  }
  return [...new Set(loi)];
});
const chuCua = (c: CauHoi) => JSON.stringify([c.de, c.baiDoc?.chu, "luaChon" in c ? c.luaChon : "", "veTrai" in c ? c.veTrai : "", c.giaiThich]).length;

/** Một ca chỉ soát vài bài: cả lớp trong một ca đã sát 5 phút sau đợt thêm bài 26/12 */
const MOI_CA = 5;
const caTran = (ten: string, chay: (page: Page, soat: (o: string) => Promise<void>) => Promise<void>) => test(ten, async ({ page }) => {
  test.setTimeout(300_000); // một test mở vài chục màn hình, không phải để chờ một bước chậm
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize(CO_MAN[0]);
  const loi: string[] = [];
  await chay(page, async (o) => {
    for (const co of CO_MAN) {
      await page.setViewportSize(co);
      await page.evaluate(() => document.fonts.ready);
      loi.push(...(await timTran(page)).map((l) => `${co.width}px ${o}: ${l}`));
    }
    await page.setViewportSize(CO_MAN[0]);
  });
  expect(loi).toEqual([]);
});

for (const lop of [1, 2, 3, 4, 5] as const) {
  caTran(`không tràn ngang ở 360, 768, 1280px: Tiếng Việt lớp ${lop}, vườn`, async (page, soat) => {
    expect(CAU_TV.some((c) => BAI[c.maBai].lop === lop && c.baiDoc), "lớp nào cũng phải soát câu có bài đọc").toBe(true);
    await taoBe(page, lop);
    await nutMon(page, "Tiếng Việt").click();
    await expect(page.getByRole("heading", { name: `Vườn Tiếng Việt lớp ${lop}` })).toBeVisible();
    await soat("vườn");
    await moHetLuong(page);
    await soat("vườn mở hết bài");
  });
  const tatCa = BAI_TV_THEO_LOP[lop];
  for (let k = 0; k < tatCa.length; k += MOI_CA) {
    const nhom = tatCa.slice(k, k + MOI_CA);
    caTran(`không tràn ngang ở 360, 768, 1280px: Tiếng Việt lớp ${lop}, ${nhom[0].ma} đến ${nhom[nhom.length - 1].ma}`, async (page, soat) => {
  await taoBe(page, lop);
  for (const b of nhom) {
    await page.goto(`/bai/${b.ma}`);
    for (let i = 0; i < b.baiGiang.length; i++) {
      await expect(page.getByRole("img", { name: `Bước ${i + 1} trên ${b.baiGiang.length}` })).toBeVisible();
      await soat(`${b.ma} bước ${i + 1}`);
      if (i < b.baiGiang.length - 1) await page.getByRole("button", { name: "Tiếp", exact: true }).click();
    }
    if (b.vietVan) {
      await page.getByRole("button", { name: "Viết văn", exact: true }).click();
      await expect(page.getByRole("heading", { name: "Viết văn", exact: true })).toBeVisible();
      await soat(`${b.ma} viết văn`);
    }
  }
  // Mỗi bài, mỗi dạng lấy câu nhiều chữ nhất, soát lúc đang làm và lúc xem lời giải
  const daiNhat = new Map<string, CauHoi>();
  for (const c of CAU_TV) {
    if (!nhom.some((b) => b.ma === c.maBai)) continue;
    const k = `${c.maBai}/${c.dang}/${c.baiDoc ? "doc" : ""}`, cu = daiNhat.get(k);
    if (!cu || chuCua(c) > chuCua(cu)) daiNhat.set(k, c);
  }
  const td = tienDoMoi((await docCaiDat(page))[0].beId);
  for (const c of daiNhat.values()) for (const daSai of [0, 2]) {
    await page.goto("/vuon");
    const cau = [{ maBai: c.maBai, mucDo: c.mucDo, mau: c.mau, hat: bam(c.id), vai: "bai-nay" }];
    await ghiKho(page, "tienDo", { ...td, luot: { id: "thu", maBai: c.maBai, batDau: "2026-12-18T00:00:00.000Z", cau, ketQua: daSai ? [{ dung: false, sao: false, giay: 5 }] : [], viTri: 0, daSai, hatTuongTu: null, xongCau: false } });
    await page.goto(`/bai/${c.maBai}/lam`);
    await expect(page.getByRole("img", { name: "Câu 1 trên 1" })).toBeVisible();
    for (const dong of c.de.split("\n")) await expect(page.getByRole("heading", { level: 1 })).toContainText(dong);
    if (c.baiDoc) await expect(page.getByRole("region", { name: c.baiDoc.tieuDe, exact: true })).toBeVisible();
    if (daSai) await expect(page.getByText("Cùng xem cách làm")).toBeVisible();
    await soat(`${c.id}${daSai ? " lời giải" : ""}`);
  }
  // Kết quả của từng bài: một lượt đã xong đủ 10 câu
  for (const b of nhom) {
    const c = CAU_TV.find((x) => x.maBai === b.ma)!;
    const cau = Array.from({ length: 10 }, () => ({ maBai: b.ma, mucDo: c.mucDo, mau: c.mau, hat: bam(c.id), vai: "bai-nay" }));
    const ketQua = cau.map((_, i) => ({ dung: i < 8, sao: i < 8, giay: 5 }));
    await page.goto("/vuon");
    await ghiKho(page, "tienDo", { ...td, luotCuoi: { id: "xong", maBai: b.ma, batDau: "2026-12-18T00:00:00.000Z", cau, ketQua, viTri: 10, daSai: 0, hatTuongTu: null, xongCau: false } });
    await page.goto(`/ket-qua`);
    await expect(page.getByRole("heading", { name: "Đúng 8 trên 10 câu" })).toBeVisible();
    await expect(page.getByText(b.ten)).toBeVisible();
    await soat(`${b.ma} kết quả`);
  }
    });
  }
}

// ---------- Nút đọc to ----------

/** Trình duyệt giả có giọng vi-VN nằm trên máy, ghi lại mọi lần web bảo đọc */
const giaGiongViet = (page: Page) => page.addInitScript(() => {
  const daDoc: string[] = [];
  Object.defineProperty(window, "daDoc", { value: daDoc });
  Object.defineProperty(window, "SpeechSynthesisUtterance", { configurable: true, value: class { constructor(public text: string) {} } });
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
    getVoices: () => [{ lang: "vi-VN", localService: true, name: "giọng giả" }],
    speak: (u: { text: string }) => { daDoc.push(u.text); }, cancel: () => {}, addEventListener: () => {}, removeEventListener: () => {},
  } });
});
const soLanDoc = (page: Page) => page.evaluate(() => (window as unknown as { daDoc: string[] }).daDoc.length);
const nutDocTo = (page: Page) => page.getByRole("button", { name: /^Đọc to/ });

// Bé lớp 1 đang bật âm thanh nên bài được đọc thì web còn tự đọc, không cần bấm nút
for (const { ma, duocDoc } of [{ ma: "V1-01", duocDoc: false }, { ma: "V1-02", duocDoc: false }, { ma: "V1-03", duocDoc: true }, { ma: "V1-05", duocDoc: true }])
  test(`${ma}: ${duocDoc ? "có" : "không có"} nút đọc to khi máy có giọng Việt`, async ({ page }) => {
    await giaGiongViet(page);
    await taoBe(page, 1);
    await moBaiGiang(page, ma);
    const soat = async () => {
      if (duocDoc) {
        await expect(nutDocTo(page).first()).toBeVisible();
        await expect.poll(() => soLanDoc(page)).toBeGreaterThan(0);
      } else {
        await expect(nutDocTo(page)).toHaveCount(0);
        expect(await soLanDoc(page), "bài cần giọng người thì máy không được đọc").toBe(0);
      }
    };
    await soat();
    await page.getByRole("link", { name: "Làm bài luôn" }).click();
    const c = await cauThu(page, ma, 0);
    await thayCau(page, 0, c);
    await soat();
    await dien(page, c, true); await traLoi(page);
    await expect(page.getByText(loiKhen(c))).toBeVisible();
    await soat();
  });

// ---------- Lượt Toán đang dở ----------

/** Làm 2 câu của một bài Toán không phải bài đầu (để vườn không tình cờ gợi ý đúng bài đó), rồi về vườn */
const BAI_TOAN = "T3-04";
async function moToanDoDang(page: Page) {
  await taoBe(page, 3);
  await moBaiGiang(page, BAI_TOAN);
  await page.getByRole("link", { name: "Làm bài luôn" }).click();
  for (let i = 0; i < 2; i++) {
    const o = (await doiLuot(page, (x) => x.maBai === BAI_TOAN && x.viTri === i)).cau[i];
    await dienTraLoi(page, NGUON[BAI_TOAN].sinhDe(o.hat, o.mucDo, o.mau), true); await traLoi(page);
    await expect(page.getByText("Đúng rồi!")).toBeVisible();
    await sangTiep(page, i);
  }
  const luotToan = await doiLuot(page, (l) => l.maBai === BAI_TOAN && l.viTri === 2);
  await page.getByRole("link", { name: "Nghỉ, về vườn" }).click();
  return luotToan;
}

test("lượt Toán đang dở không mất khi làm Tiếng Việt", async ({ page }) => {
  const luotToan = await moToanDoDang(page);
  const tv = "V3-02";
  await moBaiGiang(page, tv);
  await page.getByRole("link", { name: "Làm bài luôn" }).click();
  await lamDung(page, tv, 0, 1);
  await doiLuot(page, (l) => l.maBai === tv && l.viTri === 1);
  await page.getByRole("link", { name: "Nghỉ, về vườn" }).click();
  // Đang dở cả hai môn: đổi môn ở vườn thì "Học tiếp" đúng lượt của môn đó
  await nutMon(page, "Toán").click();
  await page.getByRole("link", { name: "Học tiếp" }).click();
  await expect(page.getByRole("img", { name: "Câu 3 trên 10" })).toBeVisible();
  expect(await doiLuot(page, (l) => l.maBai === BAI_TOAN)).toEqual(luotToan);
  await page.getByRole("link", { name: "Nghỉ, về vườn" }).click();
  await nutMon(page, "Tiếng Việt").click();
  await page.getByRole("link", { name: "Học tiếp" }).click();
  await lamDung(page, tv, 1, 10);
  await expect(page.getByRole("heading", { name: "Đúng 10 trên 10 câu" })).toBeVisible();
  // Làm xong lượt Tiếng Việt, mở lại bài Toán vẫn đúng câu 3
  await page.getByRole("link", { name: "Về vườn" }).click();
  await moBaiGiang(page, BAI_TOAN);
  await page.getByRole("link", { name: "Làm bài luôn" }).click();
  await expect(page.getByRole("img", { name: "Câu 3 trên 10" })).toBeVisible();
  expect(await doiLuot(page, (l) => l.maBai === BAI_TOAN)).toEqual(luotToan);
});

test("làm xong một lượt Tiếng Việt, vườn Toán vẫn mời học tiếp bài đang dở", async ({ page }) => {
  await moToanDoDang(page);
  const tv = "V3-02";
  await moBaiGiang(page, tv);
  await page.getByRole("link", { name: "Làm bài luôn" }).click();
  await lamDung(page, tv, 0, 10);
  await page.getByRole("link", { name: "Về vườn" }).click();
  await nutMon(page, "Toán").click();
  const hocTiep = page.getByRole("region", { name: "Học tiếp" });
  await expect(hocTiep).toContainText(BAI[BAI_TOAN].ten);
  await hocTiep.getByRole("link", { name: "Học tiếp" }).click();
  await expect(page.getByRole("img", { name: "Câu 3 trên 10" })).toBeVisible();
});

// ---------- Bài đọc dài trên điện thoại ----------

test("bài đọc dài ở 390px: Mở rộng thì thấy hết bài, Thu gọn thì về khung cuộn, câu vẫn trả lời được", async ({ page }) => {
  const c = CAU_TV.filter((x) => BAI[x.maBai].lop === 5 && x.baiDoc && x.dang === "chon").sort((a, b) => b.baiDoc!.chu.length - a.baiDoc!.chu.length)[0] as CauSoanSan;
  await taoBe(page, 5);
  const td = tienDoMoi((await docCaiDat(page))[0].beId);
  await ghiKho(page, "tienDo", { ...td, luot: { id: "thu", maBai: c.maBai, batDau: "2026-12-18T00:00:00.000Z", cau: [{ maBai: c.maBai, mucDo: c.mucDo, mau: c.mau, hat: bam(c.id), vai: "bai-nay" }], ketQua: [], viTri: 0, daSai: 0, hatTuongTu: null, xongCau: false } });
  await page.goto(`/bai/${c.maBai}/lam`);
  const doan = page.getByRole("region", { name: c.baiDoc!.tieuDe, exact: true });
  await expect(doan).toContainText(c.baiDoc!.chu);
  const conKhuat = () => doan.evaluate((e) => e.scrollHeight - e.clientHeight);
  expect(await conKhuat(), "bài phải dài hơn khung thì phép thử mới có nghĩa").toBeGreaterThan(4);
  await page.getByRole("button", { name: "Mở rộng", exact: true }).click();
  const thuGon = page.getByRole("button", { name: "Thu gọn", exact: true });
  await expect(thuGon).toHaveAttribute("aria-expanded", "true");
  await expect.poll(conKhuat, { message: "mở rộng rồi mà chữ vẫn bị khuất" }).toBeLessThanOrEqual(1);
  await thuGon.click();
  await expect(page.getByRole("button", { name: "Mở rộng", exact: true })).toHaveAttribute("aria-expanded", "false");
  await expect.poll(conKhuat).toBeGreaterThan(4);
  await dien(page, c, true); await traLoi(page);
  await expect(page.getByText(loiKhen(c))).toBeVisible();
});
