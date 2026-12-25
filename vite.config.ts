import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";
import { docCacTep, ghiGoi, maBiLo, tachNoiDung } from "./scripts/tach-noi-dung.ts";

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
      const duong = ["/", ...ds.map((p) => `/${relative(goc, p).replaceAll("\\", "/")}`)];
      writeFileSync(join(goc, "sw.js"), `const KHO = "khu-vuon-${bam.digest("hex").slice(0, 12)}";
const TEP = ${JSON.stringify(duong)};
self.addEventListener("install", (e) => e.waitUntil(caches.open(KHO).then((c) => c.addAll(TEP)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith("khu-vuon-") && k !== KHO).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // Mọi màn hình (/vuon, /bai/T3-01...) đều là trang gốc: lấy bản đã lưu, nên mở thẳng hay tải lại lúc mất mạng vẫn được
  e.respondWith(caches.match(e.request, { ignoreSearch: true, ignoreVary: true })
    .then((r) => r || (e.request.mode === "navigate" ? caches.match("/", { ignoreVary: true }) : undefined))
    .then((r) => r || fetch(e.request)));
});
`);
    },
  };
}

/** Bản bán gói: không đóng bài trả phí vào web, để chúng cho Edge Function noi-dung-tra-phi. Xem scripts/tach-noi-dung.ts. */
function noiDungTraPhi() {
  let canTach = false, kq: ReturnType<typeof tachNoiDung> | null = null, thuMuc = "";
  return {
    name: "noi-dung-tra-phi",
    apply: "build" as const,
    enforce: "pre" as const,
    configResolved(c: { root: string; mode: string; envDir: string | false }) {
      const e = loadEnv(c.mode, c.envDir || c.root, "VITE_");
      // Phải giống hệt TACH_NOI_DUNG trong src/luu-tru/bat-thanh-toan.ts
      canTach = e.VITE_BAT_THANH_TOAN?.trim() === "1" && e.VITE_THANH_TOAN_GIA_LAP !== "1" && Boolean(e.VITE_SUPABASE_URL && e.VITE_SUPABASE_ANON_KEY);
      thuMuc = resolve(c.root, "src/noi-dung");
    },
    buildStart() {
      if (!canTach) return;
      kq = tachNoiDung(docCacTep(thuMuc)); ghiGoi(kq.goi);
      console.log(`Nội dung trả phí phiên bản ${kq.goi.phienBan}: để ở Edge Function noi-dung-tra-phi, không đóng vào web.`);
    },
    // Chỉ bản bán gói mới phải đọc nội dung đã cất trước khi dựng web; bản miễn phí vào thẳng main.tsx như cũ
    transformIndexHtml: { order: "pre" as const, handler: (h: string) => {
      if (!canTach) return h;
      if (!h.includes("/src/main.tsx")) throw new Error("index.html không còn trỏ tới /src/main.tsx");
      return h.replace("/src/main.tsx", "/src/khoi-dong.ts");
    } },
    load(id: string) {
      const p = id.split("?")[0];
      const f = kq && p.endsWith(".json") && resolve(dirname(p)) === thuMuc ? kq.congKhai.get(basename(p, ".json")) : undefined;
      return f && JSON.stringify(f);
    },
    generateBundle(_: unknown, bo: Record<string, { type: string; code?: string; source?: string | Uint8Array }>) {
      if (!kq) return;
      const lo = Object.values(bo).flatMap((f) => maBiLo(f.type === "chunk" ? f.code ?? "" : typeof f.source === "string" ? f.source : "", kq!.goi, kq!.congKhai));
      if (lo.length) throw new Error(`Bài trả phí còn lọt vào web: ${lo.length} câu, ví dụ ${lo.slice(0, 5).join(", ")}`);
    },
  };
}

export default defineConfig({
  base: "/",
  plugins: [noiDungTraPhi(), react(), ngoaiTuyen()],
  build: { chunkSizeWarningLimit: 1200 },
  test: { include: ["tests/**/*.test.ts"] },
});
