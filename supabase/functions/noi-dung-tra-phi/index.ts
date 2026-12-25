// Gửi bài giảng và câu hỏi của các bài cần gói (mọi môn trừ Toán) cho nhà còn gói hoặc có VIP.
// goi.json do scripts/tach-noi-dung.ts tạo khi build web bán gói: đưa web lên thì phải đưa cả hàm này lên cùng lúc.
import { gioiHan, gopKetQuaRpc, loi, phucVu } from "../_shared/chung.ts";
import goi from "./goi.json" with { type: "json" };

phucVu("noi-dung-tra-phi", async (nc) => {
  let than: { phienBan?: unknown } | null;
  try { than = await nc.req.json(); } catch { throw loi("DU_LIEU_SAI"); }
  if (!than || typeof than !== "object" || (than.phienBan !== undefined && typeof than.phienBan !== "string")) throw loi("DU_LIEU_SAI");
  await gioiHan(nc, "xem_don");
  const { data, error } = await nc.khachNguoiDung.rpc("quyen_dung_cua_toi");
  if (error) throw loi("LOI_MAY_CHU");
  if (gopKetQuaRpc<{ conGoi?: boolean }>(data).conGoi !== true) throw loi("HET_GOI");
  if (than.phienBan === goi.phienBan) return { moi: false };
  return { moi: true, phienBan: goi.phienBan, tep: goi.tep };
});
