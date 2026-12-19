import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
  Navigate,
} from "react-router-dom";

// Import Halaman Publik
import LandingPage from "../pages/public/LandingPage";
import LowonganPage from "../pages/public/LowonganPage";
import JobDetailPage from "../pages/public/JobDetailPage";
import PemetaanPage from "../pages/public/PemetaanPage";
import TentangKamiPage from "../pages/public/TentangKamiPage";
import Agenda from "../pages/public/AgendaPage";
import AgendaDetailPage from "../pages/public/AgendaDetail";
import FAQPage from "../pages/public/FAQPage";
import TipsPage from "../pages/public/TipsPage";
import BeritaPage from "../pages/public/BeritaPage";
import NotFoundPage from "../pages/public/NotFoundPage";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

// Import Halaman Admin
import LoginPage from "../pages/admin/LoginPage";
import DashboardPage from "../pages/admin/DashboardPage";
import KelolaLowongan from "../pages/admin/KelolaLowongan";
import PemetaanMagang from "../pages/admin/InformasiMagang";
import TracerStudy from "../pages/admin/TracerStudy";
import TipsArtikel from "../pages/admin/TipsArtikel";
import BeritaTerbaru from "../pages/admin/BeritaTerbaru";
import AgendaKarier from "../pages/admin/AgendaKarier";
import Faq from "../pages/admin/Faq";

const PublicLayout = () => {
  return (
    <>
      <Navbar />
      <Outlet />
      <Footer />
    </>
  );
};

const ProtectedAdminRoute = () => {
  const token = localStorage.getItem("token");
  return token ? <Outlet /> : <Navigate to="/admin/login" replace />;
};

export default function AppRoutes() {
  return (
    <Router>
      <Routes>
        {/* ----------------- RUTE PUBLIK ----------------- */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/lowongan" element={<LowonganPage />} />
          <Route path="/lowongan/:id" element={<JobDetailPage />} />
          <Route path="/pemetaan" element={<PemetaanPage />} />
          <Route path="/tentang" element={<TentangKamiPage />} />
          <Route path="/agenda" element={<Agenda />} />
          <Route path="/agenda/:id" element={<AgendaDetailPage />} />
          <Route path="/faq" element={<FAQPage />} />
          <Route path="/tips" element={<TipsPage />} />
          <Route path="/berita" element={<BeritaPage />} />
        </Route>

        {/* ----------------- RUTE ADMIN ----------------- */}
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />

        {/* Kedelapan rute di bawah ini sudah cocok 100% dengan Sidebar.jsx */}
        <Route element={<ProtectedAdminRoute />}>
          <Route path="/admin/dashboard" element={<DashboardPage />} />
          <Route path="/admin/lowongan" element={<KelolaLowongan />} />
          <Route path="/admin/pemetaan" element={<PemetaanMagang />} />
          <Route path="/admin/tracer-study" element={<TracerStudy />} />
          <Route path="/admin/tips-artikel" element={<TipsArtikel />} />
          <Route path="/admin/berita-terbaru" element={<BeritaTerbaru />} />
          <Route path="/admin/agenda" element={<AgendaKarier />} />
          <Route path="/admin/faq" element={<Faq />} />
        </Route>

        {/* Fallback 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Router>
  );
}