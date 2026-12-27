import { Navigate, useParams } from "react-router-dom";

export default function ScorecardPage() {
  const { matchId } = useParams();
  return <Navigate replace to={"/matches/" + encodeURIComponent(matchId) + "?tab=scorecard"} />;
}
