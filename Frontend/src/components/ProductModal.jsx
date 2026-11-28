import { useEffect, useState } from "react";
import { X, Building2 } from "lucide-react";
import API from "../services/api";

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Could not load booth details";
}

export default function ProductModal({ boothId, onClose, onCancelled, onJoinWaitlist, canWaitlist }) {
  const [booth, setBooth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!boothId) return;
    setLoading(true);
    setError("");
    setBooth(null);
    API.get("/booths/" + boothId)
      .then(({ data }) => setBooth(data.booth))
      .catch((err) => setError(errorText(err)))
      .finally(() => setLoading(false));
  }, [boothId]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, [onClose]);

  const cancelBooking = async () => {
    if (!window.confirm("Cancel your booth booking for " + booth.boothNumber + "?")) return;
    setBusy(true);
    try {
      await API.put("/booths/" + booth._id + "/cancel");
      onCancelled();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative m-auto w-full max-w-md rounded-3xl bg-[#0b0c10]/95 border border-white/15 p-6 sm:p-7 shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-5 right-5 flex h-8 w-8 items-center justify-center rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="h-4 w-4" />
        </button>

        {loading && <p className="text-sm text-zinc-500">Loading...</p>}
        {error && <p className="text-sm text-rose-300">{error}</p>}

        {booth && (
          <>
            <div className="flex items-center gap-4 pr-10">
              {booth.companyLogo ? (
                <img
                  src={booth.companyLogo}
                  alt="Company logo"
                  className="h-16 w-16 shrink-0 rounded-2xl object-contain bg-white/5 border border-white/10 p-2"
                />
              ) : (
                <div className="h-16 w-16 shrink-0 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                  <Building2 className="h-6 w-6 text-zinc-500" />
                </div>
              )}
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-[0.2em] text-cyan-300">
                  Booth {booth.boothNumber} · {booth.floor}
                </p>
                <h3 className="mt-1 text-lg font-semibold truncate">
                  {booth.companyName || "Available booth"}
                </h3>
              </div>
            </div>

            {booth.status === "Booked" && (
              <div className="mt-6 border-t border-white/10 pt-6">
                <h4 className="text-xl font-bold tracking-tight">{booth.productName || "Product"}</h4>
                <p className="mt-3 text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                  {booth.productDetails || "No product details provided."}
                </p>
              </div>
            )}

            {booth.status === "Booked" && !booth.mine && canWaitlist && (
              <button
                onClick={() => onJoinWaitlist(booth)}
                className="mt-6 w-full py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors"
              >
                Join waitlist
              </button>
            )}

            {booth.mine && (
              <button
                onClick={cancelBooking}
                disabled={busy}
                className="mt-6 w-full py-3 rounded-full bg-rose-500/15 border border-rose-400/25 text-rose-200 text-sm font-semibold hover:bg-rose-500/25 transition-colors disabled:opacity-40"
              >
                {busy ? "Cancelling..." : "Cancel my booking"}
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}