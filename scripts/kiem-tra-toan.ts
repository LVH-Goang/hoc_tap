/**
 * Máy kiểm tra Toán: npm run kiem-tra-toan [-- T3 | T3-04 ...]
 * Mỗi mã bài ở mục B1 của tài liệu sinh 500 câu, chia đều ba mức độ, đi qua mọi mẫu câu.
 *
 * Cách đếm bối cảnh của bài có lời văn: bỏ số và tên riêng (mọi từ có chữ hoa), còn lại tập từ của đề.
 * Hai đề chung từ 60% số từ trở lên (giao chia hợp) được coi là CÙNG một bối cảnh, nên chỉ đổi
 * "quyển vở" thành "hộp sữa" không được tính là bối cảnh mới. Cách này thà đếm thiếu còn hơn đếm thừa.
 */
import { readFileSync } from "node:fs";
import type { CauHoi, MucDo } from "../src/kieu";
import { BO_SINH } from "../src/toan";
import { BAI } from "../src/noi-dung";
import { LOI_GIAI, kiemTraBaiGiang, kiemTraCau } from "./kiem-tra/kiem-cau";

const SO_CAU = 500, SO_BOI_CANH = 6, TOI_DA_VI_DU = 5;
const LOI_VAN = ["T1-09", "T2-11", "T3-13", "T4-14", "T4-16", "T5-14"];
const MUC: MucDo[] = [1, 2, 3];

/** Danh sách bài lấy từ bảng B1 của tài liệu, không lấy từ code */
export function docB1(): { ma: string; ten: string }[] {
  const tl = readFileSync("TAI_LIEU_WEB_HOC_TAP.md", "utf8").replace(/\r/g, "");
  const b1 = tl.split(/^## /m).filter((x) => /^B(1|2b)\./.test(x)).join("\n"); // B2b: phần mở rộng 24/12/2026
  return [...b1.matchAll(/^\| *(T[1-5]-\d\d) *\| *([^|]+?) *\|/gm)].map((k) => ({ ma: k[1], ten: k[2] })).sort((a, b) => a.ma.localeCompare(b.ma));
}

export function demBoiCanh(de: string[]): number {
  const nhom: Set<string>[] = [];
  for (const s of new Set(de)) {
    const tu = new Set(s.split(/[^\p{L}\d'-]+/u).filter((x) => /^[\p{Ll}-]+$/u.test(x)));
    const giong = (n: Set<string>) => { const chung = [...tu].filter((x) => n.has(x)).length; return chung / (n.size + tu.size - chung) >= 0.6; };
    if (!nhom.some(giong)) nhom.push(tu);
  }
  return nhom.length;
}

/** Hai câu là một khi bé thấy cùng đề và cùng hình; đề không có số thì xét thêm các thẻ, không kể thứ tự */
const dauVet = (c: CauHoi) => JSON.stringify([c.de, c.hinh, "veTrai" in c && c.veTrai, "luaChon" in c && (c.dang !== "chon" || !/\d/.test(c.de)) && [...c.luaChon].sort()]);

interface KetQuaBai { ma: string; ten: string; soCau: number; soMau: number; khacNhau: number; cauLoi: number; boiCanh?: number; loi: Map<string, string[]> }

function kiemTraBai(ma: string, ten: string): KetQuaBai {
  const kq: KetQuaBai = { ma, ten, soCau: 0, soMau: 0, khacNhau: 0, cauLoi: 0, loi: new Map() };
  const them = (mau: string, ...ds: string[]) => { if (ds.length) kq.loi.set(mau, [...(kq.loi.get(mau) ?? []), ...ds]); };
  const loiBai = (x: string) => { them("(cả bài)", x); kq.cauLoi++; };
  const bo = BO_SINH[ma];
  if (!bo) { loiBai("chưa có bộ sinh đề"); return kq; }
  const dv = new Set<string>(), de: string[] = [];
  for (const muc of MUC) {
    const mau = Object.keys(bo.mau[muc]), soCau = Math.floor(SO_CAU / 3) + (muc <= SO_CAU % 3 ? 1 : 0);
    kq.soMau += mau.length;
    if (!mau.length) { loiBai(`mức ${muc} không có mẫu câu nào`); continue; }
    for (let i = 0; i < soCau; i++) {
      const tenMau = mau[i % mau.length], hat = muc * 1000 + i, loi: string[] = [];
      let moTa = "không sinh được";
      kq.soCau++;
      try {
        const c = bo.sinhDe(hat, muc, tenMau);
        moTa = `${c.de.replace(/\n/g, " ⏎ ")}${"luaChon" in c ? ` (${c.luaChon.join(" | ")})` : ""} → ${JSON.stringify(c.dapAn)}`;
        if (JSON.stringify(c) !== JSON.stringify(bo.sinhDe(hat, muc, tenMau))) loi.push("cùng hạt giống mà ra hai câu khác nhau");
        if (c.maBai !== ma || c.mucDo !== muc || c.mau !== tenMau) loi.push(`ghi sai mã bài, mức độ hay mẫu: ${c.maBai} ${c.mucDo} ${c.mau}`);
        loi.push(...kiemTraCau(c));
        dv.add(dauVet(c)); de.push(c.de);
      } catch (e) { loi.push(`bộ sinh ném lỗi: ${e instanceof Error ? e.message : e}`); }
      if (loi.length) kq.cauLoi++;
      them(`${muc}.${tenMau}`, ...loi.map((x) => `[hạt ${hat}] ${x}\n        đề: ${moTa}`));
    }
  }
  const thua = Object.keys(LOI_GIAI[ma] ?? {}).filter((x) => !MUC.some((m) => bo.mau[m][x]));
  if (thua.length) loiBai(`máy có lời giải cho mẫu không còn tồn tại: ${thua.join(", ")}`);
  if (!BAI[ma]) loiBai("chưa có bài giảng"); else kiemTraBaiGiang(BAI[ma]).forEach(loiBai);
  kq.khacNhau = dv.size;
  if (LOI_VAN.includes(ma)) {
    kq.boiCanh = demBoiCanh(de);
    if (kq.boiCanh < SO_BOI_CANH) loiBai(`mới có ${kq.boiCanh} bối cảnh, cần ít nhất ${SO_BOI_CANH}`);
  }
  return kq;
}

function chay(loc: string[]): number {
  const tatCa = docB1();
  if (tatCa.length < 50) { console.error(`Chỉ đọc được ${tatCa.length} mã bài từ mục B1 của tài liệu.`); return 1; }
  const la = loc.filter((l) => !tatCa.some((b) => b.ma === l || b.ma.startsWith(`${l}-`)));
  if (la.length) { console.error(`Không có bài nào khớp: ${la.join(", ")}`); return 1; }
  const kq = tatCa.filter((b) => !loc.length || loc.some((l) => b.ma === l || b.ma.startsWith(`${l}-`))).map((b) => kiemTraBai(b.ma, b.ten));

  const rong = Math.max(...kq.map((k) => k.ten.length));
  const dong = (...o: (string | number)[]) => console.log([String(o[0]).padEnd(6), String(o[1]).padEnd(rong), ...o.slice(2).map((x) => String(x).padStart(9))].join(" "));
  dong("Mã", "Tên bài", "Số câu", "Số mẫu", "Khác nhau", "Số lỗi", "Bối cảnh");
  for (const k of kq) dong(k.ma, k.ten, k.soCau, k.soMau, k.khacNhau, k.cauLoi, k.boiCanh ?? "");
  for (const k of kq.filter((x) => x.cauLoi)) {
    console.log(`\n${k.ma} ${k.ten}`);
    for (const [mau, loi] of k.loi) {
      console.log(`  mẫu ${mau}: ${loi.length} lỗi`);
      for (const x of loi.slice(0, TOI_DA_VI_DU)) console.log(`    - ${x}`);
    }
  }
  const tong = (f: (k: KetQuaBai) => number) => kq.reduce((a, b) => a + f(b), 0), hong = kq.filter((k) => k.cauLoi);
  const ngoai = loc.length ? [] : Object.keys(BO_SINH).filter((m) => !tatCa.some((b) => b.ma === m));
  if (ngoai.length) console.log(`\nBộ sinh không có trong mục B1: ${ngoai.join(", ")}`);
  console.log(`\nTổng: ${kq.length} bài, ${tong((k) => k.soCau)} câu, ${tong((k) => k.soMau)} mẫu, ${tong((k) => k.cauLoi)} câu lỗi${hong.length ? ` ở ${hong.map((k) => k.ma).join(", ")}` : ""}.`);
  return hong.length || ngoai.length ? 1 : 0;
}

if (process.argv[1]?.replaceAll("\\", "/").endsWith("/kiem-tra-toan.ts")) process.exitCode = chay(process.argv.slice(2));
