// Thử tải (C13 "Khi lớn lên"): tạo 5.000 bé và 1 triệu câu trả lời giả trên Supabase CỤC BỘ, đo các truy vấn chính
// dưới vai người dùng (role authenticated + JWT, RLS có hiệu lực), in bảng kết quả rồi dọn dữ liệu giả.
//
//   npm run thu-tai               tạo, đo, dọn
//   npm run thu-tai -- --nho      chạy thử nhanh: 100 bé, 30.000 câu (đủ để biết script chạy được)
//   npm run thu-tai -- --giu      đo xong giữ lại dữ liệu giả
//   npm run thu-tai -- --don      chỉ dọn dữ liệu giả còn sót (ví dụ sau khi bấm Ctrl+C)
//   npm run thu-tai -- --lap=50   số lần đo mỗi truy vấn (mặc định 20)
//
// Chỉ chạy với cơ sở dữ liệu ở máy này. Dữ liệu giả nhận ra bằng email thu-tai-<số>@thu-tai.invalid; bước dọn chỉ
// xoá các người dùng đó (mọi bảng khác xoá theo cascade). Không chạy cùng lúc với pgTAP, e2e hay db reset.
// Số đo là thời gian trong PostgreSQL (lập kế hoạch + thực thi), chưa gồm mạng, PostgREST và máy chủ xác thực.
import { spawnSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";

const thoi = (m) => { throw new Error(m); };
const thamSo = process.argv.slice(2);
const co = (t) => thamSo.includes(t);
const la = thamSo.filter((t) => !/^(--nho|--giu|--don|--lap=\d+)$/.test(t));

const NHO = co("--nho");
const SO_BE = NHO ? 100 : 5000;
const SO_TRA_LOI = NHO ? 30_000 : 1_000_000;
const CAU_BE_NANG = NHO ? 5_000 : 20_000; // một bé học rất nhiều, để thấy trường hợp xấu
const SO_LAP = Number(thamSo.find((t) => t.startsWith("--lap="))?.slice(6) ?? 20);
const DUOI_EMAIL = "@thu-tai.invalid";
const BE_THUONG = Math.floor(SO_BE / 2) + 1;

/** Cùng giá trị với md5(chuoi)::uuid của PostgreSQL */
const maGia = (chuoi) => createHash("md5").update(chuoi).digest("hex").replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5");
const chuoiSql = (s) => `'${String(s).replaceAll("'", "''")}'`;

// ------------------------------------------------------------------ Chỉ cho phép cơ sở dữ liệu ở máy này
function chay(lenh, doiSo, tuyChon = {}) {
  return spawnSync(lenh, doiSo, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...tuyChon });
}

function timMayCsdl() {
  let diaChi = process.env.THU_TAI_DB_URL;
  if (!diaChi) {
    const st = spawnSync("npx supabase status -o env", { shell: true, encoding: "utf8" });
    if (st.status !== 0) thoi("`npx supabase status` thất bại. Supabase cục bộ đang chạy chưa (npx supabase start)?");
    diaChi = st.stdout.match(/^DB_URL="?([^"\r\n]+)"?/m)?.[1];
    if (!diaChi) thoi("Không thấy DB_URL trong `supabase status -o env`.");
  }
  let u;
  try { u = new URL(diaChi); } catch { thoi("Địa chỉ cơ sở dữ liệu không đọc được."); }
  // Chỉ in tên máy, không in cả địa chỉ vì có mật khẩu
  if (!["localhost", "127.0.0.1"].includes(u.hostname)) thoi(`TỪ CHỐI: cơ sở dữ liệu ở "${u.hostname}", không phải localhost/127.0.0.1.`);
  if ([...u.searchParams.keys()].some((k) => /^host(addr)?$/i.test(k))) thoi("TỪ CHỐI: địa chỉ có tham số host ghi đè.");

  // Lệnh chạy qua `docker exec`, nên Docker cũng phải là của máy này và container phải đúng cổng của địa chỉ trên
  const dockerHost = process.env.DOCKER_HOST || chay("docker", ["context", "inspect", "--format", "{{.Endpoints.docker.Host}}"]).stdout?.trim();
  if (!/^(npipe|unix):\/\//.test(dockerHost ?? "") && !/^tcp:\/\/(localhost|127\.0\.0\.1)[:/]/.test(dockerHost ?? "")) thoi(`TỪ CHỐI: Docker đang trỏ ra ngoài máy này (${dockerHost || "không rõ"}).`);
  const duAn = readFileSync(new URL("../supabase/config.jsonc", import.meta.url), "utf8").match(/^\s*"project_id"\s*:\s*"([A-Za-z0-9_-]+)"/m)?.[1];
  if (!duAn) thoi("Không đọc được project_id trong supabase/config.jsonc.");
  const hop = `supabase_db_${duAn}`;
  const cong = chay("docker", ["port", hop, "5432/tcp"]);
  if (cong.status !== 0) thoi(`Container ${hop} không chạy.`);
  if (!cong.stdout.split(/\r?\n/).some((d) => d.endsWith(`:${u.port || "5432"}`))) thoi(`TỪ CHỐI: container ${hop} không mở cổng ${u.port || "5432"} như địa chỉ cơ sở dữ liệu.`);
  return hop;
}

let HOP = "";
function sql(lenh) {
  const kq = chay("docker", ["exec", "-i", HOP, "psql", "-U", "postgres", "-d", "postgres", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"], { input: lenh });
  if (kq.status !== 0) thoi(`psql lỗi:\n${(kq.stderr || kq.error?.message || "").slice(0, 2000)}`);
  return kq.stdout;
}

// ------------------------------------------------------------------ Dọn
function don() {
  const loc = `email like 'thu-tai-%${DUOI_EMAIL}'`;
  const so = Number(sql(`select count(*) from auth.users where ${loc};`));
  if (!so) return 0;
  sql(`delete from auth.users where ${loc};
vacuum (analyze) public.tra_loi;
vacuum (analyze) public.luot_hoc;
vacuum (analyze) public.tien_do;
vacuum (analyze) public.tien_do_may;
vacuum (analyze) public.khu_vuon;
vacuum (analyze) public.be;
vacuum (analyze) public.dong_y;
vacuum (analyze) public.gia_dinh;`);
  return so;
}

// ------------------------------------------------------------------ Tạo dữ liệu giả
function tao() {
  const conLai = SO_TRA_LOI - CAU_BE_NANG;
  const moiBe = Math.floor(conLai / (SO_BE - 1));
  const du = conLai - moiBe * (SO_BE - 1); // vài bé đầu thêm một câu cho đủ tổng
  sql(`
-- Mỗi nhà 2 bé. Trigger tao_gia_dinh_khi_dang_ky tự tạo gia_dinh.
insert into auth.users (id, email)
  select md5('thu-tai-nha-' || g)::uuid, 'thu-tai-' || g || '${DUOI_EMAIL}' from generate_series(1, ${Math.ceil(SO_BE / 2)}) g;

create temp table tt_be as
  select n, md5('thu-tai-be-' || n)::uuid as id, g.id as gia_dinh_id, (((n - 1) / 2) % 5 + 1)::smallint as lop,
         case when n = 1 then ${CAU_BE_NANG} else ${moiBe} + (case when n - 1 <= ${du} then 1 else 0 end) end as so_cau
  from generate_series(1, ${SO_BE}) n
  join public.gia_dinh g on g.chu_id = md5('thu-tai-nha-' || ((n + 1) / 2))::uuid;

insert into public.dong_y (gia_dinh_id, phien_ban, dong_y) select distinct gia_dinh_id, 'thu-tai', true from tt_be;
insert into public.be (id, gia_dinh_id, biet_danh, con_vat, lop) select id, gia_dinh_id, 'Bé ' || n, 'meo', lop from tt_be order by n;

-- Câu trả lời: 10 câu một lượt, trải trong 180 ngày, khoảng 78% đúng, cứ 8 câu có 1 câu làm lại
create temp table tt_cau as
  select b.id as be_id, md5('thu-tai-luot-' || b.n || '-' || (i / 10))::uuid as luot_id,
         'T' || b.lop || '-' || lpad(((b.n + i / 10) % 12 + 1)::text, 2, '0') as ma_bai,
         now() - interval '1 day' - interval '180 days' * (((b.so_cau - 1) / 10 - i / 10)::float8 / greatest((b.so_cau - 1) / 10, 1)) + interval '20 seconds' * (i % 10) as luc,
         (abs(hashtext(b.n || ':' || i)) % 100) < 78 as dung,
         (case when i % 8 = 7 then 2 else 1 end)::smallint as lan_thu
  from tt_be b cross join lateral generate_series(0, b.so_cau - 1) i;

insert into public.luot_hoc (id, be_id, ma_bai, bat_dau, ket_thuc, so_cau, so_dung)
  select luot_id, be_id, ma_bai, min(luc), max(luc) + interval '20 seconds', count(*), count(*) filter (where dung)
  from tt_cau group by luot_id, be_id, ma_bai order by min(luc);

-- Ghi theo thời gian để dòng của các bé nằm xen nhau trên đĩa như khi dùng thật
insert into public.tra_loi (id, be_id, luot_id, ma_bai, mau, muc_do, hat_giong, dap_an_be, dung, lan_thu, tuong_tu, luc, ngay, giay)
  select gen_random_uuid(), be_id, luot_id, ma_bai, ma_bai || '-m1', 1, 1, '12', dung, lan_thu, false, luc,
         (luc at time zone 'Asia/Ho_Chi_Minh')::date, 15
  from tt_cau order by luc;

-- Thống kê trước, không thì bước tính tiến độ chọn kế hoạch tệ trên bảng vừa nạp
analyze public.be; analyze public.luot_hoc; analyze public.tra_loi;

-- Tiến độ tính bằng đúng hàm mà đồng bộ dùng
do $$ declare r record; begin
  for r in select id from tt_be loop perform public.tinh_lai_tien_do(r.id); end loop;
end $$;

insert into public.tien_do_may (be_id, may_id, du_lieu)
  select b.id, md5('thu-tai-may-' || b.n || '-' || m)::uuid, jsonb_build_object('beId', b.id, 'dem', repeat('x', 4000))
  from tt_be b cross join generate_series(1, 2) m;
insert into public.khu_vuon (be_id, loai, so, ly_do) select b.id, 'nhan', 3, 'thử tải' from tt_be b cross join generate_series(1, 20);

analyze public.gia_dinh; analyze public.dong_y; analyze public.be; analyze public.luot_hoc;
analyze public.tra_loi; analyze public.tien_do; analyze public.tien_do_may; analyze public.khu_vuon;
`);
}

// ------------------------------------------------------------------ Truy vấn cần đo
/** Lệnh đặt vai phụ huynh trong giao dịch đang mở, như PostgREST làm với mỗi yêu cầu */
const vaiCua = (uid) => `\\o /dev/null
select set_config('request.jwt.claims', ${chuoiSql(JSON.stringify({ sub: uid, role: "authenticated" }))}, true);
set local role authenticated;
\\o
`;

function danhSachDo(n) {
  const beId = maGia(`thu-tai-be-${n}`);
  const uid = maGia(`thu-tai-nha-${Math.floor((n + 1) / 2)}`);
  const mayId = maGia("thu-tai-may-dang-do");
  const [conTroCuoi, soTraLoi] = sql(`select greatest((select max(seq) from public.tra_loi where be_id = '${beId}'), (select max(seq) from public.luot_hoc where be_id = '${beId}'));
select count(*) from public.tra_loi where be_id = '${beId}';`).trim().split(/\r?\n/).map(Number);

  /** Truy vấn bảng: gói json như PostgREST; max_rows = 1000 */
  const bang = (ten, q, itNhat = 1) => ({ ten, itNhat, q: `select coalesce(json_agg(t), '[]'::json) as r from (${q}) t`, dem: "json_array_length(r)" });
  const rpc = (ten, ham, goi, dem, itNhat = 1) => ({ ten, itNhat, q: `select public.${ham}(${chuoiSql(JSON.stringify(goi))}::jsonb) as r`, dem, rpc: true });
  const ngay = (lui) => new Date(Date.now() + 7 * 3600_000 - lui * 86400_000).toISOString().slice(0, 10);
  const baoCao = (soNgay) => rpc(`Báo cáo máy chủ bao_cao_be, ${soNgay} ngày`, "bao_cao_be",
    { beId, tuNgay: ngay(soNgay - 1), denNgay: ngay(0), muiGio: "Asia/Ho_Chi_Minh" }, "(r->>'soCau')::int");
  const trang = (ten, tu) => bang(ten, `select * from public.tra_loi where be_id = '${beId}' order by seq limit 1000 offset ${tu}`);

  const luc = new Date().toISOString();
  const luotId = randomUUID();
  const goiGui = {
    beId, mayId,
    luotHoc: [{ id: luotId, maBai: "T1-01", batDau: luc, ketThuc: luc, soCau: 10, soDung: 9 }],
    traLoi: Array.from({ length: 10 }, (_, i) => ({ id: randomUUID(), luotId, maBai: "T1-01", mau: "m1", mucDo: 1, hatGiong: i, dapAnBe: "5", dung: i > 0, lanThu: 1, tuongTu: false, luc, ngay: ngay(0), giay: 10 })),
  };

  return { beId, uid, soTraLoi, ds: [
    bang("Trang chính: danh sách bé", "select id, biet_danh, con_vat, lop, am_thanh, phut_moi_ngay from public.be order by tao_luc, id limit 1000"),
    bang("Trang chính: đồng ý mới nhất", "select dong_y from public.dong_y order by id desc limit 1"),
    rpc("Kéo dữ liệu lần đầu (lay_thay_doi, 500 dòng)", "lay_thay_doi", { beId, conTro: null, mayId }, "jsonb_array_length(r->'traLoi') + jsonb_array_length(r->'luotHoc')"),
    rpc("Kéo khi không có gì mới (lay_thay_doi)", "lay_thay_doi", { beId, conTro: conTroCuoi, mayId }, "jsonb_array_length(r->'traLoi') + jsonb_array_length(r->'luotHoc')", 0),
    rpc("Gửi một lượt 10 câu (dong_bo_hoc_tap)", "dong_bo_hoc_tap", goiGui, "(r->>'daNhan')::int", 11),
    baoCao(7), baoCao(30), baoCao(366),
    trang("Xuất dữ liệu: trang tra_loi đầu", 0),
    trang("Xuất dữ liệu: trang tra_loi cuối", Math.floor((soTraLoi - 1) / 1000) * 1000),
    bang("Xuất dữ liệu: tien_do của bé", `select * from public.tien_do where be_id = '${beId}' order by ma_bai limit 1000`),
    { ten: "Xoá một bé (cascade, có quay lui)", itNhat: 1, q: `delete from public.be where id = '${beId}'`, xoa: true },
  ] };
}

/** Chạy một lần để chắc truy vấn trả dữ liệu thật (không đo một câu trả lỗi), rồi đo SO_LAP lần sau một lần làm nóng */
function doMot(uid, v) {
  const kiem = v.xoa
    ? `with x as (${v.q} returning 1) select 'true|' || count(*) from x;`
    : `select ${v.rpc ? "coalesce(r->>'ok', 'false')" : "'true'"} || '|' || coalesce((${v.dem})::text, r::text) from (${v.q}) x;`;
  const ra = sql(`begin;\n${vaiCua(uid)}${kiem}\nrollback;`).trim();
  const [ok, so] = [ra.slice(0, ra.indexOf("|")), ra.slice(ra.indexOf("|") + 1)];
  if (ok !== "true" || !(Number(so) >= v.itNhat)) thoi(`"${v.ten}" trả kết quả không đúng mong đợi (ít nhất ${v.itNhat}): ${ra.slice(0, 500)}`);

  const mot = `begin;\n${vaiCua(uid)}\\echo @@\nexplain (analyze, format json) ${v.q};\nrollback;\n`;
  const ms = sql(mot.repeat(SO_LAP + 1)).split("@@").slice(2).map((k) => {
    const p = JSON.parse(k)[0];
    return p["Planning Time"] + p["Execution Time"];
  }).sort((a, b) => a - b);
  if (ms.length !== SO_LAP) thoi(`"${v.ten}": đọc được ${ms.length}/${SO_LAP} lần đo.`);
  const o = (p) => ms[Math.min(ms.length - 1, Math.ceil(p * ms.length) - 1)];
  return { so: Number(so), giua: o(0.5), p95: o(0.95), max: ms.at(-1) };
}

/** RLS phải chặn thật: nhà của bé thường không thấy gì của bé nặng */
function kiemRls(uid, beKhac) {
  const ra = sql(`begin;\n${vaiCua(uid)}select (select count(*) from public.tra_loi where be_id = '${beKhac}') + (select count(*) from public.be where id = '${beKhac}');\nrollback;`).trim();
  if (ra !== "0") thoi(`RLS không chặn: thấy ${ra} dòng của nhà khác. Dừng đo.`);
}

const giay = (t) => ((Date.now() - t) / 1000).toFixed(1).replace(".", ",") + " giây";
const soVn = (x) => x.toFixed(x < 10 ? 2 : 1).replace(".", ",");

// ------------------------------------------------------------------ Chạy
try {
  if (la.length || !(SO_LAP >= 1 && SO_LAP <= 1000)) thoi(`Tham số không hiểu: ${la.join(" ") || "--lap phải từ 1 đến 1000"}`);
  HOP = timMayCsdl();

  const sot = don();
  if (co("--don")) { console.log(`Đã dọn ${sot} gia đình giả.`); process.exit(0); }
  if (sot) console.log(`Đã dọn ${sot} gia đình giả còn sót từ lần trước.`);

  try {
    let t = Date.now();
    console.log(`Tạo ${SO_BE} bé và ${SO_TRA_LOI} câu trả lời trên ${HOP} ...`);
    tao();
    console.log(`Xong sau ${giay(t)}.`);
    console.log("Toàn cơ sở dữ liệu (bảng | số dòng | dung lượng gồm chỉ mục):");
    console.log(sql(["be", "luot_hoc", "tra_loi", "tien_do", "tien_do_may"].map((b) => `select '  ${b} | ' || count(*) || ' | ' || pg_size_pretty(pg_total_relation_size('public.${b}')) from public.${b};`).join("\n")).trimEnd());

    t = Date.now();
    const thuong = danhSachDo(BE_THUONG), nang = danhSachDo(1);
    kiemRls(thuong.uid, nang.beId);
    console.log(`\nĐo mỗi truy vấn ${SO_LAP} lần (mili giây, trong PostgreSQL, vai phụ huynh, có RLS).\nBé thường: ${thuong.soTraLoi} câu. Bé nặng: ${nang.soTraLoi} câu.\n`);
    console.log("| Truy vấn | Bé | Kết quả (dòng hoặc câu) | Giữa | p95 | Lâu nhất |");
    console.log("|---|---|---:|---:|---:|---:|");
    for (let i = 0; i < thuong.ds.length; i++) {
      for (const [nhan, bo] of [["thường", thuong], ["nặng", nang]]) {
        const r = doMot(bo.uid, bo.ds[i]);
        console.log(`| ${bo.ds[i].ten} | ${nhan} | ${r.so} | ${soVn(r.giua)} | ${soVn(r.p95)} | ${soVn(r.max)} |`);
      }
    }
    console.log(`\nĐo xong sau ${giay(t)}.`);
  } finally {
    if (co("--giu")) console.log("Giữ lại dữ liệu giả (--giu). Dọn bằng: npm run thu-tai -- --don");
    else {
      console.log("Dọn dữ liệu giả ...");
      console.log(`Đã dọn ${don()} gia đình giả.`);
    }
  }
} catch (e) {
  console.error(`\nTHỬ TẢI KHÔNG XONG: ${e.message}`);
  process.exitCode = 1;
}
