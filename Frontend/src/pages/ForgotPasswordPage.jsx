import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Mail, KeyRound } from "lucide-react";
import API from "../services/api";

const COOLDOWN = 60;

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const errorText = (err) =>
    (err.response && err.response.data && err.response.data.message) || "Something went wrong. Try again.";

    const sendCode = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await API.post("/auth/forgot-password", { email: email });
      setInfo(data.message);
      setOtp("");
      setStep(2);
      setCooldown(COOLDOWN);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (e) => {
    e.preventDefault();
    setError("");
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await API.post("/auth/reset-password", { email: email, otp: otp, newPassword: password });
      setDone(true);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-black text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl bg-[#0b0c10]/90 border border-white/15 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-300">
          {step === 1 ? <Mail className="h-7 w-7" /> : <KeyRound className="h-7 w-7" />}
        </div>

        {done ? (
          <div className="text-center">
            <h2 className="text-xl font-semibold tracking-tight">Password updated</h2>
            <p className="mt-2 text-sm text-zinc-400">You can now sign in with your new password.</p>
            <button
              onClick={() => navigate("/login", { replace: true })}
              className="mt-6 w-full py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors"
            >
              Go to Sign In
            </button>
          </div>
        ) : step === 1 ? (
          <form onSubmit={sendCode}>
            <h2 className="text-center text-xl font-semibold tracking-tight">Forgot your password?</h2>
            <p className="mt-2 text-center text-sm text-zinc-400">
              Enter your email and we will send you a 6-digit code.
            </p>

            <div className="mt-6">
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

            {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-5 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors disabled:opacity-40"
            >
              {loading ? "Sending..." : "Send Code"}
            </button>

            <Link to="/login" className="mt-4 block text-center text-xs text-zinc-400 hover:text-white">
              Back to Sign In
            </Link>
          </form>
        ) : (
          <form onSubmit={resetPassword}>
            <h2 className="text-center text-xl font-semibold tracking-tight">Enter the code</h2>
            <p className="mt-2 text-center text-sm text-zinc-400">
              {info} The code expires in 1 minute.
            </p>

            <div className="mt-6 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">6-digit code</label>
                <input
                  required
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                  placeholder="123456"
                  className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-center text-lg tracking-[0.5em] text-white placeholder-zinc-600 focus:outline-none focus:border-cyan-400/60 transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">New Password</label>
                <input
                  required
                  minLength={8}
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60 transition-colors"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Confirm Password</label>
                <input
                  required
                  minLength={8}
                  type="password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60 transition-colors"
                />
              </div>
            </div>

            {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full mt-5 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors disabled:opacity-40"
            >
              {loading ? "Verifying..." : "Reset Password"}
            </button>

            <button
              type="button"
              onClick={sendCode}
              disabled={cooldown > 0 || loading}
              className="w-full mt-3 py-2.5 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-300 hover:text-white transition-colors disabled:opacity-40"
            >
              {cooldown > 0 ? "Resend code in " + cooldown + "s" : "Resend code"}
            </button>

            <Link to="/login" className="mt-4 block text-center text-xs text-zinc-400 hover:text-white">
              Back to Sign In
            </Link>
          </form>
        )}
      </div>
    </div>
  );
}