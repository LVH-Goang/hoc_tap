// Tìm khoá bí mật lọt vào nơi công khai. Chỉ in TÊN file và loại phát hiện, không bao giờ in giá trị. Thoát mã 1 nếu thấy.
// Dùng: node scripts/tim-khoa-bi-mat.mjs [thư-mục-gốc]   (mặc định là thư mục dự án; tham số dùng để thử với thư mục giả)
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const goc = resolve(process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), ".."));
const THU_MUC = ["dist", "dist-1b", "src", "public", "supabase/functions"];
const FILE_LE = ["index.html", "README.md", "CLAUDE.md", "TAI_LIEU_WEB_HOC_TAP.md", "KE_HOACH_DEM.md", ".env.example"];
const DUOI = /\.(js|mjs|cjs|ts|tsx|jsx|json|html|css|md|map|txt|svg|webmanifest|toml|env|example|sql|yml|yaml)$/i;
const BO_QUA = new Set(["node_modules", ".git", "anh-chup"]);

function* duyet(duong) {
  if (!existsSync(duong)) return;
  const st = statSync(duong);
  if (st.isFile()) { yield duong; return; }
  for (const t of readdirSync(duong)) { if (!BO_QUA.has(t)) yield* duyet(join(duong, t)); }
}
function giaiMa(phan) { try { return JSON.parse(Buffer.from(phan.replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")); } catch { return null; } }

const tim = []; // { file, loai }
const danhSach = new Set();
for (const m of THU_MUC) for (const f of duyet(join(goc, m))) danhSach.add(f);
for (const f of FILE_LE) if (existsSync(join(goc, f))) danhSach.add(join(goc, f));
for (const f of readdirSync(goc)) if (/^HUONG_DAN.*\.md$/i.test(f) || /^\.env/.test(f) && f !== ".env.example") danhSach.add(join(goc, f));

for (const f of danhSach) {
  if (!DUOI.test(f) && !/\.env/.test(f)) continue;
  if (statSync(f).size > 20_000_000) continue;
  const nd = readFileSync(f, "utf8");
  const ten = relative(goc, f).replace(/\\/g, "/");
  const them = (loai) => { if (!tim.some((x) => x.file === ten && x.loai === loai)) tim.push({ file: ten, loai }); };
  // Mã nguồn của Edge Function được phép nhắc tên biến môi trường; chỉ báo khi có giá trị thật
  if (/sb_secret_[A-Za-z0-9_\-]{8,}/.test(nd)) them("khoá sb_secret_ có giá trị");
  for (const m of nd.matchAll(/eyJ[A-Za-z0-9_-]{8,}\.([A-Za-z0-9_-]{8,})\.[A-Za-z0-9_-]{8,}/g)) {
    const p = giaiMa(m[1]);
    if (p && typeof p === "object" && p.role === "service_role") them("JWT có role=service_role");
  }
  const congKhai = /^(dist|dist-1b|src|public)\//.test(ten) || ten === "index.html";
  if (congKhai && /service_role/i.test(nd)) them("chữ service_role trong nơi công khai");
  if (/SERVICE_ROLE_KEY\s*[=:]\s*["']?[A-Za-z0-9._\-]{20,}/.test(nd)) them("SERVICE_ROLE_KEY gán giá trị");
}

if (tim.length) {
  console.error(`PHÁT HIỆN ${tim.length} chỗ nghi lộ khoá bí mật (không in giá trị):`);
  for (const t of tim) console.error(` - ${t.file}: ${t.loai}`);
  process.exit(1);
}
console.log(`Không thấy khoá bí mật trong ${danhSach.size} file (thư mục ${THU_MUC.join(", ")}, index.html, các file .md).`);
