// Chạy thử thật các Edge Function chặng 6 trên Supabase CỤC BỘ với cổng thanh toán GIẢ LẬP (kịch bản này đóng vai cổng).
//   node scripts/thu-edge-chang-6.mjs
// 1. Lấy khoá thử từ `supabase status -o env`: chỉ giữ trong bộ nhớ, không ghi ra file, không in ra.
// 2. Bật `supabase functions serve` với một khoá chữ ký NGẪU NHIÊN dùng một lần. CLI chỉ nhận khoá này qua --env-file nên
//    nó nằm trong một file tạm ngoài dự án, xoá ngay khi hàm đã lên. Đây không phải khoá của Supabase hay của cổng thật.
// 3. Tạo bốn tài khoản thử @thu-edge.invalid, chạy từng ca, xoá tài khoản và khoản tiền thử, tắt đúng tiến trình đã bật.
// Dòng nhật ký quản trị của lần thử ở lại vì bảng đó chỉ cho thêm; `npx supabase db reset` thì sạch.
// Không chạy cùng lúc với db reset, test db hay e2e có backend. Thoát mã 1 nếu có ca hỏng, 2 nếu không chạy được.
import { spawn, spawnSync } from "node:child_process";
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const dung = (m) => { throw new Error(m); };
const TEN_MIEN = "http://localhost:4317", TEN_MIEN_LA = "https://trang-la.invalid";
const THANG = "00000000-0000-4000-8000-0000000000a2", MIEN_PHI = "00000000-0000-4000-8000-0000000000a1";
const DOT = randomBytes(4).toString("hex");
const KHOA_KY = randomBytes(32).toString("hex");
const batDau = Date.now();

// ------------------------------------------------------------------ Kết quả từng ca
let dat = 0; const hong = [];
/** chiTiet chỉ gồm mã trạng thái và mã kết quả, không có khoá, email hay token */
function ca(ten, dieuKien, chiTiet = "") {
  if (dieuKien) { dat++; console.log(`  đạt   ${ten}`); } else { hong.push(ten); console.log(`  HỎNG  ${ten}${chiTiet ? ` (${chiTiet})` : ""}`); }
}

// ------------------------------------------------------------------ Chỉ máy này
const laMayNay = (u) => { try { return ["127.0.0.1", "localhost"].includes(new URL(u).hostname); } catch { return false; } };
const docker = (...t) => spawnSync("docker", t, { encoding: "utf8" });
let env, HOP_DB, HOP_HAM;
function docMoiTruong() {
  const noi = process.env.DOCKER_HOST || docker("context", "inspect", "--format", "{{.Endpoints.docker.Host}}").stdout?.trim() || "";
  if (!/^(npipe|unix):\/\//.test(noi) && !/^tcp:\/\/(localhost|127\.0\.0\.1)[:/]/.test(noi)) dung("Docker đang trỏ ra ngoài máy này hoặc chưa chạy.");
  const st = spawnSync("npx supabase status -o env", { shell: true, encoding: "utf8" });
  if (st.status !== 0) dung("`npx supabase status` thất bại. Supabase cục bộ đang chạy chưa (npx supabase start)?");
  env = Object.fromEntries([...st.stdout.matchAll(/^([A-Z0-9_]+)="?([^"\r\n]*)"?/gm)].map((m) => [m[1], m[2]]));
  if (!env.API_URL || !env.ANON_KEY || !env.SERVICE_ROLE_KEY) dung("Thiếu API_URL, ANON_KEY hoặc SERVICE_ROLE_KEY trong `supabase status`.");
  if (!laMayNay(env.API_URL)) dung("TỪ CHỐI: API_URL không phải địa chỉ máy này.");
  const duAn = readFileSync(new URL("../supabase/config.jsonc", import.meta.url), "utf8").match(/^\s*"project_id"\s*:\s*"([A-Za-z0-9_-]+)"/m)?.[1];
  if (!duAn) dung("Không đọc được project_id trong supabase/config.jsonc.");
  HOP_DB = `supabase_db_${duAn}`; HOP_HAM = `supabase_edge_runtime_${duAn}`;
}
/** Chạy SQL bằng quyền chủ cơ sở dữ liệu cục bộ. Chỉ dùng để dựng vai trò, đối chiếu và dọn. */
function sql(cau) {
  const r = spawnSync("docker", ["exec", "-i", HOP_DB, "psql", "-U", "postgres", "-d", "postgres", "-qAtX", "-v", "ON_ERROR_STOP=1"], { input: cau, encoding: "utf8" });
  if (r.status !== 0) dung(`SQL hỏng: ${(r.stderr ?? "").trim().slice(0, 200)}`);
  return r.stdout.trim();
}

// ------------------------------------------------------------------ Bật và tắt functions serve
let tienTrinh = null, thuMucTam = null, idHopHam = "";
const idDangChay = () => { const r = docker("inspect", "--format", "{{.State.Running}} {{.Id}}", HOP_HAM); const [chay, id] = (r.stdout ?? "").trim().split(" "); return r.status === 0 && chay === "true" ? id : ""; };
const xoaTam = () => { if (thuMucTam) { rmSync(thuMucTam, { recursive: true, force: true }); thuMucTam = null; } };
const TEP_GOI = new URL("../supabase/functions/noi-dung-tra-phi/goi.json", import.meta.url);
async function batHam() {
  if (spawnSync("npm run tao-noi-dung-tra-phi", { shell: true, stdio: "ignore" }).status !== 0) dung("Không tạo được goi.json (npm run tao-noi-dung-tra-phi).");
  if (idDangChay()) dung("Edge Functions đang được bật bởi tiến trình khác. Tắt nó rồi chạy lại (kịch bản cần khoá chữ ký thử của riêng mình).");
  thuMucTam = mkdtempSync(join(tmpdir(), "thu-edge-"));
  const tep = join(thuMucTam, "ham.env");
  writeFileSync(tep, `TEN_MIEN_CHO_PHEP=${TEN_MIEN}\nCHU_KY_THONG_BAO_THANH_TOAN=${KHOA_KY}\nMA_NGAN_HANG_NHAN=970422\nSO_TAI_KHOAN_NHAN=0123456789\nTEN_CHU_TAI_KHOAN_NHAN=TAI KHOAN THU\n`, { mode: 0o600 });
  tienTrinh = spawn(`npx supabase functions serve --env-file "${tep}"`, { shell: true, stdio: "ignore", detached: process.platform !== "win32" });
  const han = Date.now() + 180_000; // máy ít RAM có thể mất hơn một phút
  for (;;) {
    if (Date.now() > han) dung("Edge Functions không lên sau 180 giây.");
    if (tienTrinh.exitCode !== null) dung(`supabase functions serve tự thoát (mã ${tienTrinh.exitCode}).`);
    // Thân rỗng: hàm trả 400 DU_LIEU_SAI nghĩa là đã lên và đã có khoá chữ ký (thiếu khoá thì trả 500)
    const r = await goi("thong-bao-thanh-toan", {}, { origin: null }).catch(() => null);
    if (r?.ma === 400 && r.than?.ma === "DU_LIEU_SAI") break;
    await new Promise((x) => setTimeout(x, 700));
  }
  idHopHam = idDangChay();
  xoaTam();
  // `functions serve` nạp lại cổng API (Kong) nên vài giây đầu yêu cầu có thể bị đứt: chờ Auth trả lời đều rồi làm nóng các hàm còn lại
  for (let deu = 0; deu < 4;) {
    if (Date.now() > han) dung("Auth không trả lời ổn định.");
    const on = await fetch(`${env.API_URL}/auth/v1/health`, { headers: { apikey: env.ANON_KEY }, signal: AbortSignal.timeout(5000) }).then((x) => x.ok).catch(() => false);
    deu = on ? deu + 1 : 0;
    await new Promise((x) => setTimeout(x, 700));
  }
  await Promise.all(["tao-don-hang", "quan-tri-cap-goi", "quan-tri-tai-khoan", "dang-ky", "quen-mat-khau", "xuat-du-lieu", "noi-dung-tra-phi"].map((h) => goi(h, {}).catch(() => null)));
}
function tatHam() {
  if (tienTrinh?.pid && tienTrinh.exitCode === null) {
    if (process.platform === "win32") spawnSync("taskkill", ["/PID", String(tienTrinh.pid), "/T", "/F"], { stdio: "ignore" });
    else { try { process.kill(-tienTrinh.pid, "SIGTERM"); } catch { /* đã thoát */ } }
  }
  // Tiến trình bị tắt đột ngột có thể để lại container của nó: chỉ dừng đúng container do lần chạy này tạo ra
  if (tienTrinh && !idHopHam) idHopHam = idDangChay();
  if (idHopHam && idDangChay() === idHopHam) docker("stop", "-t", "2", idHopHam);
  xoaTam();
}

// ------------------------------------------------------------------ Gọi hàm
/** origin null: không gửi tiêu đề Origin (cổng thanh toán, máy chủ) */
async function goi(ham, than, { token, origin = TEN_MIEN, method = "POST", tho, them } = {}) {
  const h = { apikey: env.ANON_KEY, "content-type": "application/json", ...them };
  if (token) h.authorization = `Bearer ${token}`;
  if (origin) h.origin = origin;
  const r = await fetch(`${env.API_URL}/functions/v1/${ham}`, { method, headers: h, body: method === "POST" ? (tho ?? JSON.stringify(than)) : undefined, signal: AbortSignal.timeout(45_000) });
  const chu = await r.text();
  let kq = null; try { kq = JSON.parse(chu); } catch { /* không phải JSON */ }
  return { ma: r.status, than: kq };
}
/**
 * Mã trạng thái và tiêu đề CORS do CHÍNH hàm trả. Cổng API của bản cục bộ (Kong) có plugin cors tự ghi đè thành "*",
 * nên phải hỏi thẳng container hàm từ trong mạng Docker. Chỉ dùng cho yêu cầu không kèm token.
 */
function corsCuaHam(ham, method, origin) {
  const r = docker("exec", HOP_DB, "curl", "-s", "-m", "45", "-D", "-", "-o", "/dev/null", "-X", method, "-H", `Origin: ${origin}`, `http://${HOP_HAM}:8081/${ham}`);
  const ma = Number(r.stdout?.match(/^HTTP\/\S+ (\d+)/m)?.[1] ?? 0);
  return { ma, cors: r.stdout?.match(/^access-control-allow-origin:\s*(\S+)/im)?.[1] ?? null };
}
const ky = (maGiaoDich, maDon, soTien, khoa = KHOA_KY) => ({ maGiaoDich, maDon, soTien, chuKy: createHmac("sha256", khoa).update(`${maGiaoDich}|${maDon}|${soTien}`).digest("hex") });
const congBao = (tb) => goi("thong-bao-thanh-toan", tb, { origin: null });
const gon = (r) => `HTTP ${r.ma} ${r.than?.ma ?? r.than?.ketQua ?? ""}`;
const laLoi = (r, http, ma) => r.ma === http && r.than?.ma === ma && typeof r.than.thongBao === "string" && typeof r.than.thuLai === "boolean";

// ------------------------------------------------------------------ Tài khoản thử
const taiKhoan = [];
const GD = (n) => `THU-${DOT}-${n}`;
function maTotp(biMat) {
  const bit = [...biMat.replace(/=+$/, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const khoa = Buffer.from(bit.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const dem = Buffer.alloc(8); dem.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const h = createHmac("sha1", khoa).update(dem).digest(), o = h[19] & 15;
  return String((h.readUInt32BE(o) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
/**
 * Dự phòng khi container Auth đang chạy còn cấu hình cũ (TOTP tắt): lấy phiên thật rồi ký lại với aal2 bằng khoá JWT thử của máy này.
 * Hàm vẫn phải qua getUser như phiên thật; phần duy nhất không được thử là bước nhập mã TOTP.
 */
let totpTat = false;
function kyLaiAal2(token) {
  if (!env.JWT_SECRET) dung("Auth đang tắt TOTP và không thấy JWT_SECRET để ký phiên thử. Chạy npx supabase stop rồi start để nhận cấu hình mới.");
  const b64 = (x) => Buffer.from(JSON.stringify(x)).toString("base64url");
  const phan = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ ...JSON.parse(Buffer.from(token.split(".")[1], "base64url")), aal: "aal2" })}`;
  return `${phan}.${createHmac("sha256", env.JWT_SECRET).update(phan).digest("base64url")}`;
}
async function taoTaiKhoan(ten, vaiTro) {
  const tuyChon = { auth: { persistSession: false, autoRefreshToken: false } };
  const email = `${ten}-${DOT}@thu-edge.invalid`, password = randomBytes(12).toString("hex");
  const tao = await createClient(env.API_URL, env.SERVICE_ROLE_KEY, tuyChon).auth.admin.createUser({ email, password, email_confirm: true });
  if (tao.error) dung(`Không tạo được tài khoản thử ${ten}: ${tao.error.code ?? `${tao.error.name} ${tao.error.status ?? ""}`}`);
  const id = tao.data.user.id;
  taiKhoan.push(id);
  if (vaiTro) sql(`insert into public.vai_tro_quan_tri (user_id, vai_tro) values ('${id}', '${vaiTro}');`);
  const may = createClient(env.API_URL, env.ANON_KEY, tuyChon);
  const vao = await may.auth.signInWithPassword({ email, password });
  if (vao.error) dung(`Tài khoản thử ${ten} không đăng nhập được: ${vao.error.code}`);
  const aal1 = vao.data.session.access_token;
  let aal2 = null;
  if (vaiTro) {
    const f = await may.auth.mfa.enroll({ factorType: "totp" });
    if (f.error?.code === "mfa_totp_enroll_not_enabled") { totpTat = true; aal2 = kyLaiAal2(aal1); }
    else if (f.error) dung(`Không đăng ký được mã hai lớp: ${f.error.code}`);
    else {
      const x = await may.auth.mfa.challengeAndVerify({ factorId: f.data.id, code: maTotp(f.data.totp.secret) });
      if (x.error) dung(`Mã hai lớp không qua: ${x.error.code}`);
      aal2 = x.data.access_token;
    }
  }
  const rpc = async (hamRpc, thamSo) => {
    const kq = await fetch(`${env.API_URL}/rest/v1/rpc/${hamRpc}`, { method: "POST", headers: { apikey: env.ANON_KEY, authorization: `Bearer ${aal2 ?? aal1}`, "content-type": "application/json" }, body: JSON.stringify(thamSo) });
    return kq.json();
  };
  return { id, rpc, aal1, aal2, giaDinh: sql(`select id from public.gia_dinh where chu_id = '${id}';`) };
}
const soNgayGoi = (gd) => Number(sql(`select coalesce((select round(extract(epoch from het_han_luc - now()) / 86400) from public.quyen_dung where gia_dinh_id = '${gd}'), 0);`));
const trangThaiDon = (maDon) => sql(`select trang_thai from public.don_hang where ma_don = '${maDon}';`);
async function taoDon(nguoi) {
  const r = await goi("tao-don-hang", { goiId: THANG, khoaChongLap: randomUUID() }, { token: nguoi.aal1 });
  if (r.ma !== 200) dung(`tao-don-hang không tạo được đơn: ${gon(r)}`);
  return r.than;
}

// ------------------------------------------------------------------ Các ca
async function chay() {
  const [a, b] = [await taoTaiKhoan("nha-a"), await taoTaiKhoan("nha-b")];
  const [qt, gv] = [await taoTaiKhoan("quan-tri", "quan-tri"), await taoTaiKhoan("giao-vien", "giao-vien")];
  let r;
  if (totpTat) console.log("CHÚ Ý: Auth đang chạy với TOTP tắt (container cũ hơn config.jsonc). Phiên aal2 được ký thử bằng khoá JWT của máy này,\n        nên bước nhập mã TOTP CHƯA được thử. Muốn thử cả bước đó: npx supabase stop, npx supabase start rồi chạy lại.");

  console.log("\ntao-don-hang");
  const khoa = randomUUID();
  r = await goi("tao-don-hang", { goiId: THANG, khoaChongLap: khoa, soTien: 1 }, { token: a.aal1 });
  const don1 = r.than;
  ca("tạo đơn: 200, đơn chờ trả, mã KV-...", r.ma === 200 && don1?.don?.trangThai === "cho-tra" && /^KV-[0-9A-F]{10}$/.test(don1?.maDon), gon(r));
  if (r.ma !== 200) dung("Không tạo được đơn nên không chạy tiếp được.");
  ca("số tiền do máy chủ quyết, bỏ qua soTien trình duyệt gửi", don1.don.soTien === 69000);
  // Đổi so với trước: số tài khoản nhận không còn bị che, vì phụ huynh cần nó để tự chuyển khoản và mã VietQR luôn chứa nó
  const noiDung1 = don1.maDon.replace("-", "");
  ca("mã VietQR có tài khoản nhận, số tiền, nội dung; có thông tin để tự chuyển khoản",
    /^000201010212.*0006970422.*01100123456789.*5405690005802VN.*6304[0-9A-F]{4}$/.test(don1.noiDungQR) && don1.noiDungQR.includes(`0812${noiDung1}`)
    && don1.chuyenKhoan?.soTaiKhoan === "0123456789" && don1.chuyenKhoan?.nganHang === "MB Bank" && don1.chuyenKhoan?.noiDung === noiDung1);
  let c = corsCuaHam("tao-don-hang", "OPTIONS", TEN_MIEN);
  ca("origin đúng, hỏi trước (OPTIONS): 204, CORS đúng tên miền đó", c.ma === 204 && c.cors === TEN_MIEN, `HTTP ${c.ma}, CORS ${c.cors}`);
  r = await goi("tao-don-hang", { goiId: THANG, khoaChongLap: khoa }, { token: a.aal1 });
  ca("gửi lặp cùng khoá: đúng đơn cũ, không thêm đơn", r.than?.maDon === don1.maDon && sql(`select count(*) from public.don_hang where gia_dinh_id = '${a.giaDinh}';`) === "1", gon(r));
  r = await goi("tao-don-hang", { goiId: THANG, khoaChongLap: randomUUID() });
  ca("không có phiên: 401 HET_PHIEN", laLoi(r, 401, "HET_PHIEN"), gon(r));
  r = await goi("tao-don-hang", { goiId: MIEN_PHI, khoaChongLap: randomUUID() }, { token: a.aal1 });
  ca("gói miễn phí: 400 DU_LIEU_SAI", laLoi(r, 400, "DU_LIEU_SAI"), gon(r));
  r = await goi("tao-don-hang", null, { token: a.aal1, tho: "{hong" });
  ca("thân không phải JSON: 400 DU_LIEU_SAI", laLoi(r, 400, "DU_LIEU_SAI"), gon(r));
  r = await goi("tao-don-hang", { goiId: THANG, khoaChongLap: randomUUID() }, { token: a.aal1, origin: TEN_MIEN_LA });
  c = corsCuaHam("tao-don-hang", "POST", TEN_MIEN_LA);
  ca("origin lạ: 403, hàm không trả tiêu đề CORS", laLoi(r, 403, "KHONG_CO_QUYEN") && c.ma === 403 && c.cors === null, `${gon(r)}; hỏi thẳng hàm: HTTP ${c.ma}, CORS ${c.cors}`);

  console.log("\nthong-bao-thanh-toan");
  const dung1 = ky(GD("dung"), don1.maDon, 69000);
  r = await congBao({ ...dung1, chuKy: ky(GD("dung"), don1.maDon, 69000, "khoa-sai").chuKy });
  ca("ký bằng khoá sai: 401 sai-chu-ky", r.ma === 401 && r.than?.ketQua === "sai-chu-ky", gon(r));
  r = await congBao({ ...ky(GD("dung"), don1.maDon, 1), soTien: 69000 });
  ca("chữ ký của số tiền khác: 401 sai-chu-ky", r.ma === 401 && r.than?.ketQua === "sai-chu-ky", gon(r));
  ca("chữ ký sai không để lại giao dịch, đơn vẫn chờ trả", sql(`select count(*) from public.giao_dich where ma_giao_dich like 'THU-${DOT}-%';`) === "0" && trangThaiDon(don1.maDon) === "cho-tra");
  r = await goi("thong-bao-thanh-toan", dung1);
  ca("gọi từ trình duyệt (có Origin): 403 dù chữ ký đúng", laLoi(r, 403, "KHONG_CO_QUYEN") && trangThaiDon(don1.maDon) === "cho-tra", gon(r));
  r = await congBao({ ...dung1, thua: "x".repeat(5000) });
  ca("thân quá 4 KB: 400 DU_LIEU_SAI", laLoi(r, 400, "DU_LIEU_SAI"), gon(r));
  r = await congBao(dung1);
  ca("chữ ký đúng: 200 da-mo-goi, đơn da-tra, gói 30 ngày", r.ma === 200 && r.than?.ketQua === "da-mo-goi" && trangThaiDon(don1.maDon) === "da-tra" && soNgayGoi(a.giaDinh) === 30, gon(r));
  r = await congBao(dung1);
  ca("gửi lặp: 200 trung-lap, gói vẫn 30 ngày", r.ma === 200 && r.than?.ketQua === "trung-lap" && soNgayGoi(a.giaDinh) === 30, gon(r));

  const don2 = await taoDon(a);
  let hai = await Promise.all([congBao(ky(GD("cung-ma"), don2.maDon, 69000)), congBao(ky(GD("cung-ma"), don2.maDon, 69000))]);
  ca("hai bản của cùng một thông báo tới cùng lúc: một mở gói, một trung-lap, cộng đúng 30 ngày",
    hai.map((x) => x.than?.ketQua).sort().join() === "da-mo-goi,trung-lap" && soNgayGoi(a.giaDinh) === 60, `${hai.map(gon)}, ${soNgayGoi(a.giaDinh)} ngày`);
  const don3 = await taoDon(a);
  hai = await Promise.all([congBao(ky(GD("khac-ma-1"), don3.maDon, 69000)), congBao(ky(GD("khac-ma-2"), don3.maDon, 69000))]);
  ca("hai khoản khác nhau cho cùng đơn tới cùng lúc: một mở gói, một chờ kiểm tra, cộng đúng 30 ngày",
    hai.map((x) => x.than?.ketQua).sort().join() === "cho-kiem-tra,da-mo-goi" && soNgayGoi(a.giaDinh) === 90, `${hai.map(gon)}, ${soNgayGoi(a.giaDinh)} ngày`);
  const [don4, don5] = [await taoDon(a), await taoDon(a)];
  hai = await Promise.all([congBao(ky(GD("don-4"), don4.maDon, 69000)), congBao(ky(GD("don-5"), don5.maDon, 69000))]);
  ca("hai đơn của một nhà được trả cùng lúc: cả hai mở gói, không mất ngày nào",
    hai.every((x) => x.than?.ketQua === "da-mo-goi") && soNgayGoi(a.giaDinh) === 150, `${hai.map(gon)}, ${soNgayGoi(a.giaDinh)} ngày`);

  console.log("\nthong-bao-thanh-toan: dạng SePay");
  // Mã giao dịch của SePay là số, ngẫu nhiên để lần chạy sau không trùng; dọn theo đúng các số này
  const soSePay = Number.parseInt(randomBytes(6).toString("hex"), 16);
  const sePay = (so, noiDung, tien, { khoa = KHOA_KY, lech = 0, sua = (x) => x, loai = "in" } = {}) => {
    const tho = JSON.stringify({ id: soSePay + so, gateway: "MBBank", accountNumber: "0123456789", code: null, content: noiDung, transferType: loai, transferAmount: tien, referenceCode: "FT1" }, null, 1);
    const gio = String(Math.floor(Date.now() / 1000) + lech);
    return goi("thong-bao-thanh-toan", null, { origin: null, tho: sua(tho), them: { "X-SePay-Timestamp": gio, "X-SePay-Signature": `sha256=${createHmac("sha256", khoa).update(`${gio}.${tho}`).digest("hex")}` } });
  };
  const xong = (x) => x.ma === 200 && JSON.stringify(x.than) === '{"success":true}';
  const donS = await taoDon(a), chuS = `MBVCB.99.${donS.maDon.replace("-", "")} chuyen tien`;
  const hongS = [await sePay(1, chuS, 69000, { khoa: "sai" }), await sePay(1, chuS, 69000, { lech: -90_000 }), await sePay(1, chuS, 1, { sua: (x) => x.replace('"transferAmount": 1,', '"transferAmount": 69000,') })];
  ca("sai khoá, gửi lại thông báo cũ, thân bị sửa: 401, đơn vẫn chờ trả", hongS.every((x) => x.ma === 401) && trangThaiDon(donS.maDon) === "cho-tra", hongS.map(gon).join());
  r = await sePay(1, chuS, 69000);
  ca("đúng chữ ký: 200 {success:true}, đơn da-tra, cộng 30 ngày", xong(r) && trangThaiDon(donS.maDon) === "da-tra" && soNgayGoi(a.giaDinh) === 180, `${gon(r)}, ${soNgayGoi(a.giaDinh)} ngày`);
  r = await sePay(1, chuS, 69000);
  ca("SePay gửi lại: vẫn {success:true}, không cộng thêm ngày", xong(r) && soNgayGoi(a.giaDinh) === 180, gon(r));
  r = await sePay(2, "me cho con tien an", 50000);
  const khoanS = sql(`select ma_don_nhan || ' ' || so_tien from public.giao_dich where ma_giao_dich = 'SEPAY-${soSePay + 2}';`);
  ca("tiền vào không ghi mã đơn: đưa vào danh sách chờ, không lưu nội dung chuyển khoản", xong(r) && khoanS === "KHONG-CO-MA 50000", khoanS);
  r = await sePay(3, "tra tien dien", 50000, { loai: "out" });
  ca("tiền ra: bỏ qua, không ghi gì", xong(r) && sql(`select count(*) from public.giao_dich where ma_giao_dich = 'SEPAY-${soSePay + 3}';`) === "0", gon(r));
  sql(`delete from public.giao_dich where ma_giao_dich in ('SEPAY-${soSePay + 1}', 'SEPAY-${soSePay + 2}');`);

  const donB = await taoDon(b);
  r = await congBao(ky(GD("thieu"), donB.maDon, 60000));
  ca("thiếu tiền: 200 cho-kiem-tra, không mở gói", r.ma === 200 && r.than?.ketQua === "cho-kiem-tra" && trangThaiDon(donB.maDon) === "cho-kiem-tra" && soNgayGoi(b.giaDinh) === 0, gon(r));
  const MA_LA = `KV-${randomBytes(5).toString("hex").toUpperCase()}`;
  r = await congBao(ky(GD("don-la"), MA_LA, 69000));
  ca("mã đơn lạ: 200 cho-kiem-tra", r.ma === 200 && r.than?.ketQua === "cho-kiem-tra", gon(r));

  console.log("\nquan_tri_ds_don (RPC): danh sách chờ người xử lý");
  const ds = await qt.rpc("quan_tri_ds_don", { goi: { chiChoXuLy: true } });
  const la = ds?.khoanKhongGanDon?.find((x) => x.maGiaoDich === GD("don-la"));
  ca("khoản mã đơn lạ tới người xử lý, kèm mã đơn nhận được và số tiền", la?.maDon === MA_LA && la?.soTien === 69000);
  const thieu = ds?.don?.find((x) => x.maDon === donB.maDon);
  ca("đơn thiếu tiền có mã đơn, mã giao dịch và lý do viết 60 000", thieu?.maGiaoDich === GD("thieu") && thieu?.lyDoChoKiemTra === "Số tiền nhận 60 000 khác số tiền đơn 69 000.", thieu?.lyDoChoKiemTra);
  ca("giáo viên bị từ chối", (await gv.rpc("quan_tri_ds_don", { goi: { chiChoXuLy: true } }))?.loi?.ma === "KHONG_CO_QUYEN");

  console.log("\nquan_tri_xu_ly_khoan (RPC): đánh dấu khoản không gắn đơn đã xử lý");
  const xuLy = async (ai) => { const k = await ai.rpc("quan_tri_xu_ly_khoan", { p_ma_giao_dich: GD("don-la"), p_ly_do: "Đã hoàn tiền cho người chuyển" }); return k?.ok ? "ok" : k?.loi?.ma; };
  const biChan = [await xuLy(b), await xuLy(gv)];
  const haiLan = await Promise.all([xuLy(qt), xuLy(qt)]);
  const khoanLa = async (cho) => (await qt.rpc("quan_tri_ds_don", { goi: { chiChoXuLy: cho } }))?.khoanKhongGanDon?.find((x) => x.maGiaoDich === GD("don-la"));
  const [conCho, tatCa] = [await khoanLa(true), await khoanLa(false)];
  ca("phụ huynh, giáo viên bị chặn; quản trị bấm hai lần cùng lúc chỉ một dòng nhật ký; khoản rời danh sách chờ, còn khi xem tất cả",
    biChan.join() === "KHONG_CO_QUYEN,KHONG_CO_QUYEN" && haiLan.join() === "ok,ok" && !conCho && tatCa?.daXuLy === true
    && sql(`select count(*) from public.nhat_ky_quan_tri where hanh_dong = 'xu-ly-khoan' and doi_tuong = '${GD("don-la")}';`) === "1", [...biChan, ...haiLan].join());

  console.log("\nquan-tri-cap-goi");
  const than = { giaDinhId: b.giaDinh, goiId: THANG, lyDo: "Đã đối chiếu, khách chuyển thiếu" };
  r = await goi("quan-tri-cap-goi", than, { token: qt.aal1 });
  ca("quản trị chưa qua lớp hai (aal1): 403", laLoi(r, 403, "KHONG_CO_QUYEN"), gon(r));
  r = await goi("quan-tri-cap-goi", than);
  ca("không có phiên: 401 HET_PHIEN", laLoi(r, 401, "HET_PHIEN"), gon(r));
  r = await goi("quan-tri-cap-goi", than, { token: b.aal1 });
  ca("phụ huynh tự cấp gói: 403", laLoi(r, 403, "KHONG_CO_QUYEN"), gon(r));
  r = await goi("quan-tri-cap-goi", than, { token: gv.aal2 });
  ca("giáo viên aal2: 403", laLoi(r, 403, "KHONG_CO_QUYEN"), gon(r));
  r = await goi("quan-tri-cap-goi", than, { token: qt.aal2, origin: TEN_MIEN_LA });
  c = corsCuaHam("quan-tri-cap-goi", "POST", TEN_MIEN_LA);
  ca("origin lạ: 403, hàm không trả tiêu đề CORS", laLoi(r, 403, "KHONG_CO_QUYEN") && c.ma === 403 && c.cors === null, `${gon(r)}; hỏi thẳng hàm: HTTP ${c.ma}, CORS ${c.cors}`);
  r = await goi("quan-tri-cap-goi", { ...than, lyDo: "  x " }, { token: qt.aal2 });
  ca("thiếu lý do: 400 DU_LIEU_SAI", laLoi(r, 400, "DU_LIEU_SAI"), gon(r));
  ca("các lần bị từ chối không mở gói", soNgayGoi(b.giaDinh) === 0);
  r = await goi("quan-tri-cap-goi", than, { token: qt.aal2 });
  ca("quản trị aal2: 200, gói 30 ngày, đơn chờ thành da-tra", r.ma === 200 && Boolean(r.than?.hetHanLuc) && soNgayGoi(b.giaDinh) === 30 && trangThaiDon(donB.maDon) === "da-tra", gon(r));

  console.log("\nquan-tri-tai-khoan");
  const ten = `nha-${DOT}`, EMAIL_CAP = `${ten}@phu-huynh.invalid`, tao = { viec: "tao", ten, ghiChu: "nhà thử", vip: true };
  const vaoBang = async (matKhau) => (await createClient(env.API_URL, env.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } }).auth.signInWithPassword({ email: EMAIL_CAP, password: matKhau })).data.session;
  for (const [ai, token, ma, loiMa] of [["không có phiên", undefined, 401, "HET_PHIEN"], ["quản trị aal1", qt.aal1, 403, "KHONG_CO_QUYEN"], ["phụ huynh", b.aal1, 403, "KHONG_CO_QUYEN"], ["giáo viên aal2", gv.aal2, 403, "KHONG_CO_QUYEN"]]) {
    r = await goi("quan-tri-tai-khoan", tao, { token });
    ca(`${ai}: ${ma}, không tạo tài khoản`, laLoi(r, ma, loiMa) && sql(`select count(*) from auth.users where email = '${EMAIL_CAP}';`) === "0", gon(r));
  }
  r = await goi("quan-tri-tai-khoan", { ...tao, ten: "Tên Sai" }, { token: qt.aal2 });
  ca("tên sai dạng: 400 DU_LIEU_SAI", laLoi(r, 400, "DU_LIEU_SAI"), gon(r));
  r = await goi("quan-tri-tai-khoan", tao, { token: qt.aal2 });
  const cap = r.than;
  if (cap?.id) taiKhoan.push(cap.id);
  const phien = r.ma === 200 ? await vaoBang(cap.matKhau) : null;
  ca("quản trị aal2: tạo được, đăng nhập ngay được, có VIP", r.ma === 200 && Boolean(phien) && sql(`select count(*) from public.vip v join public.gia_dinh g on g.id = v.gia_dinh_id where g.chu_id = '${cap.id}';`) === "1", `HTTP ${r.ma}`);
  r = await goi("quan-tri-tai-khoan", tao, { token: qt.aal2 });
  ca("tên đã dùng: 400 DU_LIEU_SAI, mật khẩu cũ vẫn vào được", laLoi(r, 400, "DU_LIEU_SAI") && Boolean(await vaoBang(cap.matKhau)), gon(r));
  r = await goi("quan-tri-tai-khoan", { viec: "dat-lai", id: cap.id }, { token: qt.aal2 });
  ca("đặt lại: mật khẩu mới vào được, mật khẩu cũ và phiên cũ hết dùng", r.ma === 200 && Boolean(await vaoBang(r.than.matKhau)) && !(await vaoBang(cap.matKhau)) && laLoi(await goi("xuat-du-lieu", {}, { token: phien.access_token }), 401, "HET_PHIEN"), `HTTP ${r.ma}`);
  r = await goi("quan-tri-tai-khoan", { viec: "dat-lai", id: b.id }, { token: qt.aal2 });
  ca("không đặt lại được mật khẩu người tự đăng ký: 400", laLoi(r, 400, "DU_LIEU_SAI"), gon(r));
  ca("nhật ký không chứa mật khẩu hay tên", sql(`select count(*) from public.nhat_ky_quan_tri where nguoi_id = '${qt.id}' and (chi_tiet::text || doi_tuong) like '%${ten}%';`) === "0");

  console.log("\ndang-ky");
  const tenDk = `tu-${DOT}`, dk = { ten: tenDk, matKhau: "con meo xanh 7", lienHe: "0912 345 678" };
  // Mỗi nơi 5 lượt một giờ: xoá lượt của chính máy này để chạy lại nhiều lần vẫn đúng
  sql("delete from public.luot_dang_ky;");
  r = await goi("dang-ky", dk, { origin: null });
  ca("không có Origin: 403", laLoi(r, 403, "KHONG_CO_QUYEN"), gon(r));
  r = await goi("dang-ky", dk, { origin: TEN_MIEN_LA });
  ca("origin lạ: 403", laLoi(r, 403, "KHONG_CO_QUYEN"), gon(r));
  r = await goi("dang-ky", { ...dk, matKhau: "ngan" });
  ca("mật khẩu ngắn: 400", laLoi(r, 400, "DU_LIEU_SAI") && r.than?.thongBao === "MAT_KHAU_YEU", gon(r));
  r = await goi("dang-ky", dk);
  const maDk = r.than?.maKhoiPhuc ?? "";
  const idDk = sql(`select user_id from public.tai_khoan_cap where ten = '${tenDk}';`);
  if (idDk) taiKhoan.push(idDk);
  const vaoDk = await createClient(env.API_URL, env.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } }).auth.signInWithPassword({ email: `${tenDk}@phu-huynh.invalid`, password: dk.matKhau });
  ca("đăng ký xong đăng nhập được ngay, không cần mã", r.ma === 200 && Boolean(idDk) && Boolean(vaoDk.data.session), gon(r));
  ca("người tự đăng ký không có VIP, không có vai trò", sql(`select (select count(*) from public.vip v join public.gia_dinh g on g.id = v.gia_dinh_id where g.chu_id = '${idDk}') + (select count(*) from public.vai_tro_quan_tri where user_id = '${idDk}');`) === "0");
  r = await goi("dang-ky", { ...dk, matKhau: "mat khau khac 9", vip: true });
  ca("tên đã có: 400 TEN_DA_CO", laLoi(r, 400, "DU_LIEU_SAI") && r.than?.thongBao === "TEN_DA_CO", gon(r));
  for (let i = 0; i < 4; i++) r = await goi("dang-ky", dk);
  ca("quá 5 lượt từ một nơi: 429", laLoi(r, 429, "QUA_NHIEU"), gon(r));
  sql("delete from public.luot_dang_ky;");
  const MK2 = "con ga vang 88", quen = (than) => goi("quen-mat-khau", { ten: tenDk, ...than });
  const vaoLai = async (password) => (await createClient(env.API_URL, env.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } }).auth.signInWithPassword({ email: `${tenDk}@phu-huynh.invalid`, password })).data.session;
  r = await quen({ viec: "dat-lai", ma: "AAAA-BBBB-CCCC", matKhau: MK2 });
  const saiTen = await goi("quen-mat-khau", { viec: "dat-lai", ten: `la-${DOT}`, ma: "AAAA-BBBB-CCCC", matKhau: MK2 });
  ca("quên mật khẩu: sai mã và sai tên trả cùng một câu", laLoi(r, 400, "DU_LIEU_SAI") && JSON.stringify(r.than) === JSON.stringify(saiTen.than), gon(r));
  r = await quen({ viec: "dat-lai", ma: maDk, matKhau: "ngan" });
  ca("mật khẩu mới yếu: báo lỗi, chưa mất mã", r.than?.thongBao === "MAT_KHAU_YEU", gon(r));
  r = await quen({ viec: "dat-lai", ma: maDk.toLowerCase().replaceAll("-", " "), matKhau: MK2 });
  ca("đúng mã: mật khẩu mới vào được, mật khẩu cũ và phiên cũ hết dùng, có mã mới", r.ma === 200 && /^[A-Z2-9]{4}(-[A-Z2-9]{4}){2}$/.test(r.than?.maKhoiPhuc) && Boolean(await vaoLai(MK2)) && !(await vaoLai(dk.matKhau))
    && laLoi(await goi("xuat-du-lieu", {}, { token: vaoDk.data.session.access_token }), 401, "HET_PHIEN"), gon(r));
  const maHai = r.than?.maKhoiPhuc;
  r = await quen({ viec: "dat-lai", ma: maDk, matKhau: "mat khau thu ba" });
  ca("mã cũ không dùng lại được", laLoi(r, 400, "DU_LIEU_SAI") && Boolean(await vaoLai(MK2)), gon(r));
  sql("delete from public.luot_dang_ky;");
  ca("xin mã mới: sai mật khẩu thì từ chối", laLoi(await quen({ viec: "ma-moi", matKhau: "sai mat khau 1" }), 400, "DU_LIEU_SAI"));
  r = await quen({ viec: "ma-moi", matKhau: MK2 });
  ca("xin mã mới: đúng mật khẩu thì có mã, mã trước đó hết dùng", r.ma === 200 && laLoi(await quen({ viec: "dat-lai", ma: maHai, matKhau: "mat khau thu tu" }), 400, "DU_LIEU_SAI"), gon(r));
  for (let i = 0; i < 3; i++) r = await quen({ viec: "dat-lai", ma: "AAAA-BBBB-CCCC", matKhau: MK2 });
  ca("thử quá 5 lần một giờ: 429", laLoi(r, 429, "QUA_NHIEU"), gon(r));
  sql("delete from public.luot_dang_ky;");
  vaoDk.data.session = await vaoLai(MK2);
  const xuatDk = await goi("xuat-du-lieu", {}, { token: vaoDk.data.session?.access_token });
  ca("file tải dữ liệu có tên và số liên hệ của chính mình", xuatDk.than?.tai_khoan?.length === 1 && xuatDk.than.tai_khoan[0].ten === tenDk && xuatDk.than.tai_khoan[0].lien_he === dk.lienHe, gon(xuatDk));

  const nd = "noi-dung-tra-phi";
  console.log("\nquan-tri-tai-khoan: khoá, mở khoá, xoá");
  const qtk = (than, token = qt.aal2) => goi("quan-tri-tai-khoan", than, { token }), dangKhoa = () => sql(`select coalesce(banned_until > now(), false) from auth.users where id = '${idDk}';`) === "t";
  const LY = "Dùng sai quy định", phienCu = vaoDk.data.session, bangCu = async (duong) => { const x = await fetch(`${env.API_URL}/rest/v1/${duong}`, { headers: { apikey: env.ANON_KEY, authorization: `Bearer ${phienCu.access_token}` } }); return { ma: x.status, than: await x.json() }; };
  sql(`insert into public.vip (gia_dinh_id) select id from public.gia_dinh where chu_id = '${idDk}';`);
  const tuChoi = [];
  for (const token of [qt.aal1, b.aal1, gv.aal2]) for (const than of [{ viec: "khoa", id: idDk, lyDo: LY }, { viec: "xoa", id: idDk, tenXacNhan: tenDk, lyDo: LY }]) tuChoi.push(await qtk(than, token));
  ca("quản trị aal1, phụ huynh, giáo viên không khoá hay xoá được: 403", tuChoi.every((x) => laLoi(x, 403, "KHONG_CO_QUYEN")) && !dangKhoa(), tuChoi.map(gon).join());
  const camDung = [await qtk({ viec: "khoa", id: qt.id, lyDo: LY }), await qtk({ viec: "khoa", id: gv.id, lyDo: LY }), await qtk({ viec: "xoa", id: gv.id, tenXacNhan: `giao-vien-${DOT}@thu-edge.invalid`, lyDo: LY })];
  ca("không khoá hay xoá được chính mình, giáo viên: 403", camDung.every((x) => laLoi(x, 403, "KHONG_CO_QUYEN")) && sql(`select count(*) from auth.users where id in ('${qt.id}', '${gv.id}') and banned_until is null;`) === "2", camDung.map(gon).join());
  ca("khoá mà thiếu lý do: 400", laLoi(await qtk({ viec: "khoa", id: idDk, lyDo: " ngan " }), 400, "DU_LIEU_SAI") && !dangKhoa());
  sql("delete from public.luot_dang_ky;");
  const maBa = (await quen({ viec: "ma-moi", matKhau: MK2 })).than?.maKhoiPhuc;
  const truocKhoa = await bangCu("gia_dinh?select=id");
  r = await qtk({ viec: "khoa", id: idDk, lyDo: LY });
  ca("khoá: 200, đăng nhập lại bị từ chối", r.ma === 200 && dangKhoa() && !(await vaoLai(MK2)), gon(r));
  const lamMoi = await createClient(env.API_URL, env.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } }).auth.refreshSession({ refresh_token: phienCu.refresh_token });
  const doiMk = await fetch(`${env.API_URL}/auth/v1/user`, { method: "PUT", headers: { apikey: env.ANON_KEY, authorization: `Bearer ${phienCu.access_token}`, "content-type": "application/json" }, body: JSON.stringify({ password: "mat khau moi 55" }) });
  ca("phiên cũ: không làm mới được, không đổi được mật khẩu", !lamMoi.data.session && !doiMk.ok, `HTTP ${doiMk.status}`);
  const hamCu = [];
  for (const [h, than] of [[nd, {}], ["xuat-du-lieu", {}], ["tao-don-hang", { goiId: THANG, khoaChongLap: randomUUID() }], ["xoa-gia-dinh", { cauXacNhan: "XOA" }]]) hamCu.push(await goi(h, than, { token: phienCu.access_token }));
  ca("token cũ còn hạn: mọi Edge Function trả 401, có VIP cũng không tải được bài", hamCu.every((x) => laLoi(x, 401, "HET_PHIEN")), hamCu.map(gon).join());
  const [nhaCu, quyenCu] = [await bangCu("gia_dinh?select=id"), await bangCu("rpc/quyen_dung_cua_toi")];
  ca("token cũ còn hạn: gọi thẳng cơ sở dữ liệu cũng không thấy gì", truocKhoa.than.length === 1 && nhaCu.ma === 200 && nhaCu.than.length === 0 && quyenCu.than?.conGoi === false, `HTTP ${nhaCu.ma}`);
  sql("delete from public.luot_dang_ky;");
  const lach = [await quen({ viec: "dat-lai", ma: maBa, matKhau: "mat khau moi 66" }), await quen({ viec: "ma-moi", matKhau: MK2 }), await goi("dang-ky", dk)];
  ca("không lách được bằng mã khôi phục đúng, xin mã mới hay đăng ký lại cùng tên", lach.every((x) => laLoi(x, 400, "DU_LIEU_SAI")) && dangKhoa(), lach.map(gon).join());
  r = await qtk({ viec: "mo-khoa", id: idDk, lyDo: "" });
  ca("mở khoá: đăng nhập lại được bằng mật khẩu cũ, dữ liệu còn", r.ma === 200 && Boolean(await vaoLai(MK2)) && sql(`select count(*) from public.vip v join public.gia_dinh g on g.id = v.gia_dinh_id where g.chu_id = '${idDk}';`) === "1", gon(r));
  ca("mã khôi phục có từ trước khi khoá vẫn dùng được", (await quen({ viec: "dat-lai", ma: maBa, matKhau: MK2 + "9" })).ma === 200);
  sql("delete from public.luot_dang_ky;");
  const xoa = { viec: "xoa", id: idDk, tenXacNhan: tenDk, lyDo: "Phụ huynh nhờ xoá" }, conDk = () => sql(`select count(*) from auth.users where id = '${idDk}';`) === "1";
  const saiXoa = [await qtk({ ...xoa, tenXacNhan: `${tenDk}x` }), await qtk({ ...xoa, tenXacNhan: undefined }), await qtk({ ...xoa, lyDo: "" })];
  ca("xoá mà sai tên xác nhận, thiếu tên hay thiếu lý do: 400, tài khoản còn nguyên", saiXoa.every((x) => laLoi(x, 400, "DU_LIEU_SAI")) && conDk(), saiXoa.map(gon).join());
  const phienXoa = await vaoLai(MK2 + "9"), gdDk = sql(`select id from public.gia_dinh where chu_id = '${idDk}';`);
  r = await qtk(xoa);
  ca("đúng tên: xoá tài khoản và nhà, phiên đang mở hết dùng, nhật ký còn tên và lý do", r.ma === 200 && Boolean(phienXoa) && !conDk() && sql(`select count(*) from public.gia_dinh where id = '${gdDk}';`) === "0"
    && laLoi(await goi("xuat-du-lieu", {}, { token: phienXoa.access_token }), 401, "HET_PHIEN")
    && sql(`select count(*) from public.nhat_ky_quan_tri where hanh_dong = 'xoa-tai-khoan' and nguoi_id = '${qt.id}' and doi_tuong = '${tenDk}' and chi_tiet ->> 'lyDo' = 'Phụ huynh nhờ xoá';`) === "1", gon(r));
  ca("xoá lần nữa: 400", laLoi(await qtk(xoa), 400, "DU_LIEU_SAI"));

  console.log("\nnoi-dung-tra-phi");
  const khach = await taoTaiKhoan("khach");
  ca("chưa đăng nhập: 401, không có nội dung", laLoi(await goi(nd, {}), 401, "HET_PHIEN"));
  r = await goi(nd, {}, { token: khach.aal1 });
  ca("nhà chưa có gói: 403 HET_GOI, không kèm nội dung", laLoi(r, 403, "HET_GOI") && !r.than.tep, gon(r));
  ca("tên miền lạ: từ chối", laLoi(await goi(nd, {}, { token: khach.aal1, origin: TEN_MIEN_LA }), 403, "KHONG_CO_QUYEN"));
  ca("thân sai kiểu: 400", laLoi(await goi(nd, { phienBan: 5 }, { token: khach.aal1 }), 400, "DU_LIEU_SAI"));
  const nha = `(select id from public.gia_dinh where chu_id = '${khach.id}')`;
  sql(`insert into public.vip (gia_dinh_id) values (${nha});`);
  r = await goi(nd, {}, { token: khach.aal1 });
  const GOI = JSON.parse(readFileSync(TEP_GOI, "utf8"));
  ca("có VIP: nhận đủ nội dung đúng phiên bản", r.ma === 200 && r.than.moi === true && r.than.phienBan === GOI.phienBan && JSON.stringify(r.than.tep) === JSON.stringify(GOI.tep), gon(r));
  r = await goi(nd, { phienBan: GOI.phienBan }, { token: khach.aal1 });
  ca("máy đã có đúng bản: không gửi lại", r.ma === 200 && r.than.moi === false && !r.than.tep, gon(r));
  sql(`delete from public.vip where gia_dinh_id = ${nha};`);
  ca("bỏ VIP: máy chủ thôi gửi ngay", laLoi(await goi(nd, {}, { token: khach.aal1 }), 403, "HET_GOI"));
  r = await goi(nd, {}, { token: b.aal1 });
  ca("nhà đã trả tiền gói: nhận được nội dung", r.ma === 200 && r.than.phienBan === GOI.phienBan, gon(r));

  console.log("\nxuat-du-lieu");
  r = await goi("xuat-du-lieu", {}, { token: b.aal1 });
  const cot = (x) => Object.keys(x ?? {}).sort().join();
  ca("có don_hang và quyen_dung, chỉ của nhà mình", r.ma === 200 && r.than?.don_hang?.length === 1 && r.than.don_hang[0].ma_don === donB.maDon && r.than.quyen_dung?.length === 1 && r.than.quyen_dung[0].gia_dinh_id === b.giaDinh, gon(r));
  ca("đúng các cột phụ huynh được đọc, không có cột nội bộ",
    cot(r.than?.don_hang?.[0]) === "gia_dinh_id,goi_het_han_luc,goi_id,het_han_thanh_toan_luc,id,ma_don,so_tien,tao_luc,trang_thai" && cot(r.than?.quyen_dung?.[0]) === "cap_nhat,gia_dinh_id,goi_id,het_han_luc", cot(r.than?.don_hang?.[0]));
}

function don() {
  if (!HOP_DB) return;
  if (taiKhoan.length) sql(`delete from auth.users where id in (${taiKhoan.map((x) => `'${x}'`).join(",")});`);
  sql(`delete from public.giao_dich where ma_giao_dich like 'THU-${DOT}-%';`);
}

let daDon = false;
function ketThuc() {
  if (daDon) return; daDon = true;
  try { don(); } catch (e) { console.error(`Chưa dọn hết dữ liệu thử: ${e.message}`); hong.push("dọn dữ liệu thử"); }
  tatHam();
}
process.on("SIGINT", () => { ketThuc(); process.exit(130); });
process.on("SIGTERM", () => { ketThuc(); process.exit(143); });

let ma = 0;
try { docMoiTruong(); await batHam(); console.log(`Edge Functions đã lên sau ${Math.round((Date.now() - batDau) / 1000)} giây.`); await chay(); }
catch (e) { console.error(`\nKHÔNG CHẠY HẾT: ${e.message}`); ma = 2; }
finally { ketThuc(); }
console.log(`\n${dat} ca đạt, ${hong.length} ca hỏng, ${Math.round((Date.now() - batDau) / 1000)} giây.`);
process.exit(ma || (hong.length ? 1 : 0));
