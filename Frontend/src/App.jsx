import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Check, ArrowUpRight, Sparkles, X, CheckCircle2, AlertCircle, User, Building2, Layers, Users, Eye, EyeOff } from "lucide-react";
import API from "./services/api";
import EventsSection from "./components/EventsSection";

const MAX_LOGO_BYTES = 500 * 1024;
const MAX_DOCUMENT_BYTES = 1.5 * 1024 * 1024;

const PASS_TIER = {
  id: "attendee",
  name: "Attendee Pass",
  price: "Free",
  description: "For visitors & tech enthusiasts",
  features: [
    "Access to all expo halls",
    "Keynote sessions",
    "Digital networking pass",
  ],
  cta: "Get Free Pass",
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.12, delayChildren: 0.1 },
  },
};

const cardVariants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 260, damping: 24 },
  },
};

function errorText(err, fallback) {
  return (err.response && err.response.data && err.response.data.message) || fallback;
}

const readFile = (file, allowedTypes, maxBytes, typeMessage, sizeMessage) =>
  new Promise((resolve, reject) => {
    if (!allowedTypes.includes(file.type)) {
      reject(new Error(typeMessage));
      return;
    }
    if (file.size > maxBytes) {
      reject(new Error(sizeMessage));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });

// ---------------------------------------------------------------------------
// Ambient Background
// ---------------------------------------------------------------------------
function AmbientBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      <div
        className="absolute inset-x-0 top-0 h-[520px] opacity-50"
        style={{
          background:
            "radial-gradient(ellipse 65% 45% at 50% 0%, rgba(56, 189, 248, 0.12) 0%, rgba(5, 5, 7, 0) 100%)",
        }}
      />
      <div className="absolute inset-x-0 top-[240px] sm:top-[220px] h-[680px] w-full flex items-center justify-center">
        <div
          className="absolute w-[130%] h-[340px] -rotate-12 blur-[100px] opacity-40"
          style={{
            background:
              "linear-gradient(90deg, rgba(6,182,212,0) 0%, rgba(37,99,235,0.75) 32%, rgba(34,211,238,0.85) 55%, rgba(59,130,246,0.45) 78%, rgba(6,182,212,0) 100%)",
          }}
        />
        <svg
          viewBox="0 0 1440 520"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[125%] max-w-none h-full opacity-80"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="wave-stroke-1" x1="0%" y1="75%" x2="100%" y2="15%">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0" />
              <stop offset="28%" stopColor="#2563eb" stopOpacity="0.85" />
              <stop offset="52%" stopColor="#22d3ee" stopOpacity="1" />
              <stop offset="76%" stopColor="#38bdf8" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="wave-fill" x1="0%" y1="70%" x2="100%" y2="20%">
              <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0" />
              <stop offset="45%" stopColor="#0ea5e9" stopOpacity="0.22" />
              <stop offset="65%" stopColor="#22d3ee" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
            </linearGradient>
            <filter id="glow-blur" x="-10%" y="-20%" width="120%" height="140%">
              <feGaussianBlur stdDeviation="14" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path
            d="M-80 460 C 260 440, 480 280, 760 220 C 1020 164, 1240 120, 1520 40 L 1520 155 C 1220 230, 990 250, 740 315 C 460 388, 240 500, -80 510 Z"
            fill="url(#wave-fill)"
          />
          <path
            d="M-80 465 C 270 435, 490 275, 765 215 C 1030 157, 1250 115, 1520 45"
            stroke="url(#wave-stroke-1)"
            strokeWidth="3.5"
            filter="url(#glow-blur)"
          />
          <path
            d="M-80 495 C 290 470, 520 330, 810 265 C 1080 205, 1270 150, 1520 95"
            stroke="url(#wave-stroke-1)"
            strokeWidth="1.5"
            strokeOpacity="0.55"
          />
        </svg>
      </div>
      <div
        className="absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Floating Pill Navbar
// ---------------------------------------------------------------------------
function Navbar({ user, onLogout }) {
  return (
    <header className="fixed top-5 inset-x-0 z-40 flex justify-center px-4">
      <motion.nav
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        className="flex items-center justify-between gap-4 sm:gap-8 px-3 py-2 pl-4 bg-white/5 backdrop-blur-md border border-white/10 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.6)]"
      >
        <a href="#home" className="flex items-center gap-2.5 group">
          <div className="relative flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 shadow-[0_0_15px_rgba(34,211,238,0.5)]">
            <Layers className="h-3.5 w-3.5 text-black stroke-[2.5]" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-white group-hover:text-cyan-200 transition-colors">
            EventSphere
          </span>
        </a>

        <div className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-400">
          <a href="#home" className="hover:text-white transition-colors">Home</a>
          <a href="#passes" className="hover:text-white transition-colors">Passes</a>
          <a href="#events" className="hover:text-white transition-colors">Events</a>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-full bg-white/10 border border-white/10 text-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
            <span className="text-zinc-200 font-medium hidden sm:inline">
              {user ? user.name : ""} {user ? "(" + user.role + ")" : ""}
            </span>
            <button
              onClick={onLogout}
              className="ml-1 px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-zinc-300 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
      </motion.nav>
    </header>
  );
}

// ---------------------------------------------------------------------------
// Glass Modal: Login / Register (exhibitor ke liye company, phone, logo, document)
// aur attendee pass claim
// ---------------------------------------------------------------------------
export function GlassModal({
  isOpen,
  onClose,
  mode,
  authTab,
  setAuthTab,
  selectedTier,
  user,
  onAuthSuccess,
  showToast,
  onPending,
  onForgotPassword,
  initialRole,
}) {
  const [role, setRole] = useState(initialRole || "");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [regCompany, setRegCompany] = useState("");
  const [regPhone, setRegPhone] = useState("");
  const [regLogo, setRegLogo] = useState("");
  const [regDocument, setRegDocument] = useState("");
  const [regDocumentName, setRegDocumentName] = useState("");
  const [bookingComplete, setBookingComplete] = useState(false);
  const [passId, setPassId] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setBookingComplete(false);
    setPassId("");
  }, [isOpen, mode, selectedTier]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [isOpen, onClose]);

  // Login / Register
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    if (authTab === "register" && !role) {
      showToast("Please select Attendee or Exhibitor first.", "error");
      return;
    }

    setLoading(true);
    try {
      const endpoint = authTab === "login" ? "/auth/login" : "/auth/register";
      const isExhibitorRegister = authTab === "register" && role === "Exhibitor";

      const payload =
        authTab === "login"
          ? { email, password }
          : isExhibitorRegister
          ? {
              name,
              email,
              password,
              role,
              company: regCompany,
              phone: regPhone,
              companyLogo: regLogo,
              companyDocument: regDocument,
              companyDocumentName: regDocumentName,
            }
          : { name, email, password, role };

      const { data } = await API.post(endpoint, payload);

      if (data.pending) {
        setName("");
        setEmail("");
        setPassword("");
        setShowPassword(false);
        setRegCompany("");
        setRegPhone("");
        setRegLogo("");
        setRegDocument("");
        setRegDocumentName("");
        if (onPending) {
          onPending(data);
        } else {
          showToast("Application received. You will get an email once an admin approves it.");
        }
        return;
      }

      sessionStorage.setItem("userInfo", JSON.stringify(data));
      onAuthSuccess(data);
      showToast(
        authTab === "login"
          ? `Welcome back, ${data.name}!`
          : `Account created! Welcome, ${data.name}.`
      );
      if (mode === "auth") {
        onClose();
      }
    } catch (error) {
      showToast(errorText(error, "Authentication failed. Check credentials."), "error");
    } finally {
      setLoading(false);
    }
  };

  // Exhibitor logo select: base64 mein convert
  const handleLogoChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await readFile(
        file,
        ["image/png", "image/jpeg", "image/webp"],
        MAX_LOGO_BYTES,
        "Logo must be a PNG, JPG or WebP image.",
        "Logo must be under 500 KB."
      );
      setRegLogo(dataUrl);
    } catch (err) {
      showToast(err.message, "error");
      setRegLogo("");
      e.target.value = "";
    }
  };

  // Exhibitor company document (PDF) select: base64 mein convert
  const handleDocumentChange = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await readFile(
        file,
        ["application/pdf"],
        MAX_DOCUMENT_BYTES,
        "Company document must be a PDF file.",
        "Company document must be under 1.5 MB."
      );
      setRegDocument(dataUrl);
      setRegDocumentName(file.name);
    } catch (err) {
      showToast(err.message, "error");
      setRegDocument("");
      setRegDocumentName("");
      e.target.value = "";
    }
  };

  // Attendee free pass
  const handlePassSubmit = async () => {
    if (!user) {
      showToast("Please sign in first to get your pass!", "error");
      return;
    }
    setLoading(true);
    try {
      const { data } = await API.post("/passes/generate", {});
      setPassId(data.pass.passId);
      setBookingComplete(true);
      showToast(`Digital Pass (${data.pass.passId}) created`);
    } catch (error) {
      showToast(errorText(error, "Could not generate pass."), "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto bg-black/75 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            className="relative m-auto w-full max-w-md overflow-hidden rounded-3xl bg-[#0b0c10]/90 backdrop-blur-2xl border border-white/15 p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
          >
            <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-40 w-72 rounded-full bg-cyan-500/20 blur-3xl" />

            <button
              onClick={onClose}
              aria-label="Close modal"
              className="absolute top-5 right-5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>

            {mode === "booking" ? (
              bookingComplete ? (
                <div className="py-6 text-center">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 shadow-[0_0_30px_rgba(52,211,153,0.25)]">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <h3 className="text-xl font-semibold text-white">Pass Confirmed</h3>
                  <p className="mt-2 text-sm text-zinc-400">
                    Your digital pass has been created. Show this ID at the entrance.
                  </p>
                  <div className="mt-6 rounded-2xl bg-white/[0.03] border border-white/10 p-4 text-center">
                    <div className="text-[11px] uppercase tracking-wide text-zinc-500">Pass ID</div>
                    <div className="mt-1 font-mono text-lg text-cyan-300">{passId}</div>
                  </div>
                  <button
                    onClick={onClose}
                    className="mt-6 w-full py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/20 text-cyan-300 text-xs font-medium mb-4">
                    <Sparkles className="h-3.5 w-3.5" />
                    Instant Reservation
                  </div>
                  <h3 className="text-xl font-semibold text-white tracking-tight">
                    Claim {selectedTier ? selectedTier.name : "Pass"}
                  </h3>
                  <p className="mt-1 text-sm text-zinc-400">
                    {selectedTier ? selectedTier.description : ""}
                  </p>

                  <div className="mt-5 rounded-2xl bg-white/[0.04] border border-white/10 p-4 space-y-2.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400">Allocation</span>
                      <span className="text-white font-medium">{selectedTier ? selectedTier.name : ""}</span>
                    </div>
                    <div className="pt-2.5 border-t border-white/10 flex items-center justify-between">
                      <span className="text-zinc-300 font-medium">Total</span>
                      <span className="text-lg font-bold text-white">{selectedTier ? selectedTier.price : ""}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handlePassSubmit}
                    disabled={loading}
                    className="w-full mt-6 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 hover:shadow-[0_0_24px_rgba(34,211,238,0.4)] transition-all active:scale-[0.98] disabled:opacity-40"
                  >
                    {loading ? "Processing..." : "Send Free Pass to Email"}
                  </button>
                </div>
              )
            ) : (
              <div>
                <div className="flex items-center gap-1 p-1 rounded-full bg-white/5 border border-white/10 w-fit mb-5">
                  {["register", "login"].map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setAuthTab(tab)}
                      className={`relative px-4 py-1.5 rounded-full text-xs font-medium capitalize transition-colors ${
                        authTab === tab ? "text-black" : "text-zinc-400 hover:text-white"
                      }`}
                    >
                      {authTab === tab && (
                        <motion.span
                          layoutId="auth-tab-pill"
                          transition={{ type: "spring", stiffness: 400, damping: 30 }}
                          className="absolute inset-0 rounded-full bg-white"
                        />
                      )}
                      <span className="relative z-10">
                        {tab === "register" ? "Create Account" : "Sign In"}
                      </span>
                    </button>
                  ))}
                </div>

                <h3 className="text-xl font-semibold text-white tracking-tight">
                  {authTab === "register" ? "Join EventSphere Expo" : "Welcome back to EventSphere"}
                </h3>

                {authTab === "register" && (
                  <>
                    <p className="mt-1 text-sm text-zinc-400">
                      Select your role to personalize your pass or booth dashboard.
                    </p>
                    <div className="mt-5 grid grid-cols-2 gap-2.5">
                      {[
                        { id: "Attendee", icon: User, sub: "Explore & Network" },
                        { id: "Exhibitor", icon: Building2, sub: "Manage & Book Booths" },
                      ].map((item) => {
                        const Icon = item.icon;
                        const active = role === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setRole(item.id)}
                            className={`flex flex-col items-start p-3 rounded-2xl border text-left transition-all ${
                              active
                                ? "bg-cyan-500/10 border-cyan-400/50 text-white shadow-[0_0_20px_rgba(34,211,238,0.12)]"
                                : "bg-white/[0.03] border-white/10 text-zinc-400 hover:border-white/20"
                            }`}
                          >
                            <Icon className={`h-4 w-4 mb-2 ${active ? "text-cyan-400" : "text-zinc-500"}`} />
                            <span className="text-xs font-semibold">{item.id}</span>
                            <span className="text-[11px] text-zinc-500 mt-0.5">{item.sub}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                <form onSubmit={handleAuthSubmit} className="mt-5 space-y-3.5">
                  {authTab === "register" && (
                    <div>
                      <label className="block text-xs font-medium text-zinc-400 mb-1.5">Full Name</label>
                      <input
                        required
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Alex Rivera"
                        className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60 transition-colors"
                      />
                    </div>
                  )}

                  {authTab === "register" && role === "Exhibitor" && (
                    <>
                      <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Company Name</label>
                        <input
                          required
                          type="text"
                          maxLength={120}
                          value={regCompany}
                          onChange={(e) => setRegCompany(e.target.value)}
                          placeholder="Aether Robotics"
                          className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60 transition-colors"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1.5">Phone Number</label>
                        <input
                          required
                          type="tel"
                          pattern={"\\+?[0-9\\s-]{7,20}"}
                          title="Enter a valid phone number, for example +923001234567"
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="+923001234567"
                          className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60 transition-colors"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                          Company Logo <span className="text-zinc-600">(optional, PNG, JPG or WebP, max 500 KB)</span>
                        </label>
                        <div className="flex items-center gap-3">
                          {regLogo && (
                            <img
                              src={regLogo}
                              alt="Logo preview"
                              className="h-12 w-12 shrink-0 rounded-xl object-contain bg-white/5 border border-white/10 p-1"
                            />
                          )}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            onChange={handleLogoChange}
                            className="block w-full text-xs text-zinc-400 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white hover:file:bg-white/20"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                          Company Document <span className="text-zinc-600">(PDF, max 1.5 MB, required)</span>
                        </label>
                        <input
                          required={!regDocument}
                          type="file"
                          accept="application/pdf"
                          onChange={handleDocumentChange}
                          className="block w-full text-xs text-zinc-400 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white hover:file:bg-white/20"
                        />
                        {regDocumentName && (
                          <p className="mt-1.5 text-[11px] text-emerald-300">{regDocumentName}</p>
                        )}
                      </div>
                    </>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email Address</label>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@domain.com"
                      className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60 transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-zinc-400 mb-1.5">Password</label>
                    <div className="relative">
                      <input
                        required
                        minLength={authTab === "register" ? 8 : undefined}
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl bg-white/5 border border-white/10 pl-3.5 pr-11 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60 transition-colors"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 h-7 w-7 flex items-center justify-center rounded-full text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading || (authTab === "register" && !role)}
                    className="w-full mt-2 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 hover:shadow-[0_0_24px_rgba(255,255,255,0.35)] transition-all active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {loading
                      ? "Processing..."
                      : authTab === "register"
                      ? role
                        ? `Continue as ${role}`
                        : "Select a role to continue"
                      : "Sign In"}
                  </button>
                </form>

                {authTab === "login" && onForgotPassword && (
                  <button
                    type="button"
                    onClick={onForgotPassword}
                    className="mt-4 w-full text-center text-xs text-zinc-400 hover:text-white underline underline-offset-4"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------------------------------------------------------------------------
// Attendee Dashboard (App)
// Exhibitor ka floor plan ExhibitorPage / FloorPlan.jsx mein hai.
// ---------------------------------------------------------------------------
export default function App({ user, onLogout }) {
  const [toast, setToast] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState(null);

  const showToast = (message, type = "success") => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4500);
  };

  const openPass = () => {
    setSelectedTier(PASS_TIER);
    setModalOpen(true);
  };

  return (
    <div className="relative min-h-screen bg-[#050507] text-white selection:bg-cyan-400/30 selection:text-cyan-100 overflow-x-hidden">
      <AmbientBackground />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -40, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 320, damping: 25 }}
            className={`fixed top-6 right-6 z-[60] flex items-center space-x-3 px-5 py-4 rounded-2xl backdrop-blur-2xl border shadow-2xl max-w-sm ${
              toast.type === "error"
                ? "bg-rose-950/85 border-rose-500/40 text-rose-200"
                : "bg-[#0b1322]/90 border-cyan-500/40 text-white shadow-cyan-500/15"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
            )}
            <div className="text-xs sm:text-sm font-medium leading-snug">{toast.message}</div>
            <button onClick={() => setToast(null)} className="text-zinc-400 hover:text-white ml-2">
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <Navbar user={user} onLogout={onLogout} />

      <main className="relative z-10">
        <section
          id="home"
          className="relative pt-28 sm:pt-32 pb-20 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none select-none flex justify-center -mb-10 sm:-mb-20 md:-mb-24 overflow-hidden"
          >
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, ease: "easeOut" }}
              className="text-[17vw] sm:text-[138px] md:text-[176px] lg:text-[210px] font-extrabold tracking-tighter leading-none bg-gradient-to-b from-white/20 via-white/[0.06] to-transparent bg-clip-text text-transparent"
            >
              EventSphere
            </motion.h1>
          </div>

          <motion.div
            id="passes"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="relative z-10 grid grid-cols-1 gap-6 items-stretch max-w-md mx-auto"
          >
            <motion.div
              variants={cardVariants}
              whileHover={{
                scale: 1.02,
                y: -4,
                transition: { type: "spring", stiffness: 350, damping: 24 },
              }}
              className="group relative flex flex-col justify-between rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-7 sm:p-8 transition-colors duration-300 hover:border-cyan-400/50 hover:shadow-[0_0_45px_rgba(34,211,238,0.14)]"
            >
              <div className="pointer-events-none absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 bg-gradient-to-b from-cyan-400/[0.07] via-transparent to-blue-500/[0.06]" />

              <div className="relative z-10">
                <span className="text-sm font-medium text-zinc-300">{PASS_TIER.name}</span>

                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="text-4xl sm:text-5xl font-bold tracking-tight text-white">
                    {PASS_TIER.price}
                  </span>
                </div>

                <p className="mt-2.5 text-sm text-zinc-400 leading-relaxed min-h-[40px]">
                  {PASS_TIER.description}
                </p>

                <div className="my-6 h-px w-full bg-gradient-to-r from-white/10 via-white/15 to-transparent" />

                <ul className="space-y-3.5">
                  {PASS_TIER.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-3 text-sm text-zinc-300">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/[0.06] border border-white/10 text-cyan-300 group-hover:border-cyan-400/40 transition-colors">
                        <Check className="h-3 w-3 stroke-[2.5]" />
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="relative z-10 mt-9 pt-2">
                <button
                  onClick={() => document.getElementById("events")?.scrollIntoView({ behavior: "smooth" })}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-full bg-white text-black text-sm font-semibold tracking-tight hover:bg-cyan-50 hover:shadow-[0_0_28px_rgba(255,255,255,0.4)] transition-all active:scale-[0.98]"
                >
                  {PASS_TIER.cta}
                  <ArrowUpRight className="h-4 w-4 opacity-70" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        </section>

        <EventsSection />
      </main>

      <footer className="relative z-10 border-t border-white/10 py-8 px-4 text-center text-xs text-zinc-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-zinc-400">
            <Layers className="h-4 w-4 text-cyan-400" />
            <span className="font-semibold text-white">EventSphere</span>
            <span>• Next-Gen Expo Infrastructure</span>
          </div>
          <div className="flex items-center gap-6">
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" /> 12,000+ Expected Attendees
            </span>
            <span>© {new Date().getFullYear()} EventSphere Inc.</span>
          </div>
        </div>
      </footer>

      <GlassModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        mode="booking"
        authTab="register"
        setAuthTab={() => {}}
        selectedTier={selectedTier}
        user={user}
        onAuthSuccess={() => {}}
        showToast={showToast}
      />
    </div>
  );
}