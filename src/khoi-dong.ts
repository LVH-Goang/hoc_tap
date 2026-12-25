/**
 * Cửa vào của bản BÁN GÓI (vite.config.ts đổi index.html sang file này; bản miễn phí vào thẳng main.tsx).
 * Lấy nội dung trả phí đã cất trên máy ra trước, rồi mới dựng web, vì src/noi-dung dựng danh sách câu hỏi ngay lúc nạp.
 * Quá 3 giây không đọc được thì vẫn vào: bài cần gói sẽ tải lại từ máy chủ.
 */
import { docGoiNoiDung } from "./luu-tru/noi-dung-tra-phi";

async function vao() {
  globalThis.__goiNoiDung = (await Promise.race([docGoiNoiDung(), new Promise<null>((x) => setTimeout(() => x(null), 3000))])) ?? undefined;
  try { await import("./main"); } catch {
    const p = document.createElement("p"), nut = document.createElement("button");
    p.textContent = "Chưa mở được web. Em nhờ người lớn xem mạng rồi bấm mở lại nhé. "; nut.textContent = "Mở lại"; nut.onclick = () => location.reload();
    p.style.cssText = "max-width:24em;margin:20vh auto;padding:0 16px;font:20px/1.5 sans-serif;text-align:center"; nut.style.cssText = "min-height:48px;padding:0 24px;font:inherit";
    p.append(nut); document.getElementById("goc")?.replaceChildren(p);
  }
}
void vao();
