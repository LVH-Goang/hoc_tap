import type { TienDo } from "../luu-tru/kieu-luu";

const lonHon = (a: number, b: number) => (a >= b ? a : b);

/**
 * Gộp tiến độ của cùng một bé từ hai máy (C13, mục Đồng bộ: "không lấy máy này đè máy kia").
 * `may` là bản trên máy đang dùng: lượt đang làm dở (luot, luotCuoi, luotDo) luôn giữ của máy này.
 * Đồ trang trí: món đã đổi lấy hợp của hai máy; cách bày (dangBay) giữ của máy này, máy này chưa có thì lấy của máy kia.
 * `khac` là bản của máy khác lấy từ máy chủ.
 *
 * Mục ôn: máy đã cho "xong" một mục thì ghi ngày vào onXong; bản cũ của mục đó (hẹn ôn không muộn hơn ngày xong) không sống lại.
 * Làm sai lại sau đó thì mục mới hẹn muộn hơn nên vẫn được giữ.
 *
 * Hàm thuần, chạy lại nhiều lần ra cùng kết quả, và gop(a,b) với gop(b,a) giống nhau ở mọi trường trừ lượt đang làm.
 * Giới hạn đã biết: số sao gộp bằng cách lấy số lớn hơn, không cộng, vì chưa có sổ ghi sao tách theo máy.
 * Hai máy cùng kiếm sao trong lúc mất mạng thì tổng sao có thể thấp hơn thực tế; câu trả lời và bài vững thì không mất.
 */
export function gopTienDo(may: TienDo, khac: TienDo): TienDo {
  if (may.beId !== khac.beId) return may;
  const bai: TienDo["bai"] = {};
  for (const ma of new Set([...Object.keys(may.bai), ...Object.keys(khac.bai)])) {
    const a = may.bai[ma], b = khac.bai[ma];
    if (!a || !b) { bai[ma] = { ...(a ?? b)!, ngayDat: [...(a ?? b)!.ngayDat] }; continue; }
    const diem = a.diemGanNhat === null ? b.diemGanNhat : b.diemGanNhat === null ? a.diemGanNhat
      : a.soLuot !== b.soLuot ? (a.soLuot > b.soLuot ? a.diemGanNhat : b.diemGanNhat) : lonHon(a.diemGanNhat, b.diemGanNhat);
    bai[ma] = { daHocGiang: a.daHocGiang || b.daHocGiang, soLuot: lonHon(a.soLuot, b.soLuot), diemGanNhat: diem, ngayDat: [...new Set([...a.ngayDat, ...b.ngayDat])].sort() };
  }
  const onXong: Record<string, string> = { ...may.onXong };
  for (const [k, d] of Object.entries(khac.onXong ?? {})) if (!onXong[k] || d > onXong[k]) onXong[k] = d;
  const on: TienDo["on"] = {};
  for (const k of new Set([...Object.keys(may.on), ...Object.keys(khac.on)])) {
    const a = may.on[k], b = khac.on[k];
    // Ngày ôn muộn hơn là lần làm mới hơn. Bằng nhau thì giữ bậc thấp hơn để ôn kỹ hơn.
    const chon = !a || !b ? (a ?? b)! : a.ngayOn !== b.ngayOn ? (a.ngayOn > b.ngayOn ? a : b) : a.bac <= b.bac ? a : b;
    if (!onXong[k] || chon.ngayOn > onXong[k]) on[k] = { ...chon };
  }
  const ngay: TienDo["ngay"] = {};
  for (const d of new Set([...Object.keys(may.ngay), ...Object.keys(khac.ngay)])) {
    const a = may.ngay[d], b = khac.ngay[d];
    ngay[d] = { soCau: lonHon(a?.soCau ?? 0, b?.soCau ?? 0), giay: lonHon(a?.giay ?? 0, b?.giay ?? 0) };
  }
  const gop: TienDo = { ...may, sao: lonHon(may.sao, khac.sao), bai, on, ngay };
  if (Object.keys(onXong).length) gop.onXong = onXong;
  const a = may.trangTri, b = khac.trangTri;
  if (a || b) gop.trangTri = { daDoi: [...new Set([...(a?.daDoi ?? []), ...(b?.daDoi ?? [])])].sort(), dangBay: [...(a ?? b)!.dangBay] };
  return gop;
}

/** Gọi ở chỗ ghi tiến độ: mục ôn vừa biến khỏi `on` là đã xong, ghi ngày để gộp hai máy không đưa nó trở lại */
export function ghiOnXong(cu: TienDo, moi: TienDo, homNay: string): TienDo {
  const xong = Object.keys(cu.on).filter((k) => !(k in moi.on));
  return xong.length ? { ...moi, onXong: { ...moi.onXong, ...Object.fromEntries(xong.map((k) => [k, homNay])) } } : moi;
}
