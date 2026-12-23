// Build có bật cổng thanh toán giả lập, chỉ để test trình duyệt và xem giao diện. Không dùng cho bản phát hành.
import { spawnSync } from "node:child_process";
const kq = spawnSync("npm run build", { stdio: "inherit", shell: true, env: { ...process.env, VITE_THANH_TOAN_GIA_LAP: "1" } });
process.exit(kq.status ?? 1);
