/** Danh sách trò chơi (C9b) và khung chung của một trò. Màn từng trò nằm trong src/tro-choi/. */
import "./tro-choi.css"; // đứng trước để kiểu riêng của từng trò ghi đè được kiểu khung
import { useState } from "react";
import { Link, Navigate, useParams } from "react-router";
import { ngayCua } from "../luyen-tap/lich-on";
import { hetGio } from "../luyen-tap/luot";
import { DaiTieuDe } from "../thanh-phan/DaiTieuDe";
import { DauVuon } from "../thanh-phan/DauVuon";
import { HetGio } from "../thanh-phan/TrangThai";
import { BieuTuong } from "../thanh-phan/Ve";
import { TRO_CHOI } from "../tro-choi/danh-sach";
import { net } from "../tro-choi/mau";
import { HinhTroChoi, TRANH } from "../tro-choi/tranh";
import { useBe } from "../vuon";

const MON_TRO: Record<string, string> = { "san-chinh-ta": "Tiếng Việt", "xep-cau": "Tiếng Việt", "bat-chu": "Tiếng Anh" };

function useNghi() {
  const { be, td } = useBe();
  // Chỉ xét lúc vào màn: ván đang chơi tự dừng sau câu đang làm, khung không được tháo ngang
  return useState(() => hetGio(be.phutMoiNgay, td, ngayCua(new Date())))[0];
}

export function DanhSachTroChoi() {
  const { be } = useBe();
  const nghi = useNghi();
  const ds = TRO_CHOI.filter((t) => t.lop.includes(be.lop));
  return (
    <main className="trang san co-thanh tro" data-lop={be.lop}>
      <DauVuon />
      {nghi ? <HetGio veVuon /> : <>
        <DaiTieuDe lop="gon" nhan={`Lớp ${be.lop} · Trò chơi`} tieuDe="Con chơi gì nào?" moTa={`${ds.length} trò ngắn, vừa chơi vừa ôn bài.`} hinh={<HinhTroChoi />} />
        <ul className="tro-ds" data-so={ds.length}>
          {ds.map((t) => (
            <li key={t.ma} data-tro={t.ma}>
              <Link to={`/tro-choi/${t.ma}`} className="tro-the">
                <svg className="tro-tranh" viewBox="0 0 240 130" preserveAspectRatio="xMidYMid meet" {...net} aria-hidden="true">{t.tranh ?? TRANH[t.ma]}</svg>
                <span className="tro-chu">
                  <span className="tro-ten"><b>{t.ten}</b><small>{t.moTa}</small></span>
                  <span className="tro-nhan"><span>{MON_TRO[t.ma] ?? "Toán"}</span><span>Lớp {t.lop[0]}–{t.lop[t.lop.length - 1]}</span></span>
                </span>
                <span className="tro-nut" aria-hidden="true">Chơi<BieuTuong ten="toi" co={22} /></span>
                <span className="tro-mui"><BieuTuong ten="toi" co={24} /></span>
              </Link>
            </li>
          ))}
        </ul>
      </>}
    </main>
  );
}

export function MotTroChoi() {
  const { ten = "" } = useParams();
  return <MotTro key={ten} ten={ten} />;
}

function MotTro({ ten }: { ten: string }) {
  const { be } = useBe();
  const nghi = useNghi();
  const tro = TRO_CHOI.find((t) => t.ma === ten && t.lop.includes(be.lop));
  if (!tro) return <Navigate to="/tro-choi" replace />;
  return (
    <main className="trang san co-thanh tro mot-tro" data-lop={be.lop} data-tro={tro.ma}>
      <DauVuon />
      {nghi ? <HetGio veVuon /> : <tro.Man />}
    </main>
  );
}
