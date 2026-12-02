import { Routes, Route, Navigate } from "react-router-dom";
import PrototypePage from "./pages/PrototypePage";
import ApiStatusPage from "./pages/ApiStatusPage";

export default function App() {
  return (
    <Routes>
      {/* Exact visual reference: the supplied GoTogether.html prototype */}
      <Route path="/" element={<PrototypePage />} />
      <Route path="/api-status" element={<ApiStatusPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}