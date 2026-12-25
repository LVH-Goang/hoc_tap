// Chạy vitest với thư mục hiện hành viết hoa ổ đĩa. Trên Windows, mở từ "d:\..." (chữ thường, như VS Code hay làm)
// thì vitest bị nạp hai lần dưới hai đường dẫn "d:" và "D:", mọi file test hỏng với "reading 'config'".
import { spawnSync } from "node:child_process";
const goc = process.cwd().replace(/^[a-z]:/, (o) => o.toUpperCase());
const r = spawnSync(process.execPath, ["node_modules/vitest/vitest.mjs", "run", ...process.argv.slice(2)], { cwd: goc, stdio: "inherit" });
process.exit(r.status ?? 1);
