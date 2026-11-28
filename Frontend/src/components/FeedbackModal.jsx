import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { X, CheckCircle2, AlertCircle } from "lucide-react";
import API from "../services/api";

var inputClass = "w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60";

function getUser() {
  try {
    return JSON.parse(sessionStorage.getItem("userInfo") || "null");
  } catch (e) {
    return null;
  }
}

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Something went wrong";
}

export default function FeedbackModal({ isOpen, onClose }) {
  var navigate = useNavigate();
  var [user] = useState(getUser);
  var [form, setForm] = useState({ name: "", email: "", rating: 5, message: "" });
  var [sending, setSending] = useState(false);
  var [error, setError] = useState("");
  var [done, setDone] = useState(false);

  var isAttendee = !!(user && user.token && user.role === "Attendee");

  useEffect(function () {
    if (!isOpen) return;
    setError("");
    setDone(false);
    setForm({
      name: user && user.name ? user.name : "",
      email: user && user.email ? user.email : "",
      rating: 5,
      message: "",
    });
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return function () {
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen]);

  // Thank-you message ke baad 3 second mein modal band
  useEffect(function () {
    if (!done) return;
    var timer = setTimeout(function () {
      onClose();
    }, 3000);
    return function () {
      clearTimeout(timer);
    };
  }, [done]);

  if (!isOpen) return null;

  function change(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function submit(e) {
    e.preventDefault();
    setSending(true);
    setError("");
    API.post("/feedback", { name: form.name, email: form.email, rating: Number(form.rating), message: form.message })
      .then(function () {
        setDone(true);
      })
      .catch(function (err) {
        setError(errorText(err));
      })
      .finally(function () {
        setSending(false);
      });
  }

  function goTo(path) {
    onClose();
    navigate(path);
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto"
    >
      <div
        onClick={function (e) { e.stopPropagation(); }}
        className="relative m-auto w-full max-w-md rounded-3xl bg-[#0b0c10]/95 border border-white/15 p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close feedback"
          className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        <p className="text-xs font-medium text-cyan-300 mb-1">Feedback</p>
        <h3 className="text-xl font-semibold tracking-tight pr-10">Your feedback is important to us</h3>

        {!user && (
          <div className="mt-6 space-y-4">
            <p className="text-sm text-zinc-400 leading-relaxed">Sign in or create an account to leave feedback.</p>
            <div className="flex gap-3">
              <button type="button" onClick={function () { goTo("/login"); }} className="flex-1 py-3 rounded-full bg-white/10 hover:bg-white/20 text-sm font-medium transition-colors">
                Login
              </button>
              <button type="button" onClick={function () { goTo("/signup"); }} className="flex-1 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors">
                Sign up
              </button>
            </div>
          </div>
        )}

        {user && !isAttendee && (
          <p className="mt-6 text-sm text-zinc-400 leading-relaxed">Feedback can only be submitted from Attendee accounts.</p>
        )}

        {isAttendee && done && (
          <div className="mt-6 flex flex-col items-center text-center py-6">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <p className="text-base font-semibold">Thank you!</p>
            <p className="mt-1 text-sm text-zinc-400">our feedback has been submitted.</p>
          </div>
        )}

        {isAttendee && !done && (
          <form onSubmit={submit} className="mt-6 space-y-4">
            {error && (
              <div className="flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm bg-rose-950/80 border-rose-500/40 text-rose-200">
                <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Name</label>
              <input required name="name" value={form.name} onChange={change} maxLength={80} placeholder="Your name" className={inputClass} />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Email</label>
              <input required type="email" name="email" value={form.email} onChange={change} maxLength={120} placeholder="you@domain.com" className={inputClass} />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Rating</label>
              <select name="rating" value={form.rating} onChange={change} className={inputClass + " [color-scheme:dark]"}>
                <option value={5} className="bg-[#0b0c10]">5 - Excellent</option>
                <option value={4} className="bg-[#0b0c10]">4 - Good</option>
                <option value={3} className="bg-[#0b0c10]">3 - Average</option>
                <option value={2} className="bg-[#0b0c10]">2 - Poor</option>
                <option value={1} className="bg-[#0b0c10]">1 - Very poor</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Message</label>
              <textarea
                required
                name="message"
                rows={4}
                minLength={10}
                maxLength={1000}
                value={form.message}
                onChange={change}
                placeholder="Write your feedback (at least 10 characters)"
                className={inputClass + " resize-none"}
              />
            </div>

            <button
              type="submit"
              disabled={sending}
              className="w-full py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors disabled:opacity-40"
            >
              {sending ? "Sending..." : "Submit feedback"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}