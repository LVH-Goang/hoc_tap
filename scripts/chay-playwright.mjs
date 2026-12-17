// Chạy Playwright với trình duyệt nằm trong node_modules, không cài ra ngoài dự án.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
const cli = createRequire(import.meta.url).resolve("@playwright/test/cli");
const kq = spawnSync(process.execPath, [cli, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: "0" },
});
process.exit(kq.status ?? 1);
