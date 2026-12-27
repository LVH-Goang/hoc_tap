/**
 * Chặng 3: Tiếng Anh, Tự nhiên và Xã hội, Khoa học, Tin học trên trình duyệt, và Góc của em.
 * Đáp án lấy từ dữ liệu soạn sẵn theo lượt đang lưu; đề và ô trả lời tìm theo vai trò và chữ bé thấy.
 */
import { expect, test, type Page } from "@playwright/test";
import type { CauHoi, Lop } from "../src/kieu";
import { tienDoMoi, type Luot } from "../src/luu-tru/kieu-luu";
import { NGUON } from "../src/luyen-tap/nguon";
import { BAI, CAU_KHAC, baiCuaLop, type Mon } from "../src/noi-dung";
import { TEN_TRANH } from "../src/noi-dung/tranh-anh";
import { bam } from "../src/noi-dung/xao";
import { docCaiDat, docKho, ghiKho, moHetLuong, taoBe, vaoGocCuaEm } from "./chung";

type CauSoanSan = Extract<CauHoi, { dang: "chon" | "dung-sai" | "noi" | "sap-xep" | "dien-tu" }>;

const TEN: Record<Mon, RegExp> = { toan: /^Toán$/, "tieng-viet": /^Tiếng Việt$/, "tieng-anh": /^Tiếng Anh$/, "tu-nhien-xa-hoi": /^Tự nhiên và Xã hội$/, "khoa-hoc": /^Khoa học$/, "tin-hoc": /^Tin học( và Công nghệ)?$/ };
const MON_CUA_LOP: Record<Lop, Mon[]> = {
  1: ["toan", "tieng-viet", "tieng-anh", "tu-nhien-xa-hoi"],
  2: ["toan", "tieng-viet", "tieng-anh", "tu-nhien-xa-hoi"],
  3: ["toan", "tieng-viet", "tieng-anh", "tu-nhien-xa-hoi", "tin-hoc"],
  4: ["toan", "tieng-viet", "tieng-anh", "khoa-hoc", "tin-hoc"],
  5: ["toan", "tieng-viet", "tieng-anh", "khoa-hoc", "tin-hoc"],
};
const MON_MOI = (lop: Lop) => MON_CUA_LOP[lop].filter((m) => m !== "toan" && m !== "tieng-viet");

const nhomMon = (page: Page) => page.getByRole("group", { name: "Chọn môn" });
const nutMon = (page: Page, m: Mon) => nhomMon(page).getByRole("button", { name: TEN[m] });
const thoat = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const linkBai = (page: Page, ma: string) => page.getByRole("link", { name: new RegExp(`^${thoat(BAI[ma].ten).replace(/\s+/g, "\\s+")}\\s+(Mới|Đang luyện|Vững|Nên học bài này)$`) }); // thẻ bài ôn không còn nhãn "Ôn tập" riêng (tên bài đã nói rõ)
const tieuDeVuon = (page: Page, lop: Lop) => page.getByRole("heading", { name: new RegExp(`^Vườn .+ lớp ${lop}$`) });

const docLuot = async (page: Page): Promise<Luot | null> => {
  const [{ beId }] = await docCaiDat(page);
  return (await docKho(page)).find((t) => t.beId === beId)?.luot ?? null;
};
async function cauThu(page: Page, ma: string, i: number): Promise<CauSoanSan> {
  let l: Luot | null = null;
  await expect.poll(async () => { l = await docLuot(page); return !!l && l.maBai === ma && l.viTri === i; }, { message: "lượt trong kho không tới câu mong đợi" }).toBe(true);
  const c = l!.cau[i];
  return NGUON[c.maBai].sinhDe(c.hat, c.mucDo, c.mau) as CauSoanSan;
}

async function dienDung(page: Page, c: CauSoanSan) {
  if (c.dang === "chon" || c.dang === "dung-sai") {
    const o = page.getByRole("radio", { name: c.dang === "chon" ? c.dapAn : c.dapAn ? "Đúng" : "Sai", exact: true });
    // "instant": trang đặt cuộn mượt, ô còn đang trôi thì cú bấm force trượt ra ngoài
    await o.evaluate((e) => e.scrollIntoView({ block: "center", behavior: "instant" }));
    await o.check({ force: true });
  } else if (c.dang === "dien-tu") { // dạng mới của Tiếng Anh lớp 3 đến 5 (chặng 5)
    await page.getByRole("textbox", { name: "Gõ từ tiếng Anh" }).fill(c.dapAn);
  } else if (c.dang === "noi") {
    for (const [i, x] of c.dapAn.entries()) {
      await page.getByRole("button", { name: `${c.veTrai[i]}, chưa nối`, exact: true }).click();
      await page.getByRole("button", { name: `Nối với ${x}`, exact: true }).click();
    }
  } else for (const x of c.dapAn) await page.getByRole("button", { name: x, exact: true, disabled: false }).first().click();
}

/** Trình duyệt giả chỉ có giọng Việt, ghi lại mọi lần web bảo đọc */
const giaGiongViet = (page: Page) => page.addInitScript(() => {
  const daDoc: { chu: string; ngonNgu: string }[] = [];
  Object.defineProperty(window, "daDoc", { value: daDoc });
  Object.defineProperty(window, "SpeechSynthesisUtterance", { configurable: true, value: class { lang = ""; constructor(public text: string) {} } });
  Object.defineProperty(window, "speechSynthesis", { configurable: true, value: {
    getVoices: () => [{ lang: "vi-VN", localService: true, name: "giọng giả" }],
    speak: (u: { text: string; lang: string }) => { daDoc.push({ chu: u.text, ngonNgu: u.lang }); }, cancel: () => {}, addEventListener: () => {}, removeEventListener: () => {},
  } });
});
const daDoc = (page: Page) => page.evaluate(() => (window as unknown as { daDoc: { chu: string; ngonNgu: string }[] }).daDoc);

/**
 * Chặng 5 (C9c): bài Tiếng Anh mở ra màn 5 bước thay cho màn bài giảng cũ.
 * Đi từ bước 1 đến bước 4, gọi `soat` ở mỗi bước, rồi dừng ở bước 4 (còn nút "Vào luyện tập" và "Nói theo").
 */
async function diBaiAnh(page: Page, ma: string, soat: (o: string) => Promise<unknown> = async () => {}) {
  const t = BAI[ma].tiengAnh!, buoc = (i: number) => expect(page.getByRole("list", { name: `Bước ${i} trên 5` })).toBeVisible();
  const coHinh = t.tu.filter((x) => x.tranh), bangHinh = coHinh.length >= 3, ds = bangHinh ? coHinh : t.tu;
  await buoc(1); await soat("bước 1");
  await page.getByRole("button", { name: "Tiếp", exact: true }).click();
  await buoc(2);
  for (const [i, x] of ds.entries()) {
    await soat(`bước 2 từ ${x.en}`);
    await page.getByRole("group", { name: bangHinh ? "Chọn hình đúng" : "Chọn nghĩa đúng" }).getByRole("button", { name: (bangHinh && TEN_TRANH[x.tranh!]) || x.vi, exact: true }).click();
    await page.getByRole("button", { name: i === ds.length - 1 ? "Tiếp" : "Từ tiếp", exact: true }).click();
  }
  await buoc(3); await soat("bước 3");
  await page.getByRole("button", { name: "Tiếp", exact: true }).click();
  await buoc(4); await soat("bước 4");
}

// ---------- Đúng môn theo lớp ----------

test("nút môn Tự nhiên và Xã hội ghi tắt TN & XH, tên đọc vẫn đầy đủ", async ({ page }) => {
  await taoBe(page, 1);
  const nut = nutMon(page, "tu-nhien-xa-hoi");
  await expect(nut.locator(".ten-ngan")).toHaveText("TN & XH"); // chỗ hẹp ghi tắt
  await expect(nut.locator(".ten-dai")).toHaveText("Tự nhiên và Xã hội"); // từ 1200px ghi đủ (CSS ẩn một trong hai)
  await expect(nut).toHaveAttribute("title", "Tự nhiên và Xã hội");
});

for (const lop of [1, 3, 4] as const) test(`lớp ${lop}: vườn mở hết bài có đúng các môn`, async ({ page }) => {
  await taoBe(page, lop);
  await expect(nhomMon(page).getByRole("button")).toHaveCount(MON_CUA_LOP[lop].length);
  for (const m of MON_CUA_LOP[lop]) {
    await nutMon(page, m).click();
    await expect(nutMon(page, m)).toHaveAttribute("aria-pressed", "true");
    await expect(tieuDeVuon(page, lop)).toBeVisible();
    await moHetLuong(page);
    for (const b of baiCuaLop(lop, m)) await expect(linkBai(page, b.ma)).toBeVisible();
    await expect(page.locator(".bai-luong li")).toHaveCount(baiCuaLop(lop, m).length);
  }
});

// ---------- Trọn một lượt mỗi môn mới ----------

for (const lop of [1, 3, 4] as const) for (const mon of MON_MOI(lop)) test(`lớp ${lop}, ${mon}: học bài, làm trọn 10 câu, xem kết quả`, async ({ page }) => {
  const loiTrang: string[] = []; page.on("pageerror", (e) => loiTrang.push(e.message));
  await giaGiongViet(page);
  const ma = baiCuaLop(lop, mon)[0].ma, soBuoc = BAI[ma].baiGiang.length;
  await taoBe(page, lop);
  await nutMon(page, mon).click();
  await moHetLuong(page);
  await linkBai(page, ma).click();
  if (mon === "tieng-anh") await diBaiAnh(page, ma);
  else for (let i = 0; i < soBuoc; i++) {
    await expect(page.getByRole("img", { name: `Bước ${i + 1} trên ${soBuoc}` })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(BAI[ma].baiGiang[i].tieuDe);
    if (i < soBuoc - 1) await page.getByRole("button", { name: "Tiếp", exact: true }).click();
  }
  await page.getByRole("button", { name: "Vào luyện tập", exact: true }).click();
  const daGap = new Set<string>();
  for (let i = 0; i < 10; i++) {
    const c = await cauThu(page, ma, i);
    expect(c.maBai).toBe(ma);
    daGap.add(c.id);
    await expect(page.getByRole("img", { name: `Câu ${i + 1} trên 10` })).toBeVisible();
    for (const dong of c.de.split("\n")) await expect(page.getByRole("heading", { level: 1 })).toContainText(dong);
    if (c.baiDoc) await expect(page.getByRole("region", { name: c.baiDoc.tieuDe, exact: true })).toContainText(c.baiDoc.chu);
    await dienDung(page, c);
    await page.getByRole("button", { name: "Trả lời", exact: true }).click();
    await expect(page.getByText("Đúng rồi!")).toBeVisible();
    await page.waitForTimeout(400); // web chặn bấm đúp trong 350 ms
    await page.getByRole("button", { name: i === 9 ? "Xem kết quả" : "Câu tiếp", exact: true }).click();
  }
  expect(daGap.size, "một lượt không lặp câu").toBe(10);
  await expect(page.getByRole("heading", { name: "Đúng 10 trên 10 câu" })).toBeVisible();
  await expect(page.getByText(BAI[ma].ten)).toBeVisible();
  // Chặng 5 đổi: lớp 1 có giọng Việt đọc câu tiếng Việt (lời dẫn, đề, lời khen), nên không còn đòi "không đọc gì".
  // Luật của C9c vẫn giữ: giọng Việt không được đọc chữ tiếng Anh. Bỏ tên người vì câu tiếng Việt cũng gọi tên đó.
  if (mon === "tieng-anh") {
    const tach = (s: string) => s.normalize("NFC").toLowerCase().match(/\p{L}+/gu) ?? [];
    const ten = new Set(["mai", "nam", "lan", "hoa", "ben"]), t = BAI[ma].tiengAnh!;
    const anh = new Set([...t.tu, ...t.mau].map((x) => x.en).concat(CAU_KHAC.filter((c) => c.maBai === ma).flatMap((c) => (c.doc ? [c.doc.loi] : []))).flatMap(tach).filter((w) => !ten.has(w)));
    const doc = await daDoc(page);
    for (const l of doc) expect(tach(l.chu).filter((w) => anh.has(w)), `giọng Việt đọc tiếng Anh: "${l.chu}"`).toEqual([]);
    if (lop === 1) expect(doc.length, "lớp 1 phải được đọc câu tiếng Việt").toBeGreaterThan(0);
  }
  await page.getByRole("link", { name: "Về vườn" }).click();
  await expect(tieuDeVuon(page, lop)).toBeVisible();
  await expect(nutMon(page, mon)).toHaveAttribute("aria-pressed", "true");
  expect(loiTrang).toEqual([]);
});

// ---------- Góc của em, đổi bé ----------

test("mở Góc của em, đổi bé, mỗi bé thấy số của mình", async ({ page }) => {
  await taoBe(page, 1, "Bé Một");
  const [{ beId }] = await docCaiDat(page);
  await ghiKho(page, "tienDo", { ...tienDoMoi(beId), sao: 7, bai: { "A1-01": { daHocGiang: true, soLuot: 2, diemGanNhat: 10, ngayDat: ["2026-12-17", "2026-12-18"] } } });
  await taoBe(page, 4, "Bé Bốn");
  const moGoc = async (ten: string) => {
    await vaoGocCuaEm(page, ten);
    await expect(page.getByRole("region", { name: "Về em" })).toContainText(ten);
  };
  const doiBe = async (ten: string, lop: Lop) => {
    await page.getByRole("link", { name: "Đổi bé" }).click();
    await page.getByRole("button", { name: new RegExp(ten) }).click();
    await expect(tieuDeVuon(page, lop)).toBeVisible();
  };
  await moGoc("Bé Bốn");
  await expect(page.getByRole("main")).toContainText("0 sao");
  await doiBe("Bé Một", 1);
  await moGoc("Bé Một");
  await expect(page.getByRole("main")).toContainText("7 sao");
  await expect(page.getByRole("main")).toContainText("1 cây Tiếng Anh nở hoa");
  await page.getByRole("link", { name: "Về vườn", exact: true }).click();
  await expect(tieuDeVuon(page, 1)).toBeVisible();
  await moGoc("Bé Một");
  await doiBe("Bé Bốn", 4);
  await expect(nhomMon(page).getByRole("button")).toHaveCount(MON_CUA_LOP[4].length);
});

// ---------- Tràn ngang: 360, 768, 1280 ----------

const CO_MAN = [{ width: 360, height: 740 }, { width: 768, height: 1024 }, { width: 1280, height: 800 }];
const timTran = (page: Page) => page.evaluate(() => {
  const loi: string[] = [], rong = document.documentElement.clientWidth;
  if (document.documentElement.scrollWidth > rong) loi.push(`trang rộng ${document.documentElement.scrollWidth} > ${rong}`);
  for (const e of document.querySelectorAll<HTMLElement>("main *")) {
    if (e instanceof SVGElement || e.closest("svg, .an")) continue;
    const r = e.getBoundingClientRect(); if (r.width <= 1) continue;
    const ten = `${e.tagName} “${(e.textContent ?? "").slice(0, 40)}”`;
    if (r.right > rong + 1 || r.left < -1) loi.push(`ra ngoài màn hình: ${ten}`);
    else if (e.clientWidth && e.scrollWidth > e.clientWidth + 1) loi.push(`chữ tràn khung: ${ten}`);
  }
  return [...new Set(loi)];
});
const chuCua = (c: CauHoi) => JSON.stringify([c.de, c.baiDoc?.chu, "luaChon" in c ? c.luaChon : "", "veTrai" in c ? c.veTrai : "", c.giaiThich]).length;

/** Một ca chỉ soát vài bài của một môn: cả lớp trong một ca đã quá 5 phút sau đợt thêm bài 26/12 */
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
const BE_TEN_DAI = "Biệt danh dài hai mươi".slice(0, 20);

for (const lop of [1, 2, 3, 4, 5] as const) {
  caTran(`không tràn ngang ở 360, 768, 1280px: môn mới lớp ${lop}, vườn và góc của em`, async (page, soat) => {
    // Câu của môn nằm ngoài danh sách môn mới thì không ca nào soát: phải báo
    expect(CAU_KHAC.filter((c) => BAI[c.maBai].lop === lop && !MON_MOI(lop).some((m) => baiCuaLop(lop, m).some((b) => b.ma === c.maBai))).map((c) => c.id)).toEqual([]);
    await taoBe(page, lop, BE_TEN_DAI);
    await soat("vườn");
    await page.goto("/goc-cua-em");
    await expect(page.getByRole("heading", { name: "Góc của em" })).toBeVisible();
    await soat("góc của em");
    for (const mon of MON_MOI(lop)) {
      await page.goto("/vuon");
      await nutMon(page, mon).click();
      await soat(`vườn ${mon}`);
      await moHetLuong(page);
      for (const b of baiCuaLop(lop, mon)) await expect(linkBai(page, b.ma)).toBeVisible();
      await soat(`vườn mở hết bài ${mon}`);
    }
  });
  for (const mon of MON_MOI(lop)) for (let k = 0; k < baiCuaLop(lop, mon).length; k += MOI_CA) {
    const nhom = baiCuaLop(lop, mon).slice(k, k + MOI_CA);
    caTran(`không tràn ngang ở 360, 768, 1280px: môn mới lớp ${lop}, ${nhom[0].ma} đến ${nhom[nhom.length - 1].ma}`, async (page, soat) => {
  await taoBe(page, lop, BE_TEN_DAI);
  for (const b of nhom) {
    await page.goto(`/bai/${b.ma}`);
    if (b.tiengAnh) await diBaiAnh(page, b.ma, (o) => soat(`${b.ma} ${o}`));
    else for (let i = 0; i < b.baiGiang.length; i++) {
      await expect(page.getByRole("img", { name: `Bước ${i + 1} trên ${b.baiGiang.length}` })).toBeVisible();
      await soat(`${b.ma} bước ${i + 1}`);
      if (i < b.baiGiang.length - 1) await page.getByRole("button", { name: "Tiếp", exact: true }).click();
    }
  }
  // Mỗi bài, mỗi dạng lấy câu nhiều chữ nhất, soát lúc đang làm và lúc xem lời giải
  const daiNhat = new Map<string, CauHoi>();
  for (const c of CAU_KHAC) {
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
    if (daSai) await expect(page.getByText("Cùng xem cách làm")).toBeVisible();
    await soat(`${c.id}${daSai ? " lời giải" : ""}`);
  }
    });
  }
}
