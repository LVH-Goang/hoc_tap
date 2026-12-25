import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e", timeout: 90_000, fullyParallel: true, workers: 4, reporter: "list",
  use: { actionTimeout: 8000, navigationTimeout: 15000, baseURL: "http://localhost:4317", locale: "vi-VN", viewport: { width: 390, height: 844 } },
  webServer: { command: "npx vite preview --outDir dist-thu --port 4317 --strictPort", url: "http://localhost:4317", reuseExistingServer: false },
});
