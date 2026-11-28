import { useEffect, useState } from "react";
import { BellRing, CheckCircle2, XCircle } from "lucide-react";
import API from "../services/api";

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Something went wrong";
}

export default function MyOffers({ onChanged }) {
  const [offers, setOffers] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = async () => {
    try {
      const { data } = await API.get("/booths/offers");
      setOffers(data.offers);
    } catch (err) {
      /* silent: exhibitor ke liye offers optional hain */
    }
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, []);

  const act = async (id, action) => {
    setBusyId(id);
    try {
      const { data } = await API.post("/booths/offers/" + id + "/" + action);
      setNotice({ type: "success", text: data.message });
      if (onChanged) onChanged();
    } catch (err) {
      setNotice({ type: "error", text: errorText(err) });
    } finally {
      setBusyId(null);
      load();
      setTimeout(() => setNotice(null), 5000);
    }
  };

  if (offers.length === 0 && !notice) return null;

  return (
    <div className="rounded-3xl bg-cyan-500/[0.06] border border-cyan-400/25 backdrop-blur-xl p-5 sm:p-6 space-y-4">
      <div className="flex items-center gap-2 text-cyan-200">
        <BellRing className="h-4 w-4" />
        <span className="text-sm font-semibold">Booth available for you</span>
      </div>

      {offers.map((o) => (
        <div
          key={o._id}
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl bg-black/30 border border-white/10 p-4"
        >
          <div>
            <p className="text-sm font-semibold">
              {o.booth ? o.booth.boothNumber : "-"} · {o.booth && o.booth.floor}
            </p>
            <p className="text-xs text-zinc-400 mt-0.5">
              {o.booth && o.booth.expoId ? o.booth.expoId.title : ""} · Accept by{" "}
              {new Date(o.offerExpiresAt).toLocaleString()}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              disabled={busyId === o._id}
              onClick={() => act(o._id, "accept")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-emerald-500/15 border border-emerald-400/25 text-emerald-200 text-xs font-medium hover:bg-emerald-500/25 disabled:opacity-40"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Accept
            </button>
            <button
              disabled={busyId === o._id}
              onClick={() => act(o._id, "decline")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-rose-500/15 border border-rose-400/25 text-rose-200 text-xs font-medium hover:bg-rose-500/25 disabled:opacity-40"
            >
              <XCircle className="h-3.5 w-3.5" /> Decline
            </button>
          </div>
        </div>
      ))}

      {notice && (
        <p className={"text-xs " + (notice.type === "error" ? "text-rose-300" : "text-emerald-300")}>
          {notice.text}
        </p>
      )}
    </div>
  );
}