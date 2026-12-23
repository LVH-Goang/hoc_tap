import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/** Tạo sw.js lưu sẵn mọi file của web để học được khi mất mạng */
function ngoaiTuyen() {
  let goc = "";
  return {
    name: "ngoai-tuyen",
    apply: "build" as const,
    // Thư mục đóng gói có thể khác "dist" (bản nối máy chủ dùng --outDir), nên lấy đúng theo cấu hình đang chạy
    configResolved(c: { root: string; build: { outDir: string } }) { goc = resolve(c.root, c.build.outDir); },
    closeBundle() {
      const tep = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? tep(p) : [p]; });
      const ds = tep(goc).filter((p) => !p.endsWith("sw.js")).sort();
      const bam = createHash("sha256");
      for (const p of ds) bam.update(p).update(readFileSync(p));
      const duong = ["./", ...ds.map((p) => `./${relative(goc, p).replaceAll("\\", "/")}`)];
      writeFileSync(join(goc, "sw.js"), `const KHO = "khu-vuon-${bam.digest("hex").slice(0, 12)}";
const TEP = ${JSON.stringify(duong)};
self.addEventListener("install", (e) => e.waitUntil(caches.open(KHO).then((c) => c.addAll(TEP)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("khu-vuon-") && k !== KHO).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true, ignoreVary: true }).then((r) => r || fetch(e.request).catch(() => e.request.mode === "navigate" ? caches.match("./", { ignoreVary: true }) : Response.error())));
});
`);
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), ngoaiTuyen()],
  build: { chunkSizeWarningLimit: 1200 },
  test: { include: ["tests/**/*.test.ts"] },
});
