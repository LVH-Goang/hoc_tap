// Thử phá động cơ đồng bộ: sao chép src vào thư mục tạm, làm hỏng một chỗ rồi chạy tests/dong-bo.test.ts và tests/kho.test.ts.
// Đột biến chỉ "bắt được" khi có test THẬT SỰ fail (assertion), không phải lỗi biên dịch hay không chạy được.
import { cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
const goc = resolve(import.meta.dirname, "..");
const vitest = join(goc, "node_modules", "vitest", "vitest.mjs");

const DOT_BIEN = [
  ["N2: duocGui luôn đúng (gửi cả bé nhà khác)", "return (await chuCua(kho, beId)) === uid;", "return true;"],
  ["C13b: duocGui lại cho phép chủ rỗng (bé học thử tự lên)", "return (await chuCua(kho, beId)) === uid;", "const c = await chuCua(kho, beId); return c === \"\" || c === uid;"],
  ["N3: kéo lại bé đang chờ xoá", "if (hangXoa.has(sv.id)) continue; // đang chờ xoá: không kéo về lại", ""],
  ["N3: không gửi hàng xoá", "const kq = await pt.mayChu.xoaBe(id);\n      if (!kq.ok) { await ghiHangXoa(kho, ds).catch(() => {}); return kq; }", "const kq = { ok: true } as never;"],
  ["V2: dòng bị từ chối đánh dấu như đã gửi", "await kho.danhDauDaGui(\"traLoi\", t.tu, \"bi-tu-choi\");", "await kho.danhDauDaGui(\"traLoi\", t.tu, \"da-gui\");"],
  ["thử lại không giãn dần", "CHO_BAN_DAU_MS * 2 ** h.lanLoi", "CHO_BAN_DAU_MS"],
  ["thử lại không có trần", "Math.min(CHO_BAN_DAU_MS * 2 ** h.lanLoi, CHO_TOI_DA_MS)", "CHO_BAN_DAU_MS * 2 ** h.lanLoi"],
  ["hết phiên vẫn gửi", "if (dk !== \"san-sang\") { datTrang(trangTuDieuKien(dk)); return; }\n        if (!(await duocGui", "if (false) { return; }\n        if (!(await duocGui"],
  ["N1: một bé lỗi dừng cả vòng", "if (!dayLen.ok) { if (laLoiToanCuc(dayLen.loi)) return dayLen; ghiLoi(dayLen); continue; }\n      await kho.luuCaiDat(`beCho:${cuc.id}`", "if (!dayLen.ok) return dayLen;\n      await kho.luuCaiDat(`beCho:${cuc.id}`"],
  ["N-B: luuBe không ghi chủ ngay", "await k.luuCaiDat(`beCho:${be.id}`, \"1\"); await datChu(k, be.id, uid);\n      });", "await k.luuCaiDat(`beCho:${be.id}`, \"1\");\n      });"],
  ["V3: luuBe cho bé học thử có sẵn nhận chủ (bỏ điều kiện moi)", "(chu === \"\" && moi && dk !== \"chua-dong-y\")", "(chu === \"\" && dk !== \"chua-dong-y\")"],
  ["V3: luuBe bé mới nhận chủ cả khi chưa đồng ý", "(chu === \"\" && moi && dk !== \"chua-dong-y\")", "(chu === \"\" && moi)"],
  ["V3: luuBe bé mới không nhận chủ", "(chu === \"\" && moi && dk !== \"chua-dong-y\")", "(false)"],
  ["V2: luuBe bỏ cờ beCho khi chưa đồng ý (bản sửa mất)", "await hoanGhi(async (k) => {\n        const chu = await chuCua(k, be.id);", "if (dk === \"chua-dong-y\") return { ok: true, gt: undefined };\n      await hoanGhi(async (k) => {\n        const chu = await chuCua(k, be.id);"],
  ["N-A: demTatCa luôn 0", "async function demTatCa(kho: KhoDuLieu, chiCuaToi = false): Promise<number> {", "async function demTatCa(kho: KhoDuLieu, chiCuaToi = false): Promise<number> {\n    if (Date.now() > 0) return 0;"],
  ["N-A: dieuKienDoi tải lại vẫn báo đã đồng bộ", "if (n > 0) {\n              datTrang({ loai: \"cho-mang\", conLai: n });", "if (false) {\n              datTrang({ loai: \"cho-mang\", conLai: n });"],
  ["demTatCa không đếm hàng xoá", "if (!chiCuaToi) for (const id of await docHangXoa(kho)) if (await xoaCuaToi(kho, id)) n += 1;", ""],
  ["demTatCa đếm cả bé nhà khác", "if (!(await duocGui(kho, b.id))) continue;\n      if (chiCuaToi", "if (chiCuaToi"],
  ["C13b: demTatCa đếm cả bé học thử", "if (!(await duocGui(kho, b.id))) continue;\n      if (chiCuaToi", "if (!(await duocGui(kho, b.id)) && (await chuCua(kho, b.id)) !== \"\") continue;\n      if (chiCuaToi"],
  ["V1: dieuKienDoi bỏ đếm lệnh xoá chờ", "const n = await demTatCa(kho).catch(() => 0); // gồm cả lệnh xoá chờ của tài khoản này", "const n = await demTatCa(kho, true).catch(() => 0);"],
  ["V1: dieuKienDoi đếm được nhưng không chạy hàng xoá", "void dc.dongBoNgay(kho);\n              return;", "return;"],
  ["V-F: online sau tải lại không đánh giá lại từ kho", "if (hang.size === 0) dc.dieuKienDoi(); else thuNgayTatCa();", "thuNgayTatCa();"],
  ["V-G: guiBe không đưa hồ sơ sửa lúc offline lên trước", "if ((await kho.docCaiDat(`beCho:${beId}`)) === \"1\" && (await chuCua(kho, beId)) === uid) {", "if (false) {"],
  ["V-H: xoá hàng của tài khoản khác", "if (!(await xoaCuaToi(kho, id))) continue;", ""],
  ["V-H: xoaCuaToi luôn đúng (cả đếm)", "return chu === \"\" || chu === pt.taiKhoanId();", "return true;"],
  ["V-I: beCuaTaiKhoanNay luôn rỗng", "if ((await chuCua(kho, b.id)) === uid) ra.push(b);", "if (false) ra.push(b);"],
  ["thử lại thành công không đặt lại bộ đếm", "h.lanLoi = 0;\n      } while", "} while"],
  ["chay: bé không được gửi vẫn kẹt cho-mang (không đặt da-dong-bo)", "if (!(await duocGui(h.kho, beId))) { conLai.delete(beId); if (tongConLai() === 0) datDaDongBo(); return; }", "if (!(await duocGui(h.kho, beId))) { conLai.delete(beId); return; }"],
  ["chay: bé không được gửi không bị xoá khỏi bộ đếm", "if (!(await duocGui(h.kho, beId))) { conLai.delete(beId); if (tongConLai() === 0) datDaDongBo(); return; }", "if (!(await duocGui(h.kho, beId))) { if (tongConLai() === 0) datDaDongBo(); return; }"],
  ["có mạng lại không thử ngay", "h.lanLoi = 0;\n      void chay(beId);\n    }\n  }\n  function batOnline", "h.lanLoi = 0;\n    }\n  }\n  function batOnline"],
  ["chay: finally không hẹn lại yêu cầu đến giữa lượt thoát sớm", "if (h.chayLai && h.hen === null && hang.get(beId) === h) { h.chayLai = false; h.hen = pt.datGio(() => { h.hen = null; void chay(beId); }, 0); }", ""],
  // Vòng tám: xoá máy không được đụng bé của tài khoản khác
  ["xoá máy: beCuaTaiKhoanKhac rỗng khi mất phiên (trả [] như trước)", "const uid = pt.taiKhoanId();\n      const ra: Be[] = [];\n      for (const b of await kho.dsBe()) { const chu = await chuCua(kho, b.id); if (chu !== \"\" && chu !== uid)", "const uid = pt.taiKhoanId();\n      const ra: Be[] = [];\n      if (!uid) return ra;\n      for (const b of await kho.dsBe()) { const chu = await chuCua(kho, b.id); if (chu !== \"\" && chu !== uid)"],
  ["xoá máy: beCuaTaiKhoanKhac luôn rỗng", "if (chu !== \"\" && chu !== uid) ra.push(b);", "if (false) ra.push(b);"],
  ["kho tạm: xoaTatCa bỏ qua giuBe", "const giu = new Set(giuBe);\n      for (const k of be.keys())", "const giu = new Set<string>();\n      for (const k of be.keys())", "kho.ts"],
  ["IndexedDB: xoaTatCa bỏ qua giuBe", "const giu = new Set(giuBe);\n      return new Promise", "const giu = new Set<string>();\n      return new Promise", "kho.ts"],
  ["xoaTatCa xoá cả lệnh xoá đang chờ", "khoa === \"beXoaCho\" || khoa.startsWith(\"xoaChu:\") || ", "", "kho.ts"],
  ["xoaTatCa không giữ cờ của bé được giữ", " || giu.has(khoa.slice(khoa.indexOf(\":\") + 1))", "", "kho.ts"],
  ["kho tạm: xoaTatCa xoá câu trả lời của bé được giữ", "for (const [k, x] of tl) if (!giu.has(x.beId)) tl.delete(k);", "tl.clear();", "kho.ts"],
  ["IndexedDB: xoaTatCa xoá dữ liệu học của bé được giữ", "if (!giu.has((x.value as { beId: string }).beId)) x.delete();", "x.delete();", "kho.ts"],
];

function chay(tmp) {
  const out = join(tmp, "kq.json");
  const r = spawnSync(process.execPath, [vitest, "run", "tests/dong-bo.test.ts", "tests/kho.test.ts", "--root", tmp, "--reporter=json", `--outputFile=${out}`], { encoding: "utf8", cwd: tmp, maxBuffer: 1e8 });
  let j;
  try { j = JSON.parse(readFileSync(out, "utf8")); } catch { return { loi: true, mota: ((r.stderr ?? "") + (r.stdout ?? "")).slice(0, 600) }; }
  rmSync(out, { force: true });
  const hong = j.testResults.flatMap((f) => f.assertionResults.filter((a) => a.status === "failed").map((a) => a.fullName ?? a.title));
  return { tong: j.numTotalTests, hong, loiBienDich: j.testResults.some((f) => f.status === "failed" && f.assertionResults.length === 0) };
}

const tmp = mkdtempSync(join(tmpdir(), "dong-bo-"));
try {
  cpSync(join(goc, "src"), join(tmp, "src"), { recursive: true });
  mkdirSync(join(tmp, "tests"));
  for (const f of ["dong-bo.test.ts", "kho.test.ts"]) cpSync(join(goc, "tests", f), join(tmp, "tests", f));
  symlinkSync(join(goc, "node_modules"), join(tmp, "node_modules"), "junction");
  for (const f of ["package.json", "tsconfig.json"]) cpSync(join(goc, f), join(tmp, f));
  const doc = (f) => readFileSync(join(tmp, "src/luu-tru", f), "utf8").replace(/\r\n/g, "\n"); // file có thể là CRLF
  const goc0 = { "dong-bo.ts": doc("dong-bo.ts"), "kho.ts": doc("kho.ts") };
  const co = chay(tmp);
  console.log(`Gốc: ${co.loi ? "KHÔNG CHẠY ĐƯỢC " + co.mota : co.hong.length === 0 ? `${co.tong} test qua` : "CÓ TEST HỎNG " + co.hong.join("; ")}`);
  if (co.loi || co.hong.length) process.exit(2);
  let lot = 0;
  for (const [ten, cu, moi, tep = "dong-bo.ts"] of DOT_BIEN) {
    for (const [f, noi] of Object.entries(goc0)) writeFileSync(join(tmp, "src/luu-tru", f), noi);
    const nguon = goc0[tep];
    if (!nguon.includes(cu)) { console.log(`KHÔNG ÁP DỤNG ĐƯỢC [${ten}]: đoạn code đã đổi, cần cập nhật đột biến`); lot++; continue; }
    writeFileSync(join(tmp, "src/luu-tru", tep), nguon.replace(cu, moi));
    const r = chay(tmp);
    if (r.loi || r.loiBienDich) { console.log(`KHÔNG TÍNH [${ten}]: không chạy được/lỗi biên dịch ${r.mota ?? ""}`); lot++; }
    else if (r.hong.length) console.log(`bắt được [${ten}]: ${r.hong.length} test fail (vd: ${r.hong[0]})`);
    else { console.log(`LỌT [${ten}]: không test nào fail`); lot++; }
  }
  console.log(`\nTổng ${DOT_BIEN.length} đột biến, ${DOT_BIEN.length - lot} bị bắt, ${lot} lọt/không tính.`);
  process.exitCode = lot ? 1 : 0;
} finally { rmSync(tmp, { recursive: true, force: true }); }
