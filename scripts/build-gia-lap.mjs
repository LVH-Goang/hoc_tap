// Build có bật cổng thanh toán giả lập, chỉ để test trình duyệt và xem giao diện. Không dùng cho bản phát hành.
// Để ở dist-thu: ai chạy `npm run build` giữa lúc test thì test không hỏng theo.
// Bỏ qua file .env của máy (nối Supabase, bật bán gói) để kết quả test không phụ thuộc vào nó.
import { spawnSync } from "node:child_process";
const kq = spawnSync("npm run build -- --outDir dist-thu", { stdio: "inherit", shell: true, env: { ...process.env, VITE_SUPABASE_URL: "", VITE_SUPABASE_ANON_KEY: "", VITE_BAT_THANH_TOAN: "", VITE_THANH_TOAN_GIA_LAP: "1" } });
process.exit(kq.status ?? 1);
