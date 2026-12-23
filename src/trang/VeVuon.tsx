/** Đường cũ /mon/<môn> (danh sách bài) không còn màn riêng: nhớ môn rồi đưa bé về Vườn. */
import { Navigate } from "react-router";
import type { Mon } from "../noi-dung";
import { useBe } from "../vuon";
import { nhoMon } from "./mon";

export default function VeVuon({ mon }: { mon: Mon }) {
  const { be } = useBe();
  nhoMon(be.id, mon);
  return <Navigate to="/vuon" replace />;
}
