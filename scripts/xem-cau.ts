// In câu hỏi mẫu để người đọc duyệt: npm run xem-cau -- T1-04 [số câu] [tên file để lưu]
import { writeFileSync } from "node:fs";
import { BO_SINH } from "../src/toan";
import { vietDapAn } from "../src/luyen-tap/cham";
const [ma, soCau = "10", file] = process.argv.slice(2);
const dong: string[] = [], in_ = (s: string) => dong.push(s);
for (const bo of Object.values(BO_SINH).filter((b) => !ma || b.ma.startsWith(ma))) {
  in_(`\n===== ${bo.ma}`);
  for (let i = 0; i < Number(soCau); i++) {
    const c = bo.sinhDe(i + 1, ((i % 3) + 1) as 1 | 2 | 3);
    in_(`${i + 1}. [${c.mucDo}/${c.mau}/${c.dang}] ${c.de.replace(/\n/g, " ⏎ ")}${c.hinh ? `  «${JSON.stringify(c.hinh)}»` : ""}`);
    if ("luaChon" in c) in_(`   ${"veTrai" in c ? c.veTrai.join(" | ") + "  ~  " : ""}${c.luaChon.join(" | ")}`);
    in_(`   → ${vietDapAn(c).replace(/\n/g, "; ")}   ⟨${c.giaiThich.join(" / ")}⟩`);
  }
}
// Tự ghi file thay vì dùng ">", vì PowerShell cũ làm hỏng dấu tiếng Việt
if (file) { writeFileSync(file, `\uFEFF${dong.join("\r\n").trim()}\r\n`); console.log(`Đã lưu vào ${file}`); } else console.log(dong.join("\n"));
