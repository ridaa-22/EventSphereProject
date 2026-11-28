import { useState } from "react";
import { Routes, Route, Navigate, useNavigate, useLocation } from "react-router-dom";
import { Clock } from "lucide-react";
import { GlassModal } from "./App";
import ProtectedRoute from "./routes/ProtectedRoute";
import LandingPage from "./pages/LandingPage";
import ExpoDetailPage from "./pages/ExpoDetailPage";
import ExhibitorExpoPage from "./pages/ExhibitorExpoPage";
import AttendeePage from "./pages/AttendeePage";
import ExhibitorPage from "./pages/ExhibitorPage";
import AdminPage from "./pages/AdminPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";

function readUser() {
  const saved = sessionStorage.getItem("userInfo");
  const parsed = saved ? JSON.parse(saved) : null;
  return parsed && parsed.token ? parsed : null;
}

function PendingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const info = location.state || {};

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl bg-[#0b0c10]/90 border border-white/15 p-7 text-center shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-300">
          <Clock className="h-7 w-7" />
        </div>
        <h2 className="text-xl font-semibold tracking-tight">Application submitted</h2>
        <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
          {info.name ? `Thanks, ${info.name}. ` : "Thanks for applying. "}
          Your exhibitor application is pending admin approval.
          A confirmation has been sent to {info.email || "your email"}. You will get another email once it is approved, and then you can sign in.
        </p>
        <button
          onClick={() => navigate("/login", { replace: true })}
          className="mt-6 w-full py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors"
        >
          Back to Sign In
        </button>
      </div>
    </div>
  );
}

function AuthPage({ defaultTab, initialRole, from, onUser, showToast, onPending }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState(defaultTab);

  // Login/signup ke baad user wahin jaye jahan se aaya tha, warna landing page
  const backTo = from || "/";

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
      <GlassModal
        isOpen={true}
        onClose={() => navigate(backTo, { replace: true })}
        mode="auth"
        authTab={tab}
        setAuthTab={setTab}
        initialRole={initialRole}
        selectedBooth={null}
        selectedTier={null}
        isEarlyBird={false}
        user={null}
        onAuthSuccess={(u) => {
          if (u.token) onUser(u);
        }}
        onConfirmBooking={() => {}}
        showToast={showToast}
        onPending={onPending}
        onForgotPassword={() => navigate("/forgot-password")}
      />
    </div>
  );
}

export default function AppRoutes() {
  const [user, setUser] = useState(readUser);
  const [toast, setToast] = useState(null);
  const navigate = useNavigate();
  const location = useLocation();
  const initialRole = location.state && location.state.role ? location.state.role : "";
  const from = location.state && location.state.from ? location.state.from : "";

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  };

  const logout = () => {
    sessionStorage.removeItem("userInfo");
    setUser(null);
    navigate("/", { replace: true });
  };

  const handlePending = (data) => {
    navigate("/pending", { replace: true, state: data });
  };

  return (
    <>
      {toast && (
        <div
          className={`fixed top-6 right-6 z-[60] max-w-sm px-5 py-4 rounded-2xl border text-sm text-white backdrop-blur-xl shadow-2xl ${
            toast.type === "error"
              ? "bg-rose-950/90 border-rose-500/40"
              : "bg-[#0b1322]/90 border-cyan-500/40"
          }`}
        >
          {toast.message}
        </div>
      )}

      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/expos/:expoId" element={<ExpoDetailPage />} />

        <Route
          path="/login"
          element={
            user ? (
              <Navigate to={from || "/"} replace />
            ) : (
              <AuthPage defaultTab="login" from={from} onUser={setUser} showToast={showToast} onPending={handlePending} />
            )
          }
        />

        <Route
          path="/signup"
          element={
            user ? (
              <Navigate to={from || "/"} replace />
            ) : (
              <AuthPage defaultTab="register" from={from} onUser={setUser} showToast={showToast} onPending={handlePending} />
            )
          }
        />

        <Route
          path="/join"
          element={
            user ? (
              <Navigate to={from || "/"} replace />
            ) : (
              <AuthPage
                key={initialRole}
                defaultTab="register"
                initialRole={initialRole}
                from={from}
                onUser={setUser}
                showToast={showToast}
                onPending={handlePending}
              />
            )
          }
        />

        <Route path="/pending" element={<PendingPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        <Route
          path="/attendee"
          element={
            <ProtectedRoute user={user} role="Attendee">
              <AttendeePage user={user} onLogout={logout} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/exhibitor"
          element={
            <ProtectedRoute user={user} role="Exhibitor">
              <ExhibitorPage user={user} onLogout={logout} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/exhibitor/expos/:expoId"
          element={
            <ProtectedRoute user={user} role="Exhibitor">
              <ExhibitorExpoPage user={user} onLogout={logout} />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute user={user} role="Admin">
              <AdminPage user={user} onLogout={logout} />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}