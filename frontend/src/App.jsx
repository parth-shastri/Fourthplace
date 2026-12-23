import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
const Menu = lazy(() => import("./pages/Menu.jsx"));
const About = lazy(() => import("./pages/About.jsx"));
const Events = lazy(() => import("./pages/Events.jsx"));
const Location = lazy(() => import("./pages/Location.jsx"));
const Feedback = lazy(() => import("./pages/Feedback.jsx"));
const Register = lazy(() => import("./pages/Register.jsx"));
const Spin = lazy(() => import("./pages/Spin.jsx"));
const Wallet = lazy(() => import("./pages/Wallet.jsx"));
import { useAuth } from "./auth.jsx";
const AdminLogin = lazy(() => import("./pages/admin/Login.jsx"));
const AdminStudio = lazy(() => import("./pages/admin/Studio.jsx"));
const LoyaltyApp = lazy(() => import("./pages/loyalty/LoyaltyApp.jsx"));
function RequireAdmin({ children }) {
  const { admin } = useAuth();
  return admin ? children : <Navigate to="/admin/login" replace />;
}
export default function App() {
  const location = useLocation();
  useEffect(() => {
    if (location.hash) {
      const frame = requestAnimationFrame(() => {
        const target = document.getElementById(location.hash.slice(1));
        target?.scrollIntoView({ behavior: "instant" });
        target?.focus({ preventScroll: true });
      });
      return () => cancelAnimationFrame(frame);
    } else {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [location.pathname, location.hash, location.key]);
  return (
    <Suspense
      fallback={
        <div className="page-width py-20" role="status">
          Loading the page…
        </div>
      }
    >
      <Routes>
        <Route path="/staff/*" element={<LoyaltyApp />} />
        <Route
          path="/admin/loyalty/*"
          element={<Navigate to="/staff" replace />}
        />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin/*"
          element={
            <RequireAdmin>
              <AdminStudio />
            </RequireAdmin>
          }
        />
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/menu" element={<Menu />} />
          <Route path="/about" element={<About />} />
          <Route path="/events" element={<Events />} />
          <Route path="/location" element={<Location />} />
          <Route path="/feedback" element={<Feedback />} />
          <Route path="/register" element={<Register />} />
          <Route path="/spin" element={<Spin />} />
          <Route path="/wallet" element={<Wallet />} />
          <Route
            path="*"
            element={
              <div className="page-width py-20">
                <h1 className="text-4xl">This page is not here.</h1>
                <a className="mt-5 inline-block underline" href="/">
                  Return to Fourth Place
                </a>
              </div>
            }
          />
        </Route>
      </Routes>
    </Suspense>
  );
}
