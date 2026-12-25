import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import type { DsThuong, UngVien } from "../luu-tru/thanh-toan";
import { useQuanTri } from "../thanh-toan";
import { DangTaiKhung, LoiTai, ngayViet } from "../thanh-phan/GoiHoc";
import { NhomChon } from "../thanh-phan/NhomChon";
import { DongLoi, DongThanhCong, HopHoi, cauLoiApi, giu, useDangXuLy } from "../thanh-phan/PhuHuynh";
import { cachThang, tenThang } from "../luyen-tap/thang-cham-hoc";
import { KhungQuanTri } from "./QuanTriKhung";
import "./thanh-toan.css";
import "./thuong.css";

/** Quản trị chọn mỗi khối một bé trong số bé học đủ 12 ngày của tháng. Quà là 30 ngày học hết mọi bài. Đường dẫn: /quan-tri/thuong */
export default function QuanTriThuong() {
  return <KhungQuanTri tieuDe="Thưởng tháng" moTa="Mỗi khối chọn một bé học đủ 12 ngày. Quà là 30 ngày học hết mọi bài." chiQuanTri>{() => <NoiDung />}</KhungQuanTri>;
}

function NoiDung() {
  const qt = useQuanTri(), di = useNavigate();
  const cacThang = [3, 2, 1, 0].map((n) => cachThang(new Date(), n));
  const [thang, datThang] = useState(cacThang[2]);
  const [d, datD] = useState<(DsThuong & { thang: string }) | null>(null), [loi, datLoi] = useState("");
  const [chon, datChon] = useState<UngVien | null>(null), [loiTrao, datLoiTrao] = useState(""), [xong, datXong] = useState("");
  const { dang, chay } = useDangXuLy();
  const tai = useCallback(async (t: string) => {
    datLoi("");
    const r = await qt.dsThuong(t);
    if (r.ok) datD({ ...r.gt, thang: t }); else if (r.loi.ma === "HET_PHIEN") di("/quan-tri", { replace: true }); else datLoi(cauLoiApi(r.loi));
  }, [qt, di]);
  useEffect(() => { datXong(""); void tai(thang); }, [tai, thang]);

  const trao = () => void chay(async () => {
    if (!chon) return;
    datLoiTrao("");
    const r = await qt.traoThuong(thang, chon.beId);
    if (!r.ok) { datLoiTrao(r.loi.ma === "DU_LIEU_SAI" ? r.loi.thongBao : cauLoiApi(r.loi)); return; }
    datXong(`Đã trao cho ${chon.ten} · ${chon.ma}, lớp ${chon.lop}. Nhà của bé học hết mọi bài đến ${ngayViet(r.gt.hetHanLuc)}.`);
    datChon(null);
    await tai(thang);
  });
  const co = d?.thang === thang ? d : null; // đổi tháng thì không để danh sách của tháng cũ nằm dưới nhãn tháng mới
  return (
    <>
      <div className="tt-cot-ds">
        <NhomChon nhan="Chọn tháng" giaTri={thang} onChon={datThang} muc={cacThang.map((t) => ({ giaTri: t, noiDung: `Tháng ${Number(t.slice(5))}`, tenDayDu: tenThang(t) }))} />
        {xong && <DongThanhCong>{xong}</DongThanhCong>}
        {loi ? <LoiTai chu={loi} onThuLai={() => void tai(thang)} /> : !co ? <DangTaiKhung chu="Đang tính ngày học…" /> : <>
          {!co.daHet && <p className="dong-bo"><span>{giu(`${tenThang(thang)} chưa hết. Xem trước được, đầu tháng sau mới trao.`)}</span></p>}
          {[1, 2, 3, 4, 5].map((lop) => {
            const ds = co.ungVien.filter((u) => u.lop === lop), da = co.daTrao.find((x) => x.lop === lop);
            return (
              <section key={lop} className="khung-ph th-khoi" aria-labelledby={`th-${lop}`}>
                <h2 id={`th-${lop}`}>Lớp {lop}{da && <span className="nhan-don" data-kieu="tot">Đã trao</span>}</h2>
                {da ? <p><b>{da.ten} · {da.ma}</b>, học {da.soNgay} ngày.</p> : ds.length === 0 ? <p>Chưa có bé nào đủ 12 ngày và đăng ký tham gia.</p> : (
                  <ul className="th-ung">{ds.map((u) => (
                    <li key={u.beId}>
                      <div className="tt-ten-tk"><b>{u.ten} · {u.ma}</b><span>Học {u.soNgay} ngày{u.daThuong > 0 && `, đã được thưởng ${u.daThuong} lần`}</span><span className="tt-nho">Phụ huynh: {[u.taiKhoan, u.lienHe].filter(Boolean).join(", ")}</span></div>
                      {co.daHet && <button type="button" className="nut nho" aria-label={`Trao thưởng cho ${u.ten} ${u.ma}`} onClick={() => { datLoiTrao(""); datChon(u); }}>Trao thưởng</button>}
                    </li>))}</ul>)}
              </section>
            );
          })}
        </>}
      </div>
      <aside className="khung-ph tt-cap" aria-label="Lưu ý khi chọn">
        <h2>Trước khi trao</h2>
        <ul className="tt-ds">
          <li><span>{giu("Số ngày học do máy của bé gửi lên, có thể bị sửa. Nên nhắn phụ huynh hỏi thăm trước khi trao.")}</span></li>
          <li><span>{giu("Nhiều bé cùng biệt danh là bình thường. Mã 4 số đi kèm mới phân biệt được.")}</span></li>
          <li><span>{giu("Bé đã được thưởng thì nên nhường bé khác, để nhiều nhà cùng vui.")}</span></li>
        </ul>
        <p className="bc-phu">{giu("Các phụ huynh khác chỉ thấy biệt danh, mã và lớp của bé được thưởng. Tên tài khoản và số Zalo chỉ hiện ở trang này.")}</p>
      </aside>
      <HopHoi mo={chon !== null} tieuDe={`Trao thưởng cho ${chon?.ten ?? ""} · ${chon?.ma ?? ""}?`} onDong={() => { if (!dang) datChon(null); }}>
        <p>{chon && giu(`Lớp ${chon.lop}, ${tenThang(thang).toLowerCase()}, học ${chon.soNgay} ngày. Tài khoản phụ huynh: ${chon.taiKhoan}.`)}</p>
        <p>{giu("Nhà của bé được thêm 30 ngày học hết mọi bài. Mỗi khối mỗi tháng trao một lần, trao rồi không đổi được.")}</p>
        {loiTrao && <DongLoi>{loiTrao}</DongLoi>}
        <div className="hang-nut doc">
          <button type="button" className="nut chinh" autoFocus disabled={dang} onClick={trao}>{dang ? "Đang trao…" : "Trao thưởng"}</button>
          <button type="button" className="nut" disabled={dang} onClick={() => datChon(null)}>Để sau</button>
        </div>
      </HopHoi>
    </>
  );
}
