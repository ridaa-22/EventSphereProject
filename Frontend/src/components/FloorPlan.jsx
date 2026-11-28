import { useCallback, useEffect, useState } from "react";
import { RefreshCw, X, CheckCircle2, AlertCircle } from "lucide-react";
import ProductModal from "./ProductModal";
import API from "../services/api";

const CATEGORY_DOT = {
  Platinum: "bg-white/70",
  Gold: "bg-white/50",
  Standard: "bg-white/30",
};

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Something went wrong";
}

function label(booth) {
  return booth.floor + " · " + booth.boothNumber;
}

function tileState(booth) {
  if (booth.status === "Maintenance") return "maintenance";
  if (booth.status === "Booked") return booth.mine ? "mine" : "occupied";
  return "open";
}

const STATE_UI = {
  open: {
    card: "border-white/10 bg-white/[0.03] hover:bg-white/[0.07] hover:border-cyan-400/40 cursor-pointer",
    pill: "bg-emerald-500/10 text-emerald-300 border-emerald-400/25",
    label: "Open",
  },
  mine: {
    card: "border-cyan-400/60 bg-cyan-500/10 ring-1 ring-cyan-400/40 hover:bg-cyan-500/15 cursor-pointer",
    pill: "bg-cyan-500/15 text-cyan-200 border-cyan-400/30",
    label: "Your booth",
  },
  occupied: {
    card: "border-white/5 bg-white/[0.02] opacity-70 hover:bg-white/[0.05] hover:border-white/15 cursor-pointer",
    pill: "bg-rose-500/10 text-rose-300 border-rose-400/25",
    label: "Occupied",
  },
  maintenance: {
    card: "border-white/5 bg-white/[0.02] opacity-40 cursor-not-allowed",
    pill: "bg-zinc-500/10 text-zinc-400 border-zinc-400/25",
    label: "Unavailable",
  },
};

// Hall ka number nikal kar sort: Hall 1, Hall 2, Hall 3 ...
function hallNumber(name) {
  var n = parseInt(String(name).replace(/\D/g, ""), 10);
  return isNaN(n) ? 0 : n;
}

function groupByFloor(booths) {
  const order = [];
  const map = {};
  booths.forEach((b) => {
    if (!map[b.floor]) {
      map[b.floor] = [];
      order.push(b.floor);
    }
    map[b.floor].push(b);
  });
  order.sort((a, b) => hallNumber(a) - hallNumber(b));
  return order.map((floor) => ({ floor: floor, booths: map[floor] }));
}

// Row-by-row cells; khaali jagah ke liye null. Row label bhi return hota hai.
function buildGrid(booths) {
  let cols = 0;
  const rowsMap = {};
  const rowLabels = {};

  booths.forEach((b) => {
    const r = b.position ? b.position.row : 0;
    const c = b.position ? b.position.col : 0;
    cols = Math.max(cols, c + 1);
    if (!rowsMap[r]) rowsMap[r] = {};
    rowsMap[r][c] = b;
    if (!rowLabels[r]) rowLabels[r] = b.series || b.boothNumber.split("-")[0];
  });

  const rowIndexes = Object.keys(rowsMap).map(Number).sort((a, b) => a - b);
  const rows = rowIndexes.map((r) => ({
    label: rowLabels[r],
    cells: Array.from({ length: cols }, (_, c) => rowsMap[r][c] || null),
  }));

  return { cols: cols, rows: rows };
}

export default function FloorPlan({ expoId, user }) {
  const [booths, setBooths] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState(null);
  const [productName, setProductName] = useState("");
  const [productDetails, setProductDetails] = useState("");
  const [notice, setNotice] = useState(null);
  const [productBoothId, setProductBoothId] = useState(null);

  const flash = (message, type) => {
    setNotice({ message: message, type: type || "success" });
    setTimeout(() => setNotice(null), 4000);
  };

  const loadBooths = useCallback(async () => {
    try {
      const { data } = await API.get("/booths", { params: { expoId: expoId } });
      setBooths(data.booths || []);
    } catch (err) {
      flash(errorText(err), "error");
    } finally {
      setLoading(false);
    }
  }, [expoId]);

  useEffect(() => {
    loadBooths();
    const timer = setInterval(loadBooths, 15000);
    return () => clearInterval(timer);
  }, [loadBooths]);

  const resetForm = () => {
    setProductName("");
    setProductDetails("");
  };

  const confirmBooking = async (e) => {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    try {
      const { data } = await API.post("/booths/book", {
        boothId: selected._id,
        productName: productName.trim(),
        productDetails: productDetails.trim(),
      });
      flash(data.message);
      setSelected(null);
      resetForm();
      await loadBooths();
    } catch (err) {
      flash(errorText(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const handleTileClick = (booth) => {
    const state = tileState(booth);
    if (state === "open") {
      setSelected(booth);
      resetForm();
    } else if (state === "occupied" || state === "mine") {
      setProductBoothId(booth._id);
    }
  };

  const halls = groupByFloor(booths);
  const totalOpen = booths.filter((b) => b.status === "Available").length;

  return (
    <div className="space-y-8">
      {notice && (
        <div
          className={
            "fixed top-24 right-6 z-50 flex items-center gap-2 max-w-sm px-5 py-3 rounded-2xl border text-sm backdrop-blur-xl shadow-2xl " +
            (notice.type === "error"
              ? "bg-rose-950/90 border-rose-500/40 text-rose-200"
              : "bg-[#0b1322]/90 border-cyan-500/40 text-white")
          }
        >
          {notice.type === "error" ? (
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
          )}
          {notice.message}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-300 mb-1">Live floor plan</p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Select your booth</h2>
          <p className="mt-1 text-sm text-zinc-400">
            {totalOpen} of {booths.length} booths open. Click an open booth to request it, or a booked booth to view its product.
          </p>
        </div>
        <button
          onClick={loadBooths}
          className="inline-flex items-center gap-2 self-start px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      <div className="flex flex-wrap gap-3 text-xs">
        <span className="px-3 py-1 rounded-full border bg-emerald-500/10 text-emerald-300 border-emerald-400/25">Open</span>
        <span className="px-3 py-1 rounded-full border bg-cyan-500/15 text-cyan-200 border-cyan-400/30">Your booth</span>
        <span className="px-3 py-1 rounded-full border bg-rose-500/10 text-rose-300 border-rose-400/25">Occupied</span>
      </div>

      {loading && <p className="text-sm text-zinc-500">Loading floor plan...</p>}
      {!loading && halls.length === 0 && (
        <p className="text-sm text-zinc-500">No booths have been added to this expo yet.</p>
      )}

      {halls.map((hall) => {
        const grid = buildGrid(hall.booths);
        const openCount = hall.booths.filter((b) => b.status === "Available").length;

        return (
          <section
            key={hall.floor}
            className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-5 sm:p-7"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold">{hall.floor}</h3>
                <p className="text-xs text-zinc-500 mt-0.5">{hall.booths.length} booths</p>
              </div>
              <span className="text-xs text-zinc-400">{openCount} open</span>
            </div>

            <div className="overflow-x-auto">
              <div className="inline-flex flex-col gap-3 min-w-full">
                {grid.rows.map((row, rIdx) => (
                  <div key={rIdx} className="flex items-stretch gap-3">
                    <div className="w-8 shrink-0 flex items-center justify-center text-xs font-semibold text-zinc-500">
                      {row.label}
                    </div>
                    <div
                      className="grid gap-3 flex-1"
                      style={{ gridTemplateColumns: "repeat(" + grid.cols + ", minmax(130px, 1fr))" }}
                    >
                      {row.cells.map((booth, cIdx) => {
                        if (!booth) return <div key={cIdx} />;

                        const state = tileState(booth);
                        const ui = STATE_UI[state];
                        const isSelected = selected && selected._id === booth._id;
                        const disabled = busy || state === "maintenance";

                        return (
                          <button
                            key={booth._id}
                            type="button"
                            onClick={() => handleTileClick(booth)}
                            disabled={disabled}
                            title={booth.dimensions + (booth.specs ? " · " + booth.specs : "")}
                            className={
                              "group relative text-left rounded-2xl border p-3.5 transition-all duration-200 " +
                              ui.card +
                              (isSelected ? " ring-2 ring-cyan-400 scale-[1.02]" : "")
                            }
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-lg font-bold tracking-tight">{booth.boothNumber}</span>
                              <span
                                className={"mt-1 h-2 w-2 rounded-full " + (CATEGORY_DOT[booth.category] || "bg-white/30")}
                              />
                            </div>

                            <div className="mt-2">
                              <span className={"inline-flex px-2 py-0.5 rounded-full text-[10px] font-medium border " + ui.pill}>
                                {ui.label}
                              </span>
                            </div>

                            {state === "occupied" && (booth.companyName || booth.productName) && (
                              <div className="mt-2 text-[11px] text-zinc-300 truncate">
                                {booth.companyName}
                                {booth.productName ? " · " + booth.productName : ""}
                              </div>
                            )}

                            <div className="mt-3 flex items-end justify-between gap-2">
                              <span className="text-sm font-semibold text-white">
                                ${Number(booth.price || 0).toLocaleString()}
                              </span>
                              <span className="text-[10px] text-zinc-500 uppercase tracking-wide">{booth.category}</span>
                            </div>

                            {booth.dimensions && (
                              <div className="mt-2 text-[10px] text-zinc-500 truncate opacity-0 group-hover:opacity-100 transition-opacity">
                                {booth.dimensions}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      })}

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 overflow-y-auto">
          <form
            onSubmit={confirmBooking}
            className="relative m-auto w-full max-w-md rounded-3xl bg-[#0b0c10] border border-white/15 p-6 shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-cyan-300">Booth request</p>
                <h3 className="mt-1 text-lg font-semibold">{label(selected)}</h3>
                <p className="mt-1 text-xs text-zinc-400">
                  {selected.category} · {selected.dimensions} · ${Number(selected.price || 0).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="h-8 w-8 flex items-center justify-center rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {selected.specs && (
              <p className="mt-4 text-xs text-zinc-400 border-t border-white/10 pt-4">{selected.specs}</p>
            )}

            <div className="mt-5 space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">Product name</label>
                <input
                  required
                  type="text"
                  maxLength={120}
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  placeholder="AI Chatbot Platform"
                  className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1.5">
                  Product details <span className="text-zinc-600">(max 1000 characters)</span>
                </label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={productDetails}
                  onChange={(e) => setProductDetails(e.target.value)}
                  placeholder="What this product does, who it is for, key features..."
                  className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60 resize-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full mt-6 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 disabled:opacity-40 transition-colors"
            >
              {busy ? "Sending..." : selected.status === "Booked" ? "Join waitlist" : "Send request"}
            </button>
          </form>
        </div>
      )}

      {productBoothId && (
        <ProductModal
          boothId={productBoothId}
          canWaitlist={!!user && user.role === "Exhibitor"}
          onJoinWaitlist={(b) => {
            setProductBoothId(null);
            setSelected(b);
            resetForm();
          }}
          onClose={() => setProductBoothId(null)}
          onCancelled={() => {
            setProductBoothId(null);
            flash("Booking cancelled. The booth is open again.");
            loadBooths();
          }}
        />
      )}
    </div>
  );
}