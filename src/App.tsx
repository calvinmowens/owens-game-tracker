import { Navigate, Route, Routes } from "react-router-dom";
import { BottomNav } from "./components/BottomNav";
import { ScrollToTop } from "./components/ScrollToTop";
import { AnalyticsScreen } from "./screens/AnalyticsScreen";
import { EditScoreScreen } from "./screens/EditScoreScreen";
import { GamesScreen } from "./screens/GamesScreen";
import { HistoryScreen } from "./screens/HistoryScreen";
import { InProgressScreen } from "./screens/InProgressScreen";
import { ManageGamesScreen } from "./screens/ManageGamesScreen";
import { NewScoreScreen } from "./screens/NewScoreScreen";

export default function App() {
  return (
    <div className="app-shell">
      <ScrollToTop />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<GamesScreen />} />
          <Route path="/in-progress" element={<InProgressScreen />} />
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
