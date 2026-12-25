// Sao lưu cơ sở dữ liệu ra một file, rồi khôi phục thử vào một cơ sở dữ liệu tạm và đếm lại từng bảng. Không khớp thì bỏ file và báo lỗi.
//   npm run sao-luu                     sao lưu Supabase trên máy này
//   npm run sao-luu -- --hang-ngay      hẹn Windows tự chạy lúc 20 giờ mỗi ngày (máy tắt giờ đó thì chạy khi mở lại)
//   npm run sao-luu -- --bo-hang-ngay   bỏ hẹn
// Bản lưu bỏ các phiên đăng nhập, nhưng còn mật khẩu đã băm và khoá của mã xác thực: giữ như giữ chìa khoá.
// Dự án thật: đặt SUPABASE_DB_URL cho cửa sổ lệnh rồi thêm --du-an-that. Đường dẫn có mật khẩu nên không in ra và không ghi vào file nào.
// File cất ở ban-luu/ (git bỏ qua), giữ 14 bản mới nhất. Muốn cất ổ khác thì đặt SAO_LUU_THU_MUC. File có dữ liệu của bé: không gửi cho ai.
import { spawn, spawnSync } from "node:child_process";
import { createReadStream, createWriteStream } from "node:fs";
import { appendFile, mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { pipeline } from "node:stream/promises";

const GOC = resolve(dirname(fileURLToPath(import.meta.url)), ".."), HOP = "supabase_db_hoc_tap", DB_THU = `thu_ban_luu_${process.pid}`, GIU = 14, TEN_HEN = "Khu vuon - sao luu";
const THAM_THU_MUC = "--thu-muc=", noi = resolve(process.argv.find((x) => x.startsWith(THAM_THU_MUC))?.slice(THAM_THU_MUC.length) || process.env.SAO_LUU_THU_MUC || join(GOC, "ban-luu"));
const co = (x) => process.argv.includes(x), that = co("--du-an-that");
const dau = that ? "that" : "may-nay";

async function ghiSo(chu) {
  console.log(chu);
  await mkdir(noi, { recursive: true });
  await appendFile(join(noi, "nhat-ky.txt"), `${new Date().toLocaleString("sv")}  ${chu}\n`, "utf8");
}
class Hong extends Error {}

if (co("--hang-ngay") || co("--bo-hang-ngay")) {
  if (process.platform !== "win32") { console.error("Lệnh hẹn giờ này chỉ dùng cho Windows."); process.exit(1); }
  if (that) { console.error("Hẹn giờ chỉ dùng cho dữ liệu trên máy này. Dự án thật: tự chạy npm run sao-luu -- --du-an-that, hoặc bật sao lưu của Supabase."); process.exit(1); }
  const q = (s) => `'${s.replaceAll("'", "''")}'`;
  const lenh = co("--bo-hang-ngay") ? `Unregister-ScheduledTask -TaskName ${q(TEN_HEN)} -Confirm:$false`
    : `$a = New-ScheduledTaskAction -Execute ${q(process.execPath)} -Argument ${q(`"${join(GOC, "scripts", "sao-luu.mjs")}" "${THAM_THU_MUC}${noi}"`)} -WorkingDirectory ${q(GOC)}; $t = New-ScheduledTaskTrigger -Daily -At 20:00; $s = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries; Register-ScheduledTask -TaskName ${q(TEN_HEN)} -Action $a -Trigger $t -Settings $s -Force | Out-Null`;
  const r = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", `$ErrorActionPreference = 'Stop'; ${lenh}`], { encoding: "utf8" });
  if (r.status !== 0) { console.error(`Chưa ${co("--bo-hang-ngay") ? "bỏ" : "đặt"} được lịch hẹn.\n${r.stderr.trim()}`); process.exit(1); }
  console.log(co("--bo-hang-ngay") ? "Đã bỏ lịch sao lưu hằng ngày." : `Đã hẹn sao lưu lúc 20 giờ mỗi ngày. Docker phải đang mở thì mới chạy được; kết quả từng lần ở ${join(noi, "nhat-ky.txt")}`);
  process.exit(0);
}

/** Chạy trong hộp cơ sở dữ liệu. Địa chỉ dự án thật đi qua biến môi trường, không nằm trong tham số lệnh. */
const thamSo = (nguonThat, sh) => ["exec", "-i", ...(nguonThat ? ["-e", "NGUON"] : []), HOP, "sh", "-c", sh];
const moiTruong = { ...process.env, NGUON: process.env.SUPABASE_DB_URL ?? "" };
/** Lỗi của dự án thật không in nguyên văn: libpq có thể nhắc lại một mẩu mật khẩu trong câu lỗi */
const sach = (s) => that ? "Lệnh với dự án thật bị lỗi. Kiểm tra mạng, SUPABASE_DB_URL (mật khẩu có ký tự lạ thì phải mã hoá kiểu %40) và phiên bản Postgres." : s.replace(/postgres(?:ql)?:\/\/\S+/g, "<địa chỉ>").trim().split("\n").slice(0, 5).join("\n");
function chay(sh, { nguonThat = false, vao } = {}) {
  const r = spawnSync("docker", thamSo(nguonThat, sh), { input: vao, encoding: "utf8", env: moiTruong, maxBuffer: 1 << 26 });
  if (r.error) throw new Hong("Không chạy được Docker. Mở Docker Desktop rồi thử lại.");
  if (r.status !== 0) throw new Hong(sach(r.stderr || `mã ${r.status}`));
  return r.stdout;
}
/** Phiên và mã dùng một lần: để trong file thì ai cầm file cũng vào được như người đang đăng nhập. Khôi phục xong mọi người đăng nhập lại. */
const BO_DU_LIEU = ["sessions", "refresh_tokens", "mfa_amr_claims", "one_time_tokens", "flow_state", "mfa_challenges", "webauthn_challenges", "oauth_client_states"].map((b) => `--exclude-table-data=auth.${b}`).join(" ");
const SQL_DEM = `select format('select %L, count(*) from %I.%I;', schemaname || '.' || tablename, schemaname, tablename) from pg_tables where schemaname = 'public' or (schemaname, tablename) in (('auth', 'users'), ('auth', 'mfa_factors')) order by 1 \\gexec`;
const dem = (kn, nguonThat) => Object.fromEntries(chay(`psql ${kn} -X -v ON_ERROR_STOP=1 -qAt -F ' '`, { nguonThat, vao: SQL_DEM }).trim().split(/\r?\n/).map((d) => { const [b, n] = d.split(" "); return [b, Number(n)]; }));

const tenTep = `khu-vuon-${dau}-${new Date().toLocaleString("sv").replace(/[-:]/g, "").replace(" ", "-")}.dump`, tam = join(noi, `${tenTep}.dang-ghi`);
try {
  if (that && !process.env.SUPABASE_DB_URL) throw new Hong("Thiếu SUPABASE_DB_URL trong cửa sổ lệnh này.");
  await mkdir(noi, { recursive: true });
  const kn = that ? '"$NGUON"' : "-U postgres -d postgres";
  const truoc = dem(kn, that);
  const p = spawn("docker", thamSo(that, `pg_dump ${kn} -Fc --schema=public --schema=auth ${BO_DU_LIEU}`), { env: moiTruong, stdio: ["ignore", "pipe", "pipe"] });
  let loi = ""; p.stderr.on("data", (d) => { loi += d; });
  const [, ma] = await Promise.all([pipeline(p.stdout, createWriteStream(tam)), new Promise((x) => p.on("close", x))]);
  if (ma !== 0) throw new Hong(sach(loi));
  const sau = dem(kn, that);

  // Khôi phục thử. Chủ của bảng và quyền đi theo Supabase nên không cần ở bản thử.
  chay(`dropdb -U postgres --if-exists ${DB_THU} && createdb -U postgres -T template0 ${DB_THU} && psql -U postgres -d ${DB_THU} -qc 'drop schema public; create schema extensions; create extension if not exists pgcrypto with schema extensions; create extension if not exists "uuid-ossp" with schema extensions;'`);
  const r = spawn("docker", thamSo(false, `pg_restore -U postgres -d ${DB_THU} --no-owner --no-privileges --exit-on-error`), { stdio: ["pipe", "ignore", "pipe"] });
  let loiR = ""; r.stderr.on("data", (d) => { loiR += d; });
  const [, maR] = await Promise.all([pipeline(createReadStream(tam), r.stdin).catch(() => {}), new Promise((x) => r.on("close", x))]);
  if (maR !== 0) throw new Hong(`Bản sao lưu không khôi phục được: ${sach(loiR)}`);
  const thu = dem(`-U postgres -d ${DB_THU}`, false);
  // Trong lúc sao lưu có thể có người học: số dòng phải nằm giữa lần đếm trước và lần đếm sau
  const lech = Object.keys({ ...truoc, ...thu }).filter((b) => !(b in thu) || !(b in truoc) || thu[b] < Math.min(truoc[b], sau[b]) || thu[b] > Math.max(truoc[b], sau[b]));
  if (lech.length) throw new Hong(`Bản sao lưu thiếu dữ liệu ở: ${lech.join(", ")}`);

  await rename(tam, join(noi, tenTep));
  const cu = (await readdir(noi)).filter((t) => t.startsWith(`khu-vuon-${dau}-`) && t.endsWith(".dump")).sort().slice(0, -GIU);
  for (const t of cu) await rm(join(noi, t));
  const kb = Math.ceil((await stat(join(noi, tenTep))).size / 1024);
  await ghiSo(`XONG  ${tenTep}  ${kb} KB, ${Object.keys(thu).length} bảng, ${thu["auth.users"]} tài khoản, ${thu["public.be"]} bé, ${thu["public.tra_loi"]} câu trả lời. Đã khôi phục thử, đủ dữ liệu.`);
} catch (e) {
  await rm(tam, { force: true });
  await ghiSo(`HỎNG  ${e instanceof Hong ? e.message : sach(String(e?.message ?? e))}`);
  process.exitCode = 1;
} finally {
  spawnSync("docker", ["exec", HOP, "dropdb", "-U", "postgres", "--if-exists", DB_THU]);
}
