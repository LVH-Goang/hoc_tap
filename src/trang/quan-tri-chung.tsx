import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router";
import type { KetQuaApi, LoiApi } from "../luu-tru/tai-khoan";
import type { DongNhatKy } from "../luu-tru/thanh-toan";
import { gioViet } from "../thanh-phan/GoiHoc";
import { DongLoi, HopHoi, ONhapChu, cauLoiApi, denOLoi, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";

/** Phần dùng chung của các màn quản trị: câu lỗi, hộp hỏi kèm lý do, dòng nhật ký, xuất file Excel. */

/** Hết phiên thì về màn đăng nhập quản trị; lỗi khác trả câu để hiện. Máy chủ báo dữ liệu sai thì câu của máy chủ nói rõ hơn. */
export function useLoiQuanTri() {
  const di = useNavigate();
  return useCallback((l: LoiApi): string => {
    if (l.ma === "HET_PHIEN") { di("/quan-tri", { replace: true }); return ""; }
    return l.ma === "DU_LIEU_SAI" && l.thongBao ? l.thongBao : cauLoiApi(l);
  }, [di]);
}

const VIEC: Record<string, string> = {
  "cap-tai-khoan": "Cấp tài khoản", "dat-lai-mat-khau": "Đặt lại mật khẩu", "bat-vip": "Bật VIP", "tat-vip": "Bỏ VIP",
  "khoa-tai-khoan": "Khoá tài khoản", "mo-khoa": "Mở khoá tài khoản", "xoa-tai-khoan": "Xoá tài khoản", "sua-ghi-chu": "Sửa ghi chú",
  "cap-goi": "Cấp gói", "cap-goi-bi-tu-choi": "Cấp gói, bị từ chối", "xu-ly-khoan": "Xử lý khoản tiền", "hoan-tien": "Hoàn tiền", "sua-goi": "Sửa gói học", "trao-thuong": "Trao thưởng tháng",
  "duyet-bai": "Duyệt hoặc trả lại bài", "xu-ly-bao-cau": "Xem xong câu bị báo", "them-ma-xac-thuc": "Thêm điện thoại xác thực", "go-ma-xac-thuc": "Gỡ điện thoại xác thực", "dang-thong-bao": "Đăng thông báo", "go-thong-bao": "Gỡ thông báo", "dang-nhap-quan-tri": "Đăng nhập quản trị", "nhap-de": "Nhập đề", "xoa-de": "Xoá đề",
};
export const tenViec = (ma: string) => VIEC[ma] ?? ma;

export function DsNhatKy({ ds, anVe }: { ds: DongNhatKy[]; /** Đang ở trang của đúng nhà đó: khỏi nhắc tên */ anVe?: boolean }) {
  return (
    <ul className="qt-nk">
      {ds.map((d) => (
        <li key={d.id}>
          <time dateTime={d.luc}>{gioViet(d.luc)}</time>
          <div><b>{tenViec(d.hanhDong)}</b>{!anVe && d.ve && d.hanhDong !== "dang-nhap-quan-tri" && <span>: {d.ve}</span>}{d.lyDo && <p>{d.hanhDong === "xu-ly-bao-cau" ? "Ghi chú" : "Lý do"}: {d.lyDo}</p>}<span className="tt-nho">{d.ten}</span></div>
        </li>
      ))}
    </ul>
  );
}

const LY_DO_TOI_THIEU = 10;
/** Hộp hỏi cho việc có hệ quả: lý do bắt buộc (vào nhật ký), việc không lấy lại được thì phải gõ đúng tên. */
export function HopLyDo({ mo, tieuDe, nut, dangLam, viDu, goTen, nguy, onDong, onLam, children }: {
  mo: boolean; tieuDe: string; nut: string; dangLam: string; viDu: string; goTen?: string; nguy?: boolean; onDong: () => void;
  onLam: (lyDo: string, tenDaGo: string) => Promise<KetQuaApi<unknown>>; children?: ReactNode;
}) {
  const [lyDo, datLyDo] = useState(""), [ten, datTen] = useState(""), [loiLyDo, datLoiLyDo] = useState(""), [loiTen, datLoiTen] = useState(""), [loi, datLoi] = useState("");
  const { dang, chay } = useDangXuLy(), xemLoi = useLoiQuanTri();
  useEffect(() => { if (mo) { datLyDo(""); datTen(""); datLoiLyDo(""); datLoiTen(""); datLoi(""); } }, [mo]);
  async function gui(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const lt = goTen !== undefined && ten.trim() !== goTen ? "Tên chưa khớp" : "", ll = lyDo.trim().length < LY_DO_TOI_THIEU ? `Ghi lý do ít nhất ${LY_DO_TOI_THIEU} chữ cái` : "";
    datLoiTen(lt); datLoiLyDo(ll); datLoi("");
    if (lt || ll) { denOLoi(e); return; }
    await chay(async () => {
      const r = await onLam(lyDo.trim(), ten.trim()).catch(() => null);
      if (!r?.ok) datLoi(r ? xemLoi(r.loi) : "Chưa làm được. Thử lại sau ít phút nhé.");
    });
  }
  return (
    <HopHoi mo={mo} tieuDe={tieuDe} onDong={() => { if (!dang) onDong(); }}>
      <form className="tt-hop-khoan" onSubmit={(e) => void gui(e)} noValidate>
        {children}
        {goTen !== undefined && <ONhapChu nhan={`Gõ lại ${goTen} để xác nhận`} name="ten-xac-nhan" autoComplete="off" autoCapitalize="none" spellCheck={false} value={ten} onChange={(e) => { datTen(e.target.value); datLoiTen(""); }} loi={loiTen} />}
        <ONhapChu nhan="Lý do (bắt buộc)" goiY={viDu} name="ly-do" autoComplete="off" maxLength={500} value={lyDo} onChange={(e) => { datLyDo(e.target.value); datLoiLyDo(""); }} loi={loiLyDo} />
        {loi && <DongLoi>{loi}</DongLoi>}
        <p className="tt-nho">{giu("Việc này được ghi vào nhật ký kèm tên bạn.")}</p>
        <div className="hang-nut doc">
          <button className={`nut ${nguy ? "nguy" : "chinh"}`} disabled={dang}>{dang ? dangLam : nut}</button>
          <button type="button" className="nut" disabled={dang} onClick={onDong}>Để nguyên</button>
        </div>
      </form>
    </HopHoi>
  );
}

/** Một ô của file: số để nguyên; dãy số dài (số điện thoại) giữ số 0 đầu; chữ bắt đầu bằng = + - @ không được chạy thành công thức. */
export function oExcel(v: string | number): string {
  if (typeof v === "number") return String(v);
  const s = v.replace(/[\t\r\n]+/g, " ").trim();
  if (/^\d{8,}$/.test(s)) return `"=""${s}"""`;
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
}
/** Tải bảng về máy. UTF-16 ngăn cách bằng dấu tab: Excel mở thẳng, đúng dấu tiếng Việt, không phụ thuộc máy đặt dấu phẩy hay chấm phẩy. */
export function xuatExcel(ten: string, dong: (string | number)[][]) {
  const chu = "\ufeff" + dong.map((d) => d.map(oExcel).join("\t")).join("\r\n");
  const url = URL.createObjectURL(new Blob([Uint16Array.from(chu, (c) => c.charCodeAt(0))], { type: "text/csv;charset=utf-16le" }));
  const a = document.createElement("a");
  a.href = url; a.download = `${ten}-${new Date().toLocaleDateString("sv")}.csv`; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
