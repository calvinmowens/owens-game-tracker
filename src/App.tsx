import { Navigate, Route, Routes } from "react-router-dom";
import { BottomNav } from "./components/BottomNav";
import { ScrollToTop } from "./components/ScrollToTop";
import { AnalyticsScreen } from "./screens/AnalyticsScreen";
import { EditScoreScreen } from "./screens/EditScoreScreen";
import { HistoryScreen } from "./screens/HistoryScreen";
import { LogScreen } from "./screens/LogScreen";
import { ManageGamesScreen } from "./screens/ManageGamesScreen";
import { NewScoreScreen } from "./screens/NewScoreScreen";

export default function App() {
  return (
    <div className="app-shell">
      <ScrollToTop />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<LogScreen />} />
          <Route path="/log/:gameId" element={<NewScoreScreen />} />
          <Route path="/analytics" element={<AnalyticsScreen />} />
          <Route path="/history" element={<HistoryScreen />} />
          <Route path="/history/:scoreId/edit" element={<EditScoreScreen />} />
          <Route path="/games" element={<ManageGamesScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <BottomNav />
    </div>
  );
}
