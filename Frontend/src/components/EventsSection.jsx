import { useCallback, useEffect, useMemo, useState } from "react";
import { Bookmark, BookmarkCheck, Calendar, MapPin, Download, CheckCircle2, AlertCircle } from "lucide-react";
import API from "../services/api";

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Something went wrong";
}

function formatRange(start, end) {
  const opts = { day: "numeric", month: "short", year: "numeric" };
  return new Date(start).toLocaleDateString(undefined, opts) + " – " + new Date(end).toLocaleDateString(undefined, opts);
}

export default function EventsSection() {
  const [expos, setExpos] = useState([]);
  const [bookmarks, setBookmarks] = useState([]);
  const [registered, setRegistered] = useState({});
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  const flash = (type, text) => {
    setNotice({ type: type, text: text });
    setTimeout(() => setNotice(null), 4000);
  };

  const load = useCallback(async () => {
    try {
      const [expoRes, bookRes, regRes] = await Promise.all([
        API.get("/expos"),
        API.get("/attendee/bookmarks"),
        API.get("/attendee/registrations"),
      ]);
      const now = new Date();
      setExpos(expoRes.data.expos.filter((ex) => new Date(ex.endDate) >= now));
      setBookmarks(bookRes.data.expoIds);

      const map = {};
      regRes.data.registrations.forEach((r) => {
        map[r.expoId] = r.passId || "";
      });
      setRegistered(map);
    } catch (err) {
      flash("error", errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const visible = useMemo(
    () => (filter === "saved" ? expos.filter((ex) => bookmarks.includes(ex._id)) : expos),
    [expos, bookmarks, filter]
  );

  const run = async (id, action) => {
    setBusyId(id);
    try {
      await action();
    } catch (err) {
      flash("error", errorText(err));
    } finally {
      setBusyId(null);
    }
  };

  const toggleBookmark = (ex) =>
    run(ex._id, async () => {
      if (bookmarks.includes(ex._id)) {
        await API.delete("/attendee/bookmarks/" + ex._id);
        setBookmarks((prev) => prev.filter((id) => id !== ex._id));
      } else {
        await API.post("/attendee/bookmarks", { expoId: ex._id });
        setBookmarks((prev) => [...prev, ex._id]);
      }
    });

  const register = (ex) =>
    run(ex._id, async () => {
      await API.post("/attendee/registrations", { expoId: ex._id });
      setRegistered((prev) => ({ ...prev, [ex._id]: prev[ex._id] || "" }));
      flash("success", "Registered for " + ex.title + ". Ab pass generate karein.");
    });

  const generatePass = (ex) =>
    run(ex._id, async () => {
      const { data } = await API.post("/passes/generate", { expoId: ex._id });
      setRegistered((prev) => ({ ...prev, [ex._id]: data.pass.passId }));
      flash("success", "Pass ready: " + data.pass.passId);
    });

  const downloadPass = (ex, passId) =>
    run(ex._id, async () => {
      const { data } = await API.get("/passes/" + passId);
      const json = JSON.stringify({ ...data.pass, expoTitle: ex.title, location: ex.location }, null, 2);
      const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = passId + ".json";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });

  return (
    <section id="events" className="relative py-16 pb-28 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto">
      <div className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-cyan-300 mb-1">Upcoming events</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Events you can attend</h2>
          </div>
          <div className="inline-flex gap-1 p-1 rounded-full bg-white/5 border border-white/10 w-fit">
            {[
              { id: "all", label: "All events" },
              { id: "saved", label: "Saved" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={
                  "px-4 py-1.5 rounded-full text-xs font-medium transition-colors " +
                  (filter === f.id ? "bg-white text-black" : "text-zinc-400 hover:text-white")
                }
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <div
            className={
              "flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm " +
              (notice.type === "error"
                ? "bg-rose-950/80 border-rose-500/40 text-rose-200"
                : "bg-[#0b1322]/90 border-cyan-500/40 text-white")
            }
          >
            {notice.type === "error" ? (
              <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            )}
            {notice.text}
          </div>
        )}

        {loading && <p className="text-sm text-zinc-500">Loading events...</p>}
        {!loading && visible.length === 0 && (
          <p className="text-sm text-zinc-500">
            {filter === "saved" ? "Abhi koi event bookmark nahi kiya." : "No upcoming events right now."}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map((ex) => {
            const saved = bookmarks.includes(ex._id);
            const isReg = Object.prototype.hasOwnProperty.call(registered, ex._id);
            const passId = registered[ex._id] || "";
            const busy = busyId === ex._id;

            return (
              <div key={ex._id} className="rounded-2xl bg-white/[0.03] border border-white/10 p-5 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    {ex.category && (
                      <span className="inline-block text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/20">
                        {ex.category}
                      </span>
                    )}
                    <h3 className="mt-2 text-base font-semibold">{ex.title}</h3>
                    {ex.theme && <p className="mt-0.5 text-xs text-cyan-300">{ex.theme}</p>}
                  </div>
                  <button
                    onClick={() => toggleBookmark(ex)}
                    disabled={busy}
                    aria-label="Bookmark"
                    className="shrink-0 h-8 w-8 flex items-center justify-center rounded-full bg-white/5 border border-white/10 text-zinc-300 hover:text-white disabled:opacity-40"
                  >
                    {saved ? <BookmarkCheck className="h-4 w-4 text-cyan-300" /> : <Bookmark className="h-4 w-4" />}
                  </button>
                </div>

                {ex.description && <p className="mt-3 text-sm text-zinc-400 line-clamp-2">{ex.description}</p>}

                <div className="mt-4 space-y-1.5 text-xs text-zinc-400">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" /> {formatRange(ex.startDate, ex.endDate)}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" /> {ex.location}
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-white/10 flex flex-wrap items-center gap-2">
                  {!isReg && (
                    <button
                      onClick={() => register(ex)}
                      disabled={busy}
                      className="px-4 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-cyan-50 disabled:opacity-40"
                    >
                      Register
                    </button>
                  )}

                  {isReg && !passId && (
                    <>
                      <span className="px-3 py-1.5 rounded-full text-[11px] bg-emerald-500/10 text-emerald-300 border border-emerald-400/25">
                        Registered
                      </span>
                      <button
                        onClick={() => generatePass(ex)}
                        disabled={busy}
                        className="px-4 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-cyan-50 disabled:opacity-40"
                      >
                        Generate pass
                      </button>
                    </>
                  )}

                  {isReg && passId && (
                    <>
                      <span className="px-3 py-1.5 rounded-full text-[11px] font-mono bg-cyan-500/10 text-cyan-200 border border-cyan-400/25">
                        {passId}
                      </span>
                      <button
                        onClick={() => downloadPass(ex, passId)}
                        disabled={busy}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium disabled:opacity-40"
                      >
                        <Download className="h-3.5 w-3.5" /> Download pass
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}