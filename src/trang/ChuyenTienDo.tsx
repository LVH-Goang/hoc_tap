import { useEffect, useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { locBeHocThu } from "../luu-tru/hoc-thu";
import type { Be } from "../luu-tru/kieu-luu";
import { useTaiKhoan } from "../tai-khoan";
import { DangTai } from "../thanh-phan/TrangThai";
import { Bt, CanPhien, DongLoi, HopBeTaiKhoanKhac, HopHoi, KhungPhuHuynh, cauLoiApi, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { ConVat } from "../thanh-phan/Ve";
import { useVuon } from "../vuon";
import { CongPhuHuynh, useGiuCong } from "./GocPhuHuynh";

/** Màn hình hỏi chuyển tiến độ học thử trên máy vào tài khoản (C13b, bước cuối của luồng lần đầu) */
export function ChuyenTienDo() {
  useGiuCong();
  return <CanPhien>{() => <CongPhuHuynh gon loiVe><NoiDung /></CongPhuHuynh>}</CanPhien>;
}

function NoiDung() {
  const { dv } = useTaiKhoan();
  const { dsBe, kho, lamMoi, xoaBe } = useVuon();
  const di = useNavigate();
  const daHoi = !!(useLocation().state as { daHoi?: boolean } | null)?.daHoi; // màn Đồng ý đã hỏi về bé của tài khoản khác
  const [dsLucMo] = useState(dsBe); // giữ danh sách lúc mở màn hình, vì xoá xong dsBe thành rỗng
  const [khac, datKhac] = useState<Be[] | null>(null); // bé của tài khoản khác còn trên máy, null là chưa biết
  const [cuaToi, datCuaToi] = useState<Be[]>([]); // bé đã thuộc tài khoản này: không phải bé học thử, không được xoá ở đây
  const [hoiKhac, datHoiKhac] = useState<Be[]>([]);
  const [loi, datLoi] = useState(""), [hoi, datHoi] = useState(false);
  const [daChuyen, datDaChuyen] = useState(false); // lần chuyển lỗi nhưng mọi bé đã vào tài khoản: còn phần chưa gửi
  const { dang, chay } = useDangXuLy();

  const [loiDoc, datLoiDoc] = useState(false), [lanDoc, datLanDoc] = useState(0);
  useEffect(() => {
    let con = true;
    datLoiDoc(false);
    // Đọc "của tôi" trước, rồi mới "của người khác" (khac đổi khỏi null thì màn hình mới dựng).
    // Một trong hai đọc lỗi thì chưa biết bé là của ai: không liệt kê, kẻo chuyển hay xoá nhầm bé của nhà khác.
    void dv.beCuaTaiKhoanNay(kho()).then((k) => { if (con) datCuaToi(k); }).then(() => dv.beCuaTaiKhoanKhac(kho())).then((k) => { if (!con) return; datKhac(k); if (k.length && !daHoi) datHoiKhac(k); }, () => { if (con) datLoiDoc(true); });
    return () => { con = false; };
  }, [dv, kho, daHoi, lanDoc]);

  if (khac === null && loiDoc) return (
    <KhungPhuHuynh tieuDe="Chưa đọc được hồ sơ bé" lop="ph-vao">
      <div className="khung-ph">
        <DongLoi>Máy chưa đọc được các bé trên máy này là của tài khoản nào nên chưa chuyển gì. Dữ liệu vẫn còn nguyên.</DongLoi>
        <button type="button" className="nut chinh" onClick={() => datLanDoc((x) => x + 1)}>Thử lại</button>
        <button type="button" className="nut phu" onClick={() => di("/", { replace: true })}>Để sau, giữ trên máy</button>
      </div>
    </KhungPhuHuynh>
  );
  if (khac === null) return <DangTai />;
  // Chỉ bé học thử thật mới được liệt kê và chuyển. Bé của tài khoản khác không phải bé học thử.
  const hocThu = dsLucMo.filter((b) => !khac.some((k) => k.id === b.id) && !cuaToi.some((k) => k.id === b.id));
  if (!hocThu.length && !hoiKhac.length && !loi) return <Navigate to="/" replace />;

  /** Sau khi xử lý bé của tài khoản khác: không còn bé học thử thì kéo bé của tài khoản về rồi vào */
  async function xongHoiKhac() {
    if (!hocThu.length) { await Promise.race([dv.dongBoNgay(kho()).catch(() => null), new Promise((x) => setTimeout(x, 8000))]); await lamMoi(); }
    datHoiKhac([]);
  }
  /** Xoá lần lượt. Máy không ghi được thì báo và trả false, không coi là đã xoá. */
  async function xoaCac(ds: Be[]) {
    datLoi("");
    try { for (const b of ds) await xoaBe(b.id); return true; }
    catch { datLoi("Máy không ghi được dữ liệu nên chưa xoá được. Bé vẫn còn trên máy này."); return false; }
  }
  async function chuyen() {
    datLoi("");
    await chay(async () => {
      const r = await dv.chuyenTienDoThu(kho());
      // Dữ liệu sai thì câu của lớp đồng bộ nói rõ bé nào vướng gì, câu chung không nói được
      if (!r.ok) {
        datLoi(r.loi.ma === "DU_LIEU_SAI" ? r.loi.thongBao : cauLoiApi(r.loi));
        // Chuyển dở: bé đã vào tài khoản không còn là bé học thử, bỏ khỏi danh sách (và khỏi nút Không chuyển)
        const nay = await dv.beCuaTaiKhoanNay(kho()).catch(() => cuaToi);
        datCuaToi(nay);
        datDaChuyen(hocThu.every((b) => nay.some((x) => x.id === b.id)));
        await lamMoi();
        return;
      }
      await lamMoi();
      di("/", { replace: true });
    });
  }
  async function khongChuyen() {
    await chay(async () => {
      // Chỉ xoá từng bé học thử; không xoá cả kho vì có thể còn bé của tài khoản khác hoặc bé của tài khoản này chưa gửi hết.
      // Đọc lại chủ của từng bé ngay trước khi xoá: chuyển lỗi một phần thì có bé đã vào tài khoản, xoá là mất cả trên máy chủ
      const xong = await xoaCac(await locBeHocThu(dv, kho(), hocThu));
      datHoi(false);
      if (!xong) return;
      di("/ho-so-be", { replace: true });
    });
  }

  if (!hocThu.length && !hoiKhac.length && daChuyen) {
    return (
      <KhungPhuHuynh tieuDe="Đã chuyển, còn phần chưa gửi" lop="ph-vao">
        <div className="khung-ph">
          <DongLoi>{loi}</DongLoi>
          <button className="nut chinh" onClick={() => di("/", { replace: true })}>Vào học, gửi sau</button>
        </div>
      </KhungPhuHuynh>
    );
  }

  // Không có bé học thử mà xoá bé của tài khoản khác bị hỏng: chỉ còn việc báo và cho thử lại
  if (!hocThu.length && !hoiKhac.length) {
    return (
      <KhungPhuHuynh tieuDe="Chưa xoá được" lop="ph-vao">
        <div className="khung-ph">
          <DongLoi>{loi}</DongLoi>
          <button className="nut chinh" onClick={() => { datLoi(""); datHoiKhac(khac); }}>Thử lại</button>
          <button className="nut phu" onClick={() => di("/", { replace: true })}>Để sau, giữ trên máy</button>
        </div>
      </KhungPhuHuynh>
    );
  }

  return (
    <KhungPhuHuynh tieuDe="Chuyển tiến độ học thử vào tài khoản?" lop="ph-vao" moTa="Máy này đã có bé học thử. Chuyển vào tài khoản để không mất những gì bé đã học.">
      <div className="khung-ph">
        <ul className="ds-be-ph" aria-label="Các bé trên máy này">
          {hocThu.map((b) => <li key={b.id}><ConVat ma={b.conVat} co={48} /><span><b>{b.bietDanh}</b> · Lớp {b.lop}</span></li>)}
        </ul>
        {loi && <DongLoi>{loi}</DongLoi>}
        <button className="nut chinh" disabled={dang} onClick={chuyen}>{dang ? "Đang chuyển…" : "Chuyển vào tài khoản"}</button>
        <button className="nut phu" disabled={dang} onClick={() => datHoi(true)}>Không chuyển</button>
        <button className="nut phu" disabled={dang} onClick={() => di("/", { replace: true })}>Để sau, giữ trên máy</button>
      </div>
      <HopHoi mo={hoi} tieuDe="Xoá tiến độ học thử trên máy này?" onDong={() => datHoi(false)}>
        <p>Tiến độ học thử trên máy này sẽ bị xoá. Bé sẽ bắt đầu lại từ đầu trong tài khoản.</p>
        <div className="hang-nut doc">
          <button className="nut chinh" autoFocus onClick={() => datHoi(false)}>Giữ lại tiến độ</button>
          <button className="nut nguy" disabled={dang} onClick={khongChuyen}><Bt ten="canh-bao" />{dang ? "Đang xoá…" : "Xoá tiến độ trên máy"}</button>
        </div>
      </HopHoi>
      <HopBeTaiKhoanKhac ds={hoiKhac} dang={dang} onXoa={() => chay(async () => { if (await xoaCac(hoiKhac)) await xongHoiKhac(); else datHoiKhac([]); })} onGiu={() => chay(xongHoiKhac)} />
    </KhungPhuHuynh>
  );
}
