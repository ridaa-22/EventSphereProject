import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays, MapPin, Layers, Download, CheckCircle2, AlertCircle } from "lucide-react";
import API from "../services/api";
import { AmbientBackground } from "../components/SiteShell";
import { downloadPassPng } from "../utils/passImage";

function getUser() {
  try {
    return JSON.parse(sessionStorage.getItem("userInfo") || "null");
  } catch (e) {
    return null;
  }
}

function errorText(err, fallback) {
  return (err.response && err.response.data && err.response.data.message) || fallback;
}

function formatRange(start, end) {
  var opts = { day: "numeric", month: "short", year: "numeric" };
  return new Date(start).toLocaleDateString(undefined, opts) + " – " + new Date(end).toLocaleDateString(undefined, opts);
}

export default function ExpoDetailPage() {
  var params = useParams();
  var expoId = params.expoId;
  var navigate = useNavigate();
  var [user] = useState(getUser);
  var [expo, setExpo] = useState(null);
  var [loading, setLoading] = useState(true);
  var [error, setError] = useState("");
  var [registered, setRegistered] = useState(false);
  var [passId, setPassId] = useState("");
  var [busy, setBusy] = useState(false);
  var [notice, setNotice] = useState(null);

  var loggedIn = !!(user && user.token);
  var isAttendee = loggedIn && user.role === "Attendee";
  var here = "/expos/" + expoId;

  useEffect(function () {
    setLoading(true);
    setError("");
    API.get("/expos/" + expoId)
      .then(function (res) {
        setExpo(res.data.expo);
      })
      .catch(function (err) {
        setError(errorText(err, "Could not load the expo."));
      })
      .finally(function () {
        setLoading(false);
      });
  }, [expoId]);

  useEffect(function () {
    if (!isAttendee) return;
    API.get("/attendee/registrations")
      .then(function (res) {
        var mine = res.data.registrations.filter(function (r) {
          return r.expoId === expoId;
        })[0];
        if (mine) {
          setRegistered(true);
          setPassId(mine.passId || "");
        }
      })
      .catch(function () {});
  }, [expoId, isAttendee]);

  function flash(type, text) {
    setNotice({ type: type, text: text });
    setTimeout(function () {
      setNotice(null);
    }, 4000);
  }

  function goJoin(role) {
    navigate("/join", { state: { role: role, from: here } });
  }

  function register() {
    setBusy(true);
    API.post("/attendee/registrations", { expoId: expoId })
      .then(function () {
        setRegistered(true);
        flash("success", "Registration complete. Now generate your pass.");
      })
      .catch(function (err) {
        flash("error", errorText(err, "Could not register."));
      })
      .finally(function () {
        setBusy(false);
      });
  }

  function generatePass() {
    setBusy(true);
    API.post("/passes/generate", { expoId: expoId })
      .then(function (res) {
        setPassId(res.data.pass.passId);
        flash("success", "Pass ready: " + res.data.pass.passId);
      })
      .catch(function (err) {
        flash("error", errorText(err, "Could not generate the pass."));
      })
      .finally(function () {
        setBusy(false);
      });
  }

  function downloadPass() {
    setBusy(true);
    API.get("/passes/" + passId)
      .then(function (res) {
        var pass = res.data.pass;
        downloadPassPng({
          eyebrow: "DIGITAL ENTRY PASS",
          expoTitle: expo.title,
          tag: "ALL-ACCESS SESSION PASS",
          status: "REGISTERED",
          holderLabel: "ATTENDEE / USER NAME",
          holder: pass.attendeeName,
          sub: pass.email,
          fields: [
            { label: "EXPO DATE", value: formatRange(expo.startDate, expo.endDate) },
            { label: "TIME SLOT", value: "As per schedule" },
            { label: "LOCATION", value: expo.location },
            { label: "CATEGORY", value: expo.category || "Expo" }
          ],
          passId: pass.passId
        });
      })
      .catch(function (err) {
        flash("error", errorText(err, "Could not download the pass."));
      })
      .finally(function () {
        setBusy(false);
      });
  }

  function renderActions() {
    if (!loggedIn) {
      return (
        <div className="space-y-4">
          <p className="text-sm text-zinc-400">Create an account or sign in to book a booth or get a pass.</p>
          <div className="flex flex-wrap gap-3">
            <button onClick={function () { goJoin("Exhibitor"); }} className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors">
              Book your booth <ArrowRight className="h-4 w-4" />
            </button>
            <button onClick={function () { goJoin("Attendee"); }} className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/5 border border-white/10 text-sm font-medium hover:bg-white/10 transition-colors">
              Register as attendee
            </button>
          </div>
        </div>
      );
    }

    if (user.role === "Exhibitor") {
      return (
        <div className="space-y-4">
          <p className="text-sm text-zinc-400">View the floor plan of this expo and select your booth.</p>
          <button onClick={function () { navigate("/exhibitor/expos/" + expoId); }} className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors">
            View floor plan and book booth <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      );
    }

    if (user.role === "Attendee") {
      return (
        <div className="space-y-4">
          {notice && (
            <div className={"flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm " + (notice.type === "error" ? "bg-rose-950/80 border-rose-500/40 text-rose-200" : "bg-[#0b1322]/90 border-cyan-500/40 text-white")}>
              {notice.type === "error" ? <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" /> : <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />}
              {notice.text}
            </div>
          )}

          {!registered && (
            <button onClick={register} disabled={busy} className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors disabled:opacity-40">
              Register for this expo
            </button>
          )}

          {registered && !passId && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-3 py-1.5 rounded-full text-[11px] bg-emerald-500/10 text-emerald-300 border border-emerald-400/25">Registered</span>
              <button onClick={generatePass} disabled={busy} className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors disabled:opacity-40">
                Generate pass
              </button>
            </div>
          )}

          {registered && passId && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-3 py-1.5 rounded-full text-[11px] font-mono bg-cyan-500/10 text-cyan-200 border border-cyan-400/25">{passId}</span>
              <button onClick={downloadPass} disabled={busy} className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-white/10 hover:bg-white/20 text-sm font-medium transition-colors disabled:opacity-40">
                <Download className="h-4 w-4" /> Download pass (PNG)
              </button>
            </div>
          )}
        </div>
      );
    }

    return (
      <button onClick={function () { navigate("/admin"); }} className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors">
        Open admin dashboard <ArrowRight className="h-4 w-4" />
      </button>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#050507] text-white selection:bg-cyan-400/30 overflow-x-hidden">
      <AmbientBackground />

      <header className="fixed top-5 inset-x-0 z-40 flex justify-center px-4">
        <nav className="flex items-center gap-4 px-3 py-2 pl-4 bg-white/5 backdrop-blur-md border border-white/10 rounded-full">
          <a href="/" className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600">
              <Layers className="h-3.5 w-3.5 text-black stroke-[2.5]" />
            </div>
            <span className="text-sm font-semibold tracking-tight">EventSphere</span>
          </a>
        </nav>
      </header>

      <main className="relative z-10 max-w-4xl mx-auto px-4 sm:px-6 pt-32 pb-20">
        <button onClick={function () { navigate("/"); }} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-400 hover:text-white hover:bg-white/10 transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" /> All events
        </button>

        {loading && <p className="mt-8 text-sm text-zinc-500">Loading expo...</p>}
        {error && <p className="mt-8 text-sm text-rose-300">{error}</p>}

        {expo && (
          <div className="mt-6 space-y-6">
            <div className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-6 sm:p-8">
              {expo.category && (
                <span className="inline-block text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/20">
                  {expo.category}
                </span>
              )}
              <h1 className="mt-3 text-3xl sm:text-4xl font-bold tracking-tight">{expo.title}</h1>
              {expo.theme && <p className="mt-1 text-sm text-cyan-300">{expo.theme}</p>}
              <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-xs text-zinc-400">
                <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> {formatRange(expo.startDate, expo.endDate)}</span>
                <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {expo.location}</span>
              </div>
              {expo.description && <p className="mt-5 text-sm text-zinc-300 leading-relaxed whitespace-pre-line">{expo.description}</p>}
            </div>

            {expo.sessions && expo.sessions.length > 0 && (
              <div className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-6 sm:p-8">
                <h2 className="text-lg font-semibold">Sessions</h2>
                <div className="mt-4 space-y-3">
                  {expo.sessions.map(function (s, i) {
                    return (
                      <div key={s._id || i} className="rounded-2xl bg-white/[0.03] border border-white/10 p-4">
                        <p className="text-sm font-semibold">{s.title}</p>
                        <p className="mt-1 text-xs text-zinc-400">{[s.speaker, s.timeSlot, s.location].filter(Boolean).join(" · ")}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-6 sm:p-8">
              <h2 className="text-lg font-semibold">Booth aur registration</h2>
              <div className="mt-4">{renderActions()}</div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}