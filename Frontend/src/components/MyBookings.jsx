import { useCallback, useEffect, useState } from "react";
import { CalendarDays, XCircle, AlertCircle, CheckCircle2 } from "lucide-react";
import API from "../services/api";

const DAY = 24 * 60 * 60 * 1000;

const STATUS = {
  requested: { label: "Pending approval", cls: "bg-amber-500/10 text-amber-300 border-amber-400/25" },
  waitlisted: { label: "Waitlist", cls: "bg-violet-500/10 text-violet-300 border-violet-400/25" },
  offered: { label: "Offer: accept now", cls: "bg-cyan-500/10 text-cyan-300 border-cyan-400/25" },
  approved: { label: "Confirmed", cls: "bg-emerald-500/10 text-emerald-300 border-emerald-400/25" },
  rejected: { label: "Rejected", cls: "bg-rose-500/10 text-rose-300 border-rose-400/25" },
  declined: { label: "Declined", cls: "bg-zinc-500/10 text-zinc-300 border-zinc-400/25" },
  expired: { label: "Offer expired", cls: "bg-zinc-500/10 text-zinc-300 border-zinc-400/25" },
  cancelled: { label: "Cancelled", cls: "bg-zinc-500/10 text-zinc-300 border-zinc-400/25" },
};

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Something went wrong";
}

// Expo se 14 din pehle tak cancel allowed (UI ka check, asli check backend mein hai)
function canCancel(r) {
  if (r.status !== "approved" || !r.booth || !r.booth.expoId) return false;
  const deadline = new Date(new Date(r.booth.expoId.startDate).getTime() - 14 * DAY);
  return new Date() <= deadline;
}

export default function MyBookings() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  const flash = (type, text) => {
    setNotice({ type: type, text: text });
    setTimeout(() => setNotice(null), 5000);
  };

  const load = useCallback(async () => {
    try {
      const { data } = await API.get("/booths/mine");
      setRequests(data.requests);
    } catch (err) {
      flash("error", errorText(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [load]);

  const cancelBooth = async (r) => {
    if (!window.confirm("Cancel booth " + r.booth.boothNumber + "?")) return;
    setBusyId(r._id);
    try {
      const { data } = await API.put("/booths/" + r.booth._id + "/cancel");
      flash("success", data.message);
      load();
    } catch (err) {
      flash("error", errorText(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-cyan-300 mb-1">My bookings</p>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Your booth requests</h2>
        <p className="mt-1 text-sm text-zinc-400">Your request status, waitlist position and confirmed booths will appear here.</p>
      </div>

      {notice && (
        <div className={"flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm " + (notice.type === "error" ? "bg-rose-950/80 border-rose-500/40 text-rose-200" : "bg-[#0b1322]/90 border-cyan-500/40 text-white")}>
          {notice.type === "error" ? <AlertCircle className="h-4 w-4 text-rose-400" /> : <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
          {notice.text}
        </div>
      )}

      {loading && <p className="text-sm text-zinc-500">Loading...</p>}
      {!loading && requests.length === 0 && (
        <div className="rounded-3xl bg-black/40 border border-white/10 p-10 text-center text-sm text-zinc-500">
          No booking requests yet.
        </div>
      )}

      <div className="space-y-4">
        {requests.map((r) => {
          const st = STATUS[r.status] || STATUS.cancelled;
          return (
            <div key={r._id} className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-lg font-bold">{r.booth ? r.booth.boothNumber : "-"}</span>
                  {r.booth && <span className="text-xs text-zinc-400">{r.booth.floor} · {r.booth.category}</span>}
                  <span className={"text-[11px] px-2.5 py-0.5 rounded-full border " + st.cls}>{st.label}</span>
                  {r.status === "waitlisted" && r.position && (
                    <span className="text-[11px] text-violet-200">Position #{r.position}</span>
                  )}
                </div>
                <p className="mt-2 text-sm text-zinc-300 truncate">
                  {r.productName}
                  {r.booth && r.booth.expoId ? " · " + r.booth.expoId.title : ""}
                </p>
                <p className="mt-1 text-[11px] text-zinc-500 flex items-center gap-1.5">
                  <CalendarDays className="h-3 w-3" />
                  Requested {new Date(r.createdAt).toLocaleDateString()}
                </p>
              </div>

              {canCancel(r) && (
                <button
                  onClick={() => cancelBooth(r)}
                  disabled={busyId === r._id}
                  className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-500/15 border border-rose-400/25 text-rose-200 text-xs font-medium hover:bg-rose-500/25 disabled:opacity-40"
                >
                  <XCircle className="h-3.5 w-3.5" /> Cancel booth
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}