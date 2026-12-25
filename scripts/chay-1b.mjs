// Chạy test trình duyệt của chặng 1B (bản CÓ backend).
// 1. Lấy khoá thử CỤC BỘ từ `supabase status -o env` (không ghi ra file, không in ra màn hình).
// 2. Build web vào dist-1b, chỉ với địa chỉ API và khoá công khai (anon). Khoá bí mật không bao giờ đi vào bản build.
// 3. Bảo đảm Edge Functions đang chạy (nếu chưa thì tự bật bằng `supabase functions serve`, tắt khi xong) với
//    TEN_MIEN_CHO_PHEP gồm cả địa chỉ web thử (http://localhost:4318).
// 4. Chạy `playwright test -c playwright.1b.config.ts`, truyền địa chỉ Supabase, khoá công khai và Mailpit cho test qua biến môi trường.
// BAN_GOI=1: build có VITE_BAT_THANH_TOAN=1, bật hàm với tài khoản nhận tiền và khoá THỬ, chỉ chạy mua-goi.spec.ts.
// Biến tuỳ chọn: BO_QUA_BUILD=1 (dùng lại dist-1b đã build). Tham số thêm được chuyển cho Playwright (ví dụ tên file test).
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const require = createRequire(import.meta.url);
const BAN_GOI = process.env.BAN_GOI === "1", KHOA_BAO = randomBytes(24).toString("hex");
const loi = (m) => { console.error(`\nKHÔNG CHẠY ĐƯỢC: ${m}`); process.exit(2); };

// ---- 1. Khoá thử cục bộ
const st = spawnSync("npx supabase status -o env", { shell: true, encoding: "utf8" });
if (st.status !== 0) loi("`npx supabase status` thất bại. Supabase cục bộ đang chạy chưa (npx supabase start, cần Docker)?\n" + (st.stderr ?? "").slice(0, 400));
const env = Object.fromEntries(st.stdout.split(/\r?\n/).filter((l) => l.includes("=")).map((l) => { const i = l.indexOf("="); return [l.slice(0, i), l.slice(i + 1).replace(/^"|"$/g, "")]; }));
const URL_API = env.API_URL, ANON = env.ANON_KEY, MAILPIT = env.MAILPIT_URL ?? env.INBUCKET_URL;
if (!URL_API || !ANON) loi("Thiếu API_URL hoặc ANON_KEY trong `supabase status -o env`.");
if (!MAILPIT) loi("Không thấy địa chỉ Mailpit trong `supabase status`.");
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(URL_API)) loi(`API_URL không phải máy này (${URL_API}). Test chỉ được chạy với Supabase cục bộ.`);
try { const r = await fetch(`${URL_API}/auth/v1/health`, { headers: { apikey: ANON } }); if (!r.ok) loi(`Auth chưa sẵn sàng (HTTP ${r.status}).`); } catch { loi("Không nối được tới Supabase cục bộ."); }

// ---- 2. Build vào dist-1b
if (process.env.BO_QUA_BUILD !== "1") {
  const vite = join(dirname(require.resolve("vite")), "..", "..", "bin", "vite.js");
  console.log("Build bản 1B vào dist-1b ...");
  const b = spawnSync(process.execPath, [vite, "build", "--outDir", "dist-1b", "--emptyOutDir"], {
    stdio: "inherit", env: { ...process.env, VITE_SUPABASE_URL: URL_API, VITE_SUPABASE_ANON_KEY: ANON, VITE_BAT_THANH_TOAN: BAN_GOI ? "1" : "", VITE_DANG_KY_EMAIL: "1" /* máy này có hộp thư thử nên thử được cả hai cách đăng ký */ },
  });
  if (b.status !== 0) loi("Build dist-1b thất bại.");
}

// Hàm noi-dung-tra-phi cần goi.json. Build bán gói tự tạo; bản thường hoặc dùng lại bản cũ thì tạo ở đây.
if (!BAN_GOI && spawnSync("npm run tao-noi-dung-tra-phi", { shell: true, stdio: "ignore" }).status !== 0) loi("Không tạo được goi.json.");

// ---- 3. Edge Functions
const dangChay = async () => { try { const r = await fetch(`${URL_API}/functions/v1/xuat-du-lieu`, { method: "POST", headers: { apikey: ANON, "content-type": "application/json", origin: "http://localhost:4318" }, body: "{}" }); const t = await r.text(); return !/not found|NOT_FOUND/i.test(t) && r.status !== 404 && r.status !== 403 && r.status < 500; /* 403 = hàm đang chạy nhưng không cho Origin của test (4318); 5xx = container hàm đã tắt */ } catch { return false; } };
let tienTrinhHam = null, thuMucTam = null;
if (BAN_GOI && await dangChay()) loi("Edge Functions đang chạy sẵn. Tắt trước (docker stop supabase_edge_runtime_hoc_tap), vì cần khoá thử của lần chạy này.");
if (!(await dangChay())) {
  thuMucTam = mkdtempSync(join(tmpdir(), "ham-1b-"));
  const tep = join(thuMucTam, "ham.env");
  writeFileSync(tep, "TEN_MIEN_CHO_PHEP=http://localhost:5173,http://localhost:4317,http://localhost:4318\n" + (BAN_GOI ? `CHU_KY_THONG_BAO_THANH_TOAN=${KHOA_BAO}\nMA_NGAN_HANG_NHAN=970422\nSO_TAI_KHOAN_NHAN=0123456789\nTEN_CHU_TAI_KHOAN_NHAN=TAI KHOAN THU\n` : ""));
  console.log("Bật Edge Functions (supabase functions serve) ...");
  tienTrinhHam = spawn(`npx supabase functions serve --env-file "${tep}"`, { shell: true, stdio: "ignore" });
  const han = Date.now() + 90_000;
  while (Date.now() < han && !(await dangChay())) await new Promise((r) => setTimeout(r, 1000));
  if (!(await dangChay())) { tat(); loi("Edge Functions không lên sau 90 giây."); }
} else console.log("Edge Functions đã chạy sẵn và cho phép Origin http://localhost:4318, dùng lại.");
function tat() {
  if (tienTrinhHam?.pid) spawnSync(`taskkill /PID ${tienTrinhHam.pid} /T /F`, { shell: true, stdio: "ignore" }); // chỉ tiến trình do script này bật
  if (thuMucTam) rmSync(thuMucTam, { recursive: true, force: true });
}

// ---- 4. Playwright
const cli = require.resolve("@playwright/test/cli");
const kq = spawnSync(process.execPath, [cli, "test", "-c", "playwright.1b.config.ts", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: "0", THU_SUPABASE_URL: URL_API, THU_ANON_KEY: ANON, THU_MAILPIT_URL: MAILPIT, THU_JWT_SECRET: env.JWT_SECRET ?? "", THU_KHOA_BAO: BAN_GOI ? KHOA_BAO : "" },
});
tat();
process.exit(kq.status ?? 1);
