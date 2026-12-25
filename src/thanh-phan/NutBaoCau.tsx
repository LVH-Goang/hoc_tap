import { Link, useLocation, useNavigate } from "react-router";
import type { GuiSangBao, MaCau } from "../luyen-tap/bao-cau";
import { useTaiKhoan } from "../tai-khoan";
import { Bt } from "./PhuHuynh";

/** Lối nhỏ cho phụ huynh ngồi cạnh bé. Sang trang của phụ huynh nên bé bấm nhầm thì dừng ở cổng PIN. Bản không nối máy chủ thì không có. */
/** `xemCach`: khoá của câu đang xem cách làm, ghi vào lịch sử trang để lúc quay lại vẫn ở phần đó, không phải làm lại câu đã thấy đáp án. */
export function NutBaoCau({ cau, traLoi, xemCach }: { cau: MaCau; traLoi: string; xemCach?: string }) {
  const { dv } = useTaiKhoan(), o = useLocation(), di = useNavigate();
  if (!dv.coBackend) return null;
  const state: GuiSangBao = { cau: { maBai: cau.maBai, mau: cau.mau, mucDo: cau.mucDo, hat: cau.hat }, traLoi };
  return <Link className="nut-bao-cau" to="/phu-huynh/bao-cau" state={state} onClick={xemCach ? () => void di(o.pathname, { replace: true, state: { ...o.state, xemCach } }) : undefined}><Bt ten="canh-bao" co={18} />Ba mẹ thấy câu này sai?</Link>;
}
