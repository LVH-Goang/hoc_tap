// Tạo người quản trị đầu tiên trên Supabase CỤC BỘ của máy này, kèm mã hai lớp cho ứng dụng xác thực trên điện thoại.
//   npm run tao-quan-tri -- <ten-dang-nhap>
// Dự án thật trên mạng (chủ dự án tự chạy trên máy mình): đặt SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY cho cửa sổ lệnh đó rồi thêm --du-an-that.
// Khi đó lệnh tạo tài khoản và mã hai lớp, còn vai trò quản trị thì in ra một câu SQL để dán vào SQL Editor. Không ghi khoá vào file nào.
// Mất điện thoại: npm run tao-quan-tri -- <ten-dang-nhap> --go-ma  gỡ mọi mã cũ, rồi vào /quan-tri bấm "Chưa cài mã xác thực?" để cài lại bằng mật khẩu.
// Mật khẩu và mã QR chỉ in ra màn hình một lần, không ghi vào file nào. Tên đã có thì dừng, không đổi mật khẩu của ai.
import { spawnSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { DANG_TEN, emailTuChuGo } from "../src/luu-tru/ten-dang-nhap";
import { taoMaQR } from "../src/thanh-phan/MaQR";
import { taoMatKhau } from "../supabase/functions/_shared/tai-khoan-cap";

const dung = (chu: string): never => { console.error(chu); process.exit(1); };
const ten = (process.argv[2] ?? "").toLowerCase();
if (!DANG_TEN.test(ten)) dung("Cách dùng: npm run tao-quan-tri -- <ten-dang-nhap>\nTên gồm 3 đến 30 chữ thường không dấu hoặc số, ví dụ: chutruong");

const duAnThat = process.argv.includes("--du-an-that");
const st = duAnThat ? { stdout: "" } : spawnSync("npx supabase status -o env", { shell: true, encoding: "utf8" });
const env = Object.fromEntries([...(st.stdout ?? "").matchAll(/^([A-Z0-9_]+)="?([^"\r\n]*)"?/gm)].map((m) => [m[1], m[2]]));
if (duAnThat) Object.assign(env, { API_URL: process.env.SUPABASE_URL, ANON_KEY: process.env.SUPABASE_ANON_KEY, SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY });
if (!env.API_URL || !env.ANON_KEY || !env.SERVICE_ROLE_KEY) dung(duAnThat ? "Thiếu SUPABASE_URL, SUPABASE_ANON_KEY hoặc SUPABASE_SERVICE_ROLE_KEY trong cửa sổ lệnh này." : "Supabase trên máy chưa chạy. Mở Docker rồi chạy: npx supabase start");
if (!duAnThat && !["127.0.0.1", "localhost"].includes(new URL(env.API_URL).hostname)) dung("Từ chối: lệnh này chỉ dùng cho Supabase trên máy.");

function maTotp(biMat: string): string {
  const bit = [...biMat.replace(/=+$/, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const dem = Buffer.alloc(8); dem.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const h = createHmac("sha1", Buffer.from(bit.match(/.{8}/g)!.map((b) => parseInt(b, 2)))).update(dem).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

const khoa = { auth: { persistSession: false, autoRefreshToken: false } };
const dv = createClient(env.API_URL, env.SERVICE_ROLE_KEY, khoa), nguoi = createClient(env.API_URL, env.ANON_KEY, khoa);
const email = emailTuChuGo(ten), matKhau = taoMatKhau();

if (process.argv.includes("--go-ma")) {
  let u: { id: string } | undefined;
  for (let trang = 1; !u; trang++) {
    const r = await dv.auth.admin.listUsers({ page: trang, perPage: 1000 });
    if (r.error) dung(`Chưa đọc được danh sách tài khoản (${r.error.code}).`);
    u = r.data.users.find((x) => x.email === email);
    if (r.data.users.length < 1000) break;
  }
  if (!u) dung("Không có tài khoản tên này.");
  const ds = await dv.auth.admin.mfa.listFactors({ userId: u!.id });
  if (ds.error) dung(`Chưa đọc được các mã đang có (${ds.error.code}).`);
  if (!ds.data!.factors.length) dung("Tài khoản này chưa cài mã nào, không có gì để gỡ.");
  for (const f of ds.data!.factors) { const r = await dv.auth.admin.mfa.deleteFactor({ id: f.id, userId: u!.id }); if (r.error) dung(`Chưa gỡ được một mã (${r.error.code}). Chạy lại lệnh này.`); }
  console.log(`Đã gỡ ${ds.data!.factors.length} mã của ${ten}. Mở /quan-tri ngay, bấm "Chưa cài mã xác thực?" rồi cài lại: trước lúc đó, ai biết mật khẩu cũng cài được.`);
  process.exit(0);
}
const tao = await dv.auth.admin.createUser({ email, password: matKhau, email_confirm: true });
if (tao.error || !tao.data.user) dung(tao.error?.code === "email_exists" ? "Tên này đã có người dùng. Chọn tên khác." : `Chưa tạo được tài khoản (${tao.error?.code ?? "không rõ"}).`);
const id = tao.data.user!.id;
/** Hỏng giữa chừng thì xoá đúng tài khoản vừa tạo, không để lại quản trị thiếu lớp hai */
const huy = async (chu: string) => { await dv.auth.admin.deleteUser(id); dung(chu); };
if ((await nguoi.auth.signInWithPassword({ email, password: matKhau })).error) await huy("Chưa đăng nhập được tài khoản vừa tạo.");
const f = await nguoi.auth.mfa.enroll({ factorType: "totp", friendlyName: "Khu vườn của em", issuer: "Khu vuon" });
if (f.error) { await huy(`Chưa bật được mã hai lớp (${f.error.code}).`); process.exit(1); }
if ((await nguoi.auth.mfa.challengeAndVerify({ factorId: f.data.id, code: maTotp(f.data.totp.secret) })).error) await huy("Chưa xác nhận được mã hai lớp.");
const SQL_VAI_TRO = `insert into public.vai_tro_quan_tri (user_id, vai_tro) values ('${id}', 'quan-tri');`;
const vt = duAnThat ? { status: 0 } : spawnSync("docker", ["exec", "-i", "supabase_db_hoc_tap", "psql", "-U", "postgres", "-qAt", "-v", "ON_ERROR_STOP=1"],
  { input: SQL_VAI_TRO, encoding: "utf8" });
if (vt.status !== 0) await huy("Chưa đặt được vai trò quản trị.");

// Vẽ QR bằng nửa ô chữ: mỗi dòng chữ là hai hàng ô, viền trắng 4 ô như chuẩn
const m = taoMaQR(`otpauth://totp/KhuVuon:${ten}?secret=${f.data.totp.secret}&issuer=KhuVuon`);
if (m) {
  const toi = (y: number, x: number) => Boolean(m[y - 4]?.[x - 4]), n = m.length + 8;
  for (let y = 0; y < n; y += 2) console.log("\x1b[30;107m" + Array.from({ length: n }, (_, x) => (toi(y, x) ? (toi(y + 1, x) ? "█" : "▀") : toi(y + 1, x) ? "▄" : " ")).join("") + "\x1b[0m");
}
console.log(`
1. Mở ứng dụng xác thực trên điện thoại (Google Authenticator, Microsoft Authenticator...), quét mã trên.
   Không quét được thì nhập tay khoá: ${f.data.totp.secret}
${duAnThat ? `2. Mở trang quản lý Supabase, mục SQL Editor, dán và chạy câu này để đặt vai trò:
   ${SQL_VAI_TRO}
   Rồi vào <địa chỉ web>/quan-tri` : "2. Vào http://localhost:5173/quan-tri"}
   Tên đăng nhập: ${ten}
   Mật khẩu:      ${matKhau}
   Mã 6 chữ số:   lấy trong ứng dụng xác thực
Ghi lại ngay: mật khẩu và mã này không hiện lại lần nữa.`);
process.exit(0);
