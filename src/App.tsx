import { Link, Route, Routes } from "react-router-dom";
import AppFooter from "./components/AppFooter";
import AdminPage from "./pages/AdminPage";
import MapPage from "./pages/MapPage";

export default function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">GPS ルート地図</p>
          <h1>gps-plot-map-render</h1>
        </div>
        <nav className="app-nav">
          <Link to="/">地図</Link>
          <Link to="/admin">管理</Link>
        </nav>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<MapPage />} />
          <Route path="/admin" element={<AdminPage />} />
        </Routes>
      </main>
      <AppFooter />
    </div>
  );
}
