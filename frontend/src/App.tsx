import { Navigate, Route, Routes } from "react-router-dom";
import { Navigation } from "./components/Navigation";
import { TrustMarkProvider } from "./context/TrustMarkContext";
import { OverviewPage } from "./pages/Overview";
import { SenderPage } from "./pages/Sender";
import { ReceiverPage } from "./pages/Receiver";
import { SteganalysisPage } from "./pages/SteganalysisPage";
import { QualityPage } from "./pages/QualityPage";
import { MethodologyPage } from "./pages/Methodology";

export default function App() {
  return (
    <TrustMarkProvider>
      <div className="app-layout">
        <Navigation />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace />} />
            <Route path="/home" element={<OverviewPage />} />
            <Route path="/overview" element={<Navigate to="/home" replace />} />

            <Route path="/hide" element={<SenderPage />} />
            <Route path="/embed" element={<Navigate to="/hide" replace />} />
            <Route path="/send" element={<Navigate to="/hide" replace />} />

            <Route path="/extract" element={<ReceiverPage />} />
            <Route path="/receive" element={<Navigate to="/extract" replace />} />

            <Route path="/quality" element={<QualityPage />} />

            <Route path="/steganalysis" element={<SteganalysisPage />} />
            <Route path="/analyze" element={<Navigate to="/steganalysis" replace />} />

            <Route path="/about" element={<MethodologyPage />} />
            <Route path="/methodology" element={<Navigate to="/about" replace />} />

            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </main>
      </div>
    </TrustMarkProvider>
  );
}
