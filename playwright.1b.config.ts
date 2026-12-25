import { defineConfig } from "@playwright/test";
// Test trình duyệt cho bản CÓ backend (chặng 1B). Bản này build riêng ra dist-1b với VITE_SUPABASE_URL trỏ tới Supabase chạy trên máy.
// Chạy bằng `npm run test:e2e-1b` (scripts/chay-1b.mjs lấy khoá thử từ `supabase status`, build rồi gọi Playwright với cấu hình này).
export default defineConfig({
  // Bản bán gói khoá phần lớn bài nên chạy riêng: BAN_GOI=1 node scripts/chay-1b.mjs
  ...(process.env.THU_KHOA_BAO ? { testMatch: "mua-goi.spec.ts" } : { testIgnore: "mua-goi.spec.ts" }),
  testDir: "e2e-1b", timeout: 120_000, fullyParallel: false, workers: 1, reporter: "list",
  use: { actionTimeout: 10_000, navigationTimeout: 20_000, baseURL: "http://localhost:4318", locale: "vi-VN", viewport: { width: 390, height: 844 } },
  // --bypass-lock: bộ e2e thường chạy cùng lúc được, vì khác thư mục (dist-thu) và khác cổng (4317)
  webServer: { command: "npx vite preview --outDir dist-1b --port 4318 --strictPort --bypass-lock", url: "http://localhost:4318", reuseExistingServer: false },
});
