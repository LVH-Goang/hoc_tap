// Dùng chung cho test trình duyệt và test Edge Function của chặng 1B. Chỉ dùng khoá công khai (anon) do scripts/chay-1b.mjs truyền vào.
// Mỗi test tạo email riêng, và dọn bằng chính API xoá gia đình (không dùng khoá bí mật).
import { expect, type Page } from "@playwright/test";
import { spawnSync } from "node:child_process";

export const SB = process.env.THU_SUPABASE_URL ?? "";
export const ANON = process.env.THU_ANON_KEY ?? "";
export const MAILPIT = process.env.THU_MAILPIT_URL ?? "";
export const MAT_KHAU = "mat-khau-thu-12345";
/** Khoá lưu phiên của web (xem taoDichVuSupabase) */
export const KHOA_PHIEN = "khu-vuon-xac-thuc";

export const ngauNhien = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
export const emailMoi = (ten = "thu") => `${ten}.${ngauNhien()}@thu.local`;
export const cho = (ms: number) => new Promise((r) => setTimeout(r, ms));

export interface Phien { access_token: string; refresh_token: string; user: { id: string; email: string }; expires_at?: number; expires_in?: number; token_type?: string }

/** fetch của Node thỉnh thoảng gặp ECONNRESET khi cổng Kong cục bộ đóng kết nối nhàn rỗi. Chỉ thử lại đúng lỗi đó (tối đa 2 lần) và ghi lại để báo. */
export let soLanThuLaiMang = 0;
export async function fetchTin(url: string, init?: RequestInit): Promise<Response> {
  for (let lan = 0; ; lan++) {
    try { return await fetch(url, init); } catch (e) {
      const nguyen = String((e as { cause?: { code?: string } }).cause?.code ?? e);
      if (lan >= 2 || !/ECONNRESET|UND_ERR_SOCKET/.test(nguyen)) throw e;
      soLanThuLaiMang++; console.warn(`[chung] thử lại ${lan + 1}/2 vì ${nguyen}: ${url.replace(SB, "")}`);
    }
  }
}

const tieuDeAuth = { apikey: ANON, "content-type": "application/json" };

/** Mã 6 số mới nhất gửi tới email (bỏ qua thư đã dùng). Chờ tối đa 20 giây. */
export async function docMa(email: string, daDung: Set<string> = new Set()): Promise<{ ma: string; id: string }> {
  const han = Date.now() + 20_000;
  while (Date.now() < han) {
    const r = await fetchTin(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
    const j = (await r.json()) as { messages?: { ID: string; Snippet: string; To: { Address: string }[] }[] };
    for (const m of j.messages ?? []) {
      if (daDung.has(m.ID) || !m.To.some((t) => t.Address.toLowerCase() === email.toLowerCase())) continue;
      const k = /\b(\d{6})\b/.exec(m.Snippet);
      if (k) return { ma: k[1], id: m.ID };
    }
    await cho(300);
  }
  throw new Error(`Không thấy thư mã gửi tới ${email} trong Mailpit`);
}
/** Số thư đã nhận của một email */
export async function demThu(email: string): Promise<number> {
  const j = (await (await fetchTin(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json()) as { messages?: unknown[] };
  return j.messages?.length ?? 0;
}

export async function dangKyApi(email: string, matKhau = MAT_KHAU) {
  const r = await fetchTin(`${SB}/auth/v1/signup`, { method: "POST", headers: tieuDeAuth, body: JSON.stringify({ email, password: matKhau }) });
  return { status: r.status, json: (await r.json()) as Record<string, unknown> };
}
export async function xacMinhApi(email: string, ma: string, type = "signup"): Promise<Phien> {
  const r = await fetchTin(`${SB}/auth/v1/verify`, { method: "POST", headers: tieuDeAuth, body: JSON.stringify({ email, token: ma, type }) });
  expect(r.status, "xác minh bằng mã").toBe(200);
  return (await r.json()) as Phien;
}
export async function dangNhapApi(email: string, matKhau = MAT_KHAU): Promise<Phien> {
  const r = await fetchTin(`${SB}/auth/v1/token?grant_type=password`, { method: "POST", headers: tieuDeAuth, body: JSON.stringify({ email, password: matKhau }) });
  expect(r.status, "đăng nhập bằng API").toBe(200);
  return (await r.json()) as Phien;
}
/** Đăng nhập bằng API, trả về false nếu bị từ chối (không ném lỗi) */
export async function thuDangNhapApi(email: string, matKhau: string): Promise<boolean> {
  const r = await fetchTin(`${SB}/auth/v1/token?grant_type=password`, { method: "POST", headers: tieuDeAuth, body: JSON.stringify({ email, password: matKhau }) });
  return r.status === 200;
}

/** Gọi PostgREST bằng JWT của người dùng */
export async function rest(phien: Pick<Phien, "access_token">, duong: string, init: RequestInit & { dem?: boolean } = {}) {
  const { dem, ...ra } = init;
  const r = await fetchTin(`${SB}/rest/v1/${duong}`, { ...ra, headers: { apikey: ANON, authorization: `Bearer ${phien.access_token}`, "content-type": "application/json", ...(dem ? { prefer: "count=exact", range: "0-0" } : {}), ...(ra.headers as Record<string, string> | undefined) } });
  const text = await r.text();
  let json: unknown = null; try { json = text ? JSON.parse(text) : null; } catch { /* không phải JSON */ }
  return { status: r.status, json, tong: Number(/\/(\d+)$/.exec(r.headers.get("content-range") ?? "")?.[1] ?? NaN) };
}
export const rpc = (phien: Pick<Phien, "access_token">, ten: string, goi: unknown) => rest(phien, `rpc/${ten}`, { method: "POST", body: JSON.stringify({ goi }) });
/** Số dòng của một bảng mà người dùng này thấy được */
export async function dem(phien: Pick<Phien, "access_token">, bang: string, loc = ""): Promise<number> {
  const r = await rest(phien, `${bang}?select=*${loc ? `&${loc}` : ""}`, { dem: true, method: "HEAD" });
  expect(r.status, `đếm ${bang}`).toBeLessThan(300);
  return r.tong;
}

export const uuid = () => crypto.randomUUID();
export const gioIso = (ms = Date.now()) => new Date(ms).toISOString();

/** Tạo người dùng đã xác minh email bằng API; dongY = true thì ghi luôn đồng ý. Trả về email, phiên và hàm dọn. */
export async function taoNguoiDung(opts: { dongY?: boolean; ten?: string } = {}) {
  const email = emailMoi(opts.ten);
  const k = await dangKyApi(email);
  expect(k.status, "đăng ký bằng API").toBe(200);
  const { ma, id } = await docMa(email);
  await xacMinhApi(email, ma);
  const daDung = new Set([id]); // thư xác minh đã dùng: lần đọc mã sau phải bỏ qua thư này
  const phien = await dangNhapApi(email); // phiên "vừa đăng nhập bằng mật khẩu"
  if (opts.dongY !== false) {
    const r = await rest(phien, "dong_y", { method: "POST", body: JSON.stringify({ phien_ban: "2026-12", dong_y: true }) });
    expect(r.status, "ghi đồng ý").toBe(201);
  }
  return { email, phien, daDung, don: () => donDep(email) };
}

/** Xoá gia đình bằng Edge Function (cách xoá thật). Không ném lỗi nếu tài khoản không còn. */
export async function donDep(email: string, matKhau = MAT_KHAU) {
  try {
    const r = await fetchTin(`${SB}/auth/v1/token?grant_type=password`, { method: "POST", headers: tieuDeAuth, body: JSON.stringify({ email, password: matKhau }) });
    if (r.status !== 200) return;
    const p = (await r.json()) as Phien;
    await fetchTin(`${SB}/functions/v1/xoa-gia-dinh`, { method: "POST", headers: { authorization: `Bearer ${p.access_token}`, apikey: ANON, "content-type": "application/json" }, body: JSON.stringify({ cauXacNhan: "XOA" }) });
  } catch { /* dọn không được thì thôi, email ngẫu nhiên nên không ảnh hưởng test khác */ }
}

export async function goiHam(ten: "xuat-du-lieu" | "xoa-gia-dinh", opts: { token?: string | null; origin?: string | null; body?: unknown; method?: string } = {}) {
  const h: Record<string, string> = { apikey: ANON, "content-type": "application/json" };
  if (opts.token) h.authorization = `Bearer ${opts.token}`;
  if (opts.origin) h.origin = opts.origin;
  const r = await fetchTin(`${SB}/functions/v1/${ten}`, { method: opts.method ?? "POST", headers: h, body: (opts.method ?? "POST") === "POST" ? JSON.stringify(opts.body ?? {}) : undefined });
  const text = await r.text();
  let json: unknown = null; try { json = text ? JSON.parse(text) : null; } catch { /* không phải JSON */ }
  return { status: r.status, json: json as Record<string, unknown> | null, text };
}

/** Đặt phiên vào localStorage trước khi trang chạy: như thể phụ huynh đã đăng nhập ở máy này từ trước */
export async function datPhien(page: Page, p: Phien) {
  const hetHan = p.expires_at ?? Math.floor(Date.now() / 1000) + (p.expires_in ?? 3600);
  await page.addInitScript(([khoa, gt]) => { if (!localStorage.getItem(khoa as string)) localStorage.setItem(khoa as string, gt as string); },
    [KHOA_PHIEN, JSON.stringify({ ...p, expires_at: hetHan, token_type: p.token_type ?? "bearer" })] as const);
}

/** Ghi lại mọi yêu cầu mạng của trang để kiểm tra tên miền và đường dẫn */
export function ghiYeuCau(page: Page) {
  const ds: { url: string; method: string }[] = [];
  page.on("request", (q) => ds.push({ url: q.url(), method: q.method() }));
  const goc = (u: string) => { try { return new URL(u).origin; } catch { return u.split(":")[0]; } };
  return {
    ds,
    /** Yêu cầu tới nơi khác máy chạy web (bỏ data: và blob:) */
    raNgoai: (originWeb: string) => ds.filter((q) => !/^(data|blob|about):/.test(q.url) && goc(q.url) !== originWeb),
    tenMienNgoai: (originWeb: string) => [...new Set(ds.filter((q) => !/^(data|blob|about):/.test(q.url) && goc(q.url) !== originWeb).map((q) => goc(q.url)))],
  };
}

export const ORIGIN_WEB = "http://localhost:4318";
export const ORIGIN_SB = (() => { try { return new URL(SB).origin; } catch { return SB; } })();

/** Đọc tiến độ đang lưu trong IndexedDB của web */
export const docKho = (page: Page, kho = "tienDo") => page.evaluate((kho) => new Promise<any[]>((ok, loi) => { // eslint-disable-line
  const y = indexedDB.open("khu-vuon-hoc-tap"); y.onerror = () => loi(y.error);
  y.onsuccess = () => { const g = y.result.transaction(kho).objectStore(kho).getAll(); g.onsuccess = () => { y.result.close(); ok(g.result); }; };
}), kho);
/** Có kho này không (cơ sở dữ liệu có thể chưa tạo) */
export const khoCoDuLieu = async (page: Page, kho: string) => { try { return (await docKho(page, kho)).length; } catch { return -1; } };

/** Điền email và mật khẩu ở màn hình đăng nhập */
export async function dangNhapQuaMan(page: Page, email: string, matKhau = MAT_KHAU) {
  await page.goto("/dang-nhap");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(matKhau);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
}

/** Thêm một bé học thử trên máy (màn hình bé mới của chặng 1), trả về sau khi vào vườn */
export async function taoBeThu(page: Page, lop: number, ten = "") {
  await page.goto("/be-moi");
  await page.locator(".hang-lop label").nth(lop - 1).click();
  if (ten) await page.getByLabel(/Biệt danh/).fill(ten);
  await page.getByRole("button", { name: "Vào vườn" }).click();
  await page.waitForURL(/\/vuon/);
}

/**
 * Mở một màn hình như người dùng đi tới từ trong web: tải trang gốc rồi đổi địa chỉ và đợi tiêu đề hiện ra.
 * Không tải thẳng `/man-hinh` vì BUG đã biết: tải lại ở một màn hình phụ huynh bị đưa về trang chủ (xem test "tải lại trang" riêng).
 * Hàm này thử lại đổi địa chỉ cho tới khi dịch vụ tài khoản nạp xong, để các test khác không phụ thuộc lỗi đó.
 */
export async function moMan(page: Page, duong: string, tieuDe: string | RegExp, exact = false) {
  await page.goto("about:blank");
  await page.goto("/");
  await expect(page.locator("main h1").first()).toBeVisible();
  const tieu = page.getByRole("heading", { name: tieuDe, exact, level: 1 });
  await expect(async () => {
    await page.evaluate((h) => { history.pushState(null, "", h); dispatchEvent(new PopStateEvent("popstate")); }, duong);
    await expect(tieu.or(tieuDeCong(page))).toBeVisible({ timeout: 700 });
  }).toPass({ timeout: 15_000 });
  if (await dangODauCong(page)) await moCong(page);
  await expect(tieu).toBeVisible();
}
const tieuDeCong = (page: Page) => page.getByRole("heading", { name: "Dành cho phụ huynh", level: 1 });
/**
 * Màn Tài khoản và Hồ sơ bé nay nằm sau cổng PIN. Gọi ngay sau khi đổi địa chỉ hay tải lại ở hai màn đó:
 * đợi cổng hoặc chính màn đó hiện ra, gặp cổng thì qua như phụ huynh (máy chưa có PIN thì đặt).
 */
export async function quaCong(page: Page, han = 20_000) {
  await expect(page.getByRole("heading", { name: /^(Dành cho phụ huynh|Tài khoản|Hồ sơ của các bé|Thêm bé|Chuyển tiến độ học thử vào tài khoản\?)$/, level: 1 })).toBeVisible({ timeout: han });
  if (await dangODauCong(page)) await moCong(page);
}

// ---------------------------------------------------------------- Làm bài thật qua giao diện (dùng lại cách điền đáp án của test chặng 1)
import { NGUON } from "../src/luyen-tap/nguon";
import { dangODauCong, dienTraLoi, loiKhen, moCong } from "../e2e/chung";

export const docCaiDat = (page: Page, khoa: string) => page.evaluate((khoa) => new Promise<string | undefined>((ok, loi) => {
  const y = indexedDB.open("khu-vuon-hoc-tap"); y.onerror = () => loi(y.error);
  y.onsuccess = () => { const g = y.result.transaction("caiDat").objectStore("caiDat").get(khoa); g.onsuccess = () => { y.result.close(); ok(g.result); }; };
}), khoa);

/** Câu đang hiện trên màn hình, dựng lại từ lượt đang lưu */
export async function cauDangLam(page: Page) {
  let l: any; // eslint-disable-line
  await expect.poll(async () => { const beId = await docCaiDat(page, "beDangHoc"); l = (await docKho(page)).find((t) => t.beId === beId)?.luot; return !!l; }).toBe(true);
  const c = l.cau[l.viTri];
  return NGUON[c.maBai].sinhDe(l.hatTuongTu ?? c.hat, c.mucDo, c.mau);
}

/** Làm trọn một lượt 10 câu của bài `ma` bằng giao diện, trả lời đúng hết. Không cần mạng. Trả về sau khi thấy màn hình kết quả. */
export async function lamMotLuot(page: Page, ma: string, soCau = 10) {
  await page.goto(`/bai/${ma}/lam`);
  for (let i = 0; i < soCau; i++) {
    await expect(page.getByRole("img", { name: `Câu ${i + 1} trên ${soCau}` })).toBeVisible();
    const c = await cauDangLam(page);
    await dienTraLoi(page, c, true);
    await page.getByRole("button", { name: "Trả lời" }).click();
    await expect(page.getByText(loiKhen(c))).toBeVisible();
    await page.waitForTimeout(400);
    await page.getByRole("button", { name: i === soCau - 1 ? "Xem kết quả" : "Câu tiếp" }).click();
  }
  await expect(page.getByRole("heading", { name: /Đúng \d+ trên 10 câu/ })).toBeVisible();
}
/** Số dòng trong kho trên máy (traLoi hoặc luotHoc), và số dòng chưa gửi */
export async function demKho(page: Page, kho: "traLoi" | "luotHoc") {
  const ds = await docKho(page, kho);
  return { tong: ds.length, chuaGui: ds.filter((x) => x.daGui !== true).length };
}
/** Bé đầu tiên trên máy (id) */
export const beDangHoc = (page: Page) => docCaiDat(page, "beDangHoc");

// ---------------------------------------------------------------- Dữ liệu mẫu qua API và kiểm tra thẳng cơ sở dữ liệu
/** Tạo một bé có vài câu trả lời, trả về mã bé */
export async function taoBeCoDuLieu(p: { access_token: string }, ten: string, soCau = 3, lop = 3) {
  const beId = uuid(), luotId = uuid();
  expect((await rest(p, "be", { method: "POST", body: JSON.stringify({ id: beId, biet_danh: ten, con_vat: "meo", lop }) })).status).toBe(201);
  const luc = gioIso(Date.now() - 3600_000), ngay = luc.slice(0, 10);
  const kq = await rpc(p, "dong_bo_hoc_tap", {
    beId, mayId: uuid(),
    luotHoc: [{ id: luotId, maBai: "T3-01", batDau: luc, ketThuc: gioIso(Date.now() - 3000_000), soCau, soDung: soCau }],
    traLoi: Array.from({ length: soCau }, (_, i) => ({ id: uuid(), luotId, maBai: "T3-01", mau: "m1", mucDo: 1, hatGiong: i + 1, dapAnBe: "5", dung: true, lanThu: 1, tuongTu: false, luc, ngay, giay: 4 })),
  });
  expect(kq.json).toMatchObject({ ok: true, daNhan: 1 + soCau });
  return beId;
}


/** Chạy một câu SQL đọc trên cơ sở dữ liệu cục bộ qua docker (chỉ để xác nhận dữ liệu đã mất thật ở máy chủ). Trả về dòng đầu, cột đầu. */
export function sqlDb(sql: string): string {
  const kq = spawnSync("docker", ["exec", "-i", "supabase_db_hoc_tap", "psql", "-U", "postgres", "-d", "postgres", "-At", "-c", sql], { encoding: "utf8" });
  if (kq.status !== 0) throw new Error(`docker exec psql lỗi: ${kq.stderr}`);
  return kq.stdout.trim().split(/\r?\n/)[0] ?? "";
}

/** Đăng nhập bằng màn hình đăng nhập (đi từ trang gốc), điền email và mật khẩu rồi bấm Đăng nhập */
export async function dangNhapUI(page: Page, email: string, matKhau = MAT_KHAU) {
  await moMan(page, "/dang-nhap", "Phụ huynh đăng nhập");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(matKhau);
  await page.getByRole("button", { name: "Đăng nhập" }).click();
}
