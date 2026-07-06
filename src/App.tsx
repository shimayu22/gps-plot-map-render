import { Link, Route, Routes } from "react-router-dom";
import AppFooter from "./components/AppFooter";
import { siteConfig } from "./config/site";
import { useSiteDocumentMeta } from "./hooks/useSiteDocumentMeta";
import AdminPage from "./pages/AdminPage";
import MapPage from "./pages/MapPage";

export default function App() {
  useSiteDocumentMeta();

  return (
    <div className="app-shell">
      <header className="app-header">
        <div>
          <p className="eyebrow">{siteConfig.siteTagline}</p>
          <h1>{siteConfig.siteName}</h1>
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
