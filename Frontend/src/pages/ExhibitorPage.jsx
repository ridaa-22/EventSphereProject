import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import API from "../services/api";
import FloorPlan from "../components/FloorPlan";
import MyOffers from "../components/MyOffers";
import MyBookings from "../components/MyBookings";
import ExhibitorProfile from "../components/ExhibitorProfile";
import Inbox from "../components/Inbox";
import { AmbientBackground, TopBar } from "../components/SiteShell";

const TABS = [
  { id: "expos", label: "Expos" },
  { id: "messages", label: "Messages" },
  { id: "bookings", label: "My Bookings" },
  { id: "profile", label: "Company Profile" },
];

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Could not load expos";
}

function formatRange(start, end) {
  const opts = { day: "numeric", month: "short", year: "numeric" };
  return new Date(start).toLocaleDateString(undefined, opts) + " – " + new Date(end).toLocaleDateString(undefined, opts);
}

export default function ExhibitorPage({ user, onLogout }) {
  const [tab, setTab] = useState("expos");
  const [expos, setExpos] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [unreadTotal, setUnreadTotal] = useState(0);

  useEffect(() => {
    API.get("/expos")
      .then(({ data }) => setExpos(data.expos))
      .catch((err) => setError(errorText(err)))
      .finally(() => setLoading(false));
  }, []);

  // Messages tab par total unread count (har 5 second)
  useEffect(() => {
    const loadUnreadTotal = () => {
      API.get("/messages/unread")
        .then(({ data }) => {
          const total = Object.values(data.counts || {}).reduce((sum, n) => sum + n, 0);
          setUnreadTotal(total);
        })
        .catch(() => {});
    };
    loadUnreadTotal();
    const timer = setInterval(loadUnreadTotal, 5000);
    return () => clearInterval(timer);
  }, []);

  const switchTab = (id) => {
    setTab(id);
    setSelected(null);
  };

  return (
    <div className="relative min-h-screen bg-[#050507] text-white selection:bg-cyan-400/30 selection:text-cyan-100 overflow-x-hidden">
      <AmbientBackground />

      <TopBar user={user} onLogout={onLogout} subtitle="Exhibitor Dashboard" links={[]} />

      <main id="top" className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-28 pb-20 space-y-8">
        <nav className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => switchTab(t.id)}
              className={
                "inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-colors " +
                (tab === t.id ? "bg-white text-black" : "bg-white/5 text-zinc-400 hover:text-white")
              }
            >
              {t.label}
              {t.id === "messages" && unreadTotal > 0 && (
                <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                  {unreadTotal}
                </span>
              )}
            </button>
          ))}
        </nav>

        <MyOffers />

        {tab === "expos" && !selected && (
          <div className="space-y-8">
            <div>
              <p className="text-xs font-medium text-cyan-300 mb-1">Upcoming expos</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Choose an expo</h2>
              <p className="mt-1 text-sm text-zinc-400">Pick an expo to see its floor plan and request a booth.</p>
            </div>

            {loading && <p className="text-sm text-zinc-500">Loading expos...</p>}
            {error && <p className="text-sm text-rose-300">{error}</p>}
            {!loading && !error && expos.length === 0 && (
              <div className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-10 text-center text-sm text-zinc-500">
                No expos are open for booking yet.
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {expos.map((ex) => (
                <div
                  key={ex._id}
                  className="group relative flex flex-col rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-6 transition-colors duration-300 hover:border-cyan-400/50 hover:shadow-[0_0_45px_rgba(34,211,238,0.14)]"
                >
                  {ex.category && (
                    <span className="self-start text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/20">
                      {ex.category}
                    </span>
                  )}
                  <h3 className="mt-4 text-lg font-semibold tracking-tight">{ex.title}</h3>
                  {ex.description && (
                    <p className="mt-2 text-sm text-zinc-400 leading-relaxed line-clamp-3">{ex.description}</p>
                  )}
                  <div className="mt-5 space-y-2 text-xs text-zinc-400">
                    <div className="flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5" /> {formatRange(ex.startDate, ex.endDate)}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" /> {ex.location}
                    </div>
                  </div>
                  <button
                    onClick={() => setSelected(ex)}
                    className="mt-6 w-full flex items-center justify-center gap-2 py-3 rounded-full bg-white text-black text-xs font-semibold hover:bg-cyan-50 hover:shadow-[0_0_28px_rgba(255,255,255,0.4)] transition-all active:scale-[0.98]"
                  >
                    View floor plan <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "expos" && selected && (
          <div className="space-y-6">
            <button
              onClick={() => setSelected(null)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> All expos
            </button>

            <div className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-6 sm:p-7">
              <p className="text-xs font-medium text-cyan-300 mb-1">{selected.category || "Expo"}</p>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{selected.title}</h1>
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5" /> {formatRange(selected.startDate, selected.endDate)}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" /> {selected.location}
                </span>
              </div>
            </div>

            <FloorPlan key={selected._id} expoId={selected._id} user={user} />
          </div>
        )}

        {tab === "messages" && <Inbox />}
        {tab === "bookings" && <MyBookings />}
        {tab === "profile" && <ExhibitorProfile />}
      </main>
    </div>
  );
}