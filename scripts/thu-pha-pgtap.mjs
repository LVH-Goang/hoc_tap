// Chứng minh test pgTAP bắt được lỗi: với mỗi "đột biến" (cố ý làm hỏng một chính sách, quyền hay hàm),
// chèn lệnh làm hỏng vào ĐẦU giao dịch của từng file test (sau dòng `begin;`) rồi chạy `supabase test db`.
// Giao dịch luôn rollback nên cơ sở dữ liệu thật không đổi. File đã đột biến nằm trong thư mục tạm, không trong repo.
// Chạy: node scripts/thu-pha-pgtap.mjs   (cần `npx supabase start` đang chạy). Thoát mã 1 nếu có đột biến mà test không phát hiện.
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const THU_MUC = "supabase/tests/database";

/** Thay một đoạn trong thân hàm đang chạy. Nếu không tìm thấy đoạn cần thay thì chính đột biến báo lỗi (để không "đột biến rỗng"). */
const doiHam = (chuKy, cu, moi) => `
do $m$ declare d text := replace(pg_get_functiondef('${chuKy}'::regprocedure), chr(13), ''); r text;
begin
  r := replace(d, $c$${cu}$c$, $n$${moi}$n$);
  if r = d then raise exception 'ĐỘT BIẾN KHÔNG ÁP DỤNG ĐƯỢC: không thấy đoạn cần thay'; end if;
  execute r;
end $m$;`;

const DOT_BIEN = [
  { ten: "be_doc cho mọi người đọc (using true)", sql: "alter policy be_doc on public.be using (true);" },
  { ten: "tra_loi_doc không lọc theo nhà", sql: "alter policy tra_loi_doc on public.tra_loi using (true);" },
  { ten: "tắt RLS của tien_do_may", sql: "alter table public.tien_do_may disable row level security;" },
  { ten: "tắt RLS của khu_vuon", sql: "alter table public.khu_vuon disable row level security;" },
  { ten: "cấp UPDATE tra_loi cho authenticated", sql: "grant update on public.tra_loi to authenticated;" },
  { ten: "cấp INSERT khu_vuon cho authenticated", sql: "grant insert on public.khu_vuon to authenticated;" },
  { ten: "cấp SELECT be cho anon", sql: "grant select on public.be to anon;" },
  { ten: "cấp SELECT gioi_han cho authenticated", sql: "grant select on public.gioi_han to authenticated;" },
  { ten: "cấp mọi quyền gia_dinh cho service_role", sql: "grant all on public.gia_dinh to service_role;" },
  { ten: "cấp EXECUTE tinh_lai_tien_do cho authenticated", sql: "grant execute on function public.tinh_lai_tien_do(uuid, text[]) to authenticated;" },
  { ten: "cấp EXECUTE dong_bo_hoc_tap cho anon", sql: "grant execute on function public.dong_bo_hoc_tap(jsonb) to anon;" },
  { ten: "cấp cho PUBLIC quyền gọi hàm trigger", sql: "grant execute on function public.bao_ve_be() to public;" },
  { ten: "bỏ search_path của ap_gioi_han (security definer)", sql: "alter function public.ap_gioi_han(text) reset search_path;" },
  { ten: "chính sách be_sua cho phép sửa mọi bé", sql: "alter policy be_sua on public.be using (true) with check (true);" },
  { ten: "dong_y_them cho phép chèn đồng ý của nhà khác", sql: "alter policy dong_y_them on public.dong_y with check (true);" },
  { ten: "bai_hoc_doc lộ bản chưa duyệt", sql: "alter policy bai_hoc_doc on public.bai_hoc using (mien_phi);" },
  { ten: "dong_bo_hoc_tap bỏ kiểm tra chủ bé", sql: doiHam("public.dong_bo_hoc_tap(jsonb)", "and g.chu_id = v_uid", "and true") },
  { ten: "dong_bo_hoc_tap ghi đè luot_hoc khi trùng id", sql: doiHam("public.dong_bo_hoc_tap(jsonb)", "on conflict (id) do nothing;\n      get diagnostics v_hang = row_count;\n      if v_hang = 1 then\n        v_nhan := v_nhan + 1;\n        v_bai := v_bai || v_ma_bai;\n      elsif exists (select 1 from public.luot_hoc", "on conflict (id) do update set so_dung = excluded.so_dung;\n      get diagnostics v_hang = row_count;\n      if v_hang = 1 then\n        v_nhan := v_nhan + 1;\n        v_bai := v_bai || v_ma_bai;\n      elsif exists (select 1 from public.luot_hoc") },
  { ten: "dong_bo_hoc_tap nâng giới hạn 200 lên 2000", sql: doiHam("public.dong_bo_hoc_tap(jsonb)", "> 200 or jsonb_array_length(v_tra) > 200", "> 2000 or jsonb_array_length(v_tra) > 2000") },
  { ten: "dong_bo_hoc_tap bỏ kiểm tra đã đồng ý", sql: doiHam("public.dong_bo_hoc_tap(jsonb)", "if not public.da_dong_y(v_gd) then", "if false then") },
  { ten: "lay_thay_doi bỏ kiểm tra đã đồng ý", sql: doiHam("public.lay_thay_doi(jsonb)", "if not public.da_dong_y(v_gd) then", "if false then") },
  { ten: "lay_thay_doi chạy bằng quyền chủ (security definer)", sql: "alter function public.lay_thay_doi(jsonb) security definer;" },
  { ten: "bao_cao_be chạy bằng quyền chủ (security definer)", sql: "alter function public.bao_cao_be(jsonb) security definer;" },
  { ten: "bao_cao_be bỏ kiểm tra múi giờ", sql: doiHam("public.bao_cao_be(jsonb)", "or not exists (select 1 from pg_catalog.pg_timezone_names z where z.name = v_mui)", "") },
  { ten: "ap_gioi_han nới hạn mức dong_bo lên 6000", sql: doiHam("public.ap_gioi_han(text)", "v_toi_da := 60; v_giay := 60;", "v_toi_da := 6000; v_giay := 60;") },
  { ten: "tinh_lai_tien_do: vững chỉ cần một ngày đạt", sql: doiHam("public.tinh_lai_tien_do(uuid, text[])", "coalesce(c.ngay_dat, 0) >= 2", "coalesce(c.ngay_dat, 0) >= 1") },
  { ten: "tinh_lai_tien_do: chuỗi 2 ôn sau 2 ngày thay vì 3", sql: doiHam("public.tinh_lai_tien_do(uuid, text[])", "when 2 then 3", "when 2 then 2") },
  { ten: "tinh_lai_tien_do: ngưỡng đạt 7/10", sql: doiHam("public.tinh_lai_tien_do(uuid, text[])", "l.so_dung * 10 >= l.so_cau * 8", "l.so_dung * 10 >= l.so_cau * 7") },
  { ten: "tinh_lai_tien_do: ngày theo UTC thay vì giờ Hà Nội", sql: doiHam("public.tinh_lai_tien_do(uuid, text[])", "(l.ket_thuc at time zone 'Asia/Ho_Chi_Minh')::date", "(l.ket_thuc at time zone 'UTC')::date") },
  { ten: "tinh_lai_tien_do: sai không quay về 1 ngày (chuỗi 0 ôn sau 7 ngày)", sql: doiHam("public.tinh_lai_tien_do(uuid, text[])", "c.so_chuoi when 0 then 1", "c.so_chuoi when 0 then 7") },
  { ten: "V1: bao_ve_be đếm cả bé đang sửa (nhà đủ 3 bé không sửa được bằng upsert)", sql: doiHam("public.bao_ve_be()", "not exists (select 1 from public.be b where b.gia_dinh_id = new.gia_dinh_id and b.id = new.id)", "true") },
  { ten: "V1: bao_ve_be bỏ giới hạn 3 bé", sql: doiHam("public.bao_ve_be()", ">= 3 then", ">= 1000 then") },
  { ten: "xoá bé không cascade tien_do_may", sql: "alter table public.tien_do_may drop constraint tien_do_may_be_id_fkey, add constraint tien_do_may_be_id_fkey foreign key (be_id) references public.be (id);" },
];

const loc = process.argv[2]; // tuỳ chọn: chỉ chạy các đột biến có tên chứa chuỗi này
const ds = readdirSync(THU_MUC).filter((f) => f.endsWith(".test.sql")).sort();
const tenHong = (ra) => [...ra.matchAll(/^# Failed test \d+: "(.*)"\s*$/gm)].map((m) => m[1]);
const chay = (duongDan) => { const kq = spawnSync("npx", ["supabase", "test", "db", ...duongDan], { encoding: "utf8", shell: true }); return { ra: (kq.stdout ?? "") + (kq.stderr ?? ""), ma: kq.status }; };
// Chạy bản gốc trước: test nào đang hỏng sẵn (lỗi thật của code) không được tính là "bắt được đột biến"
const nen = chay(ds.map((f) => join(THU_MUC, f)));
const hongNen = new Set(tenHong(nen.ra));
console.log(`Bản gốc: ${hongNen.size} test đang hỏng sẵn${hongNen.size ? ` (${[...hongNen].join(" | ")})` : ""}\n`);
let khongBat = 0, tong = 0;
const goc = mkdtempSync(join(tmpdir(), "thu-pha-"));
try {
  for (const [i, db] of DOT_BIEN.entries()) {
    if (loc && !db.ten.includes(loc)) continue;
    tong++;
    const thuMuc = join(goc, String(i));
    mkdirSync(thuMuc);
    const duongDan = ds.map((f) => {
      const nd = readFileSync(join(THU_MUC, f), "utf8");
      const vt = nd.indexOf("begin;");
      if (vt < 0) throw new Error(`${f} không có "begin;"`);
      const p = join(thuMuc, f);
      writeFileSync(p, nd.slice(0, vt + 6) + "\n" + db.sql + "\n" + nd.slice(vt + 6));
      return p;
    });
    const { ra } = chay(duongDan);
    const hong = tenHong(ra).filter((t) => !hongNen.has(t));
    const loiSql = [...ra.matchAll(/ERROR:\s+(.*)/g)].map((m) => m[1]);
    const khongApDung = ra.includes("ĐỘT BIẾN KHÔNG ÁP DỤNG ĐƯỢC");
    if (khongApDung) { console.log(`LỖI CÔNG CỤ  [${db.ten}]: đoạn cần thay không có trong hàm (migration đã đổi?)`); khongBat++; continue; }
    if (!hong.length) { console.log(`KHÔNG BẮT ĐƯỢC [${db.ten}]: ${loiSql.length ? `chỉ có lỗi SQL làm file dừng (${loiSql[0]}), không có test nào fail thật` : "không test mới nào hỏng"}`); khongBat++; }
    else console.log(`bắt được      [${db.ten}]: ${hong.length} test mới hỏng${hong.length ? ` (vd: ${hong[0]})` : ""}${loiSql.length ? `; file test dừng vì lỗi SQL: ${loiSql[0]}` : ""}`);
  }
} finally { rmSync(goc, { recursive: true, force: true }); }
console.log(`\nTổng ${tong} đột biến, ${tong - khongBat} bị bắt, ${khongBat} lọt.`);
process.exit(khongBat ? 1 : 0);
