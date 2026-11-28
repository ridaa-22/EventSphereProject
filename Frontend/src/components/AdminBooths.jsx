import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import API from "../services/api";

const CATEGORIES = ["Platinum", "Gold", "Standard"];
const MAX_BULK = 500;
const MAX_ROWS = 26;

const SORTS = [
  { id: "layout", label: "Hall layout" },
  { id: "number", label: "Booth number" },
  { id: "price", label: "Price" },
  { id: "status", label: "Status" },
];

const inputClass =
  "w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60";
const selectClass = inputClass + " [color-scheme:dark]";
const labelClass = "block text-xs font-medium text-zinc-400 mb-1";

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Something went wrong";
}

function sortBooths(list, sortBy) {
  const copy = [...list];
  if (sortBy === "number") {
    copy.sort((a, b) => a.boothNumber.localeCompare(b.boothNumber, undefined, { numeric: true }));
  } else if (sortBy === "price") {
    copy.sort((a, b) => a.price - b.price);
  } else if (sortBy === "status") {
    copy.sort((a, b) => a.status.localeCompare(b.status));
  } else {
    copy.sort(
      (a, b) =>
        a.floor.localeCompare(b.floor) ||
        a.position.row - b.position.row ||
        a.position.col - b.position.col
    );
  }
  return copy;
}

function statusClass(status) {
  if (status === "Available") return "bg-emerald-500/10 text-emerald-300 border-emerald-400/25";
  if (status === "Booked") return "bg-rose-500/10 text-rose-300 border-rose-400/25";
  return "bg-zinc-500/10 text-zinc-300 border-zinc-400/25";
}

const EMPTY_BULK = {
  hall: "",
  series: "",
  zone: "",
  cols: 6,
  rows: [{ category: "Platinum", price: 1200 }],
};

export default function AdminBooths({ onMessage }) {
  const [expos, setExpos] = useState([]);
  const [expoId, setExpoId] = useState("");
  const [booths, setBooths] = useState([]);
  const [sortBy, setSortBy] = useState("layout");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState(null);
  const [bulk, setBulk] = useState(EMPTY_BULK);

  useEffect(() => {
    API.get("/admin/expos")
      .then(({ data }) => setExpos(data.expos))
      .catch((err) => onMessage(errorText(err), "error"));
  }, []);

  const loadBooths = async (id) => {
    if (!id) {
      setBooths([]);
      return;
    }
    try {
      const { data } = await API.get("/admin/expos/" + id + "/booths");
      setBooths(data.booths);
    } catch (err) {
      onMessage(errorText(err), "error");
    }
  };

  useEffect(() => {
    loadBooths(expoId);
  }, [expoId]);

  const totalToCreate = bulk.rows.length * Number(bulk.cols || 0);

  const setRow = (i, field, value) =>
    setBulk((prev) => ({
      ...prev,
      rows: prev.rows.map((r, idx) => (idx === i ? { ...r, [field]: value } : r)),
    }));

  const addRow = () =>
    setBulk((prev) => ({
      ...prev,
      rows: [...prev.rows, { category: "Standard", price: 500 }],
    }));

  const removeRow = (i) =>
    setBulk((prev) => ({ ...prev, rows: prev.rows.filter((_, idx) => idx !== i) }));

  const createBulk = async (e) => {
    e.preventDefault();
    if (!expoId) return onMessage("Select an expo first", "error");
    if (!bulk.hall.trim()) return onMessage("Hall name is required", "error");
    if (!bulk.series.trim()) return onMessage("Series is required (A, B, ...)", "error");
    if (totalToCreate > MAX_BULK) return onMessage("Maximum " + MAX_BULK + " booths per request", "error");

    setBusy(true);
    try {
      const { data } = await API.post("/admin/booths/bulk", {
        expoId: expoId,
        hall: bulk.hall.trim(),
        series: bulk.series.trim().toUpperCase(),
        zone: bulk.zone.trim(),
        cols: Number(bulk.cols),
        rows: bulk.rows.map((r) => ({ category: r.category, price: Number(r.price) })),
      });
      onMessage(data.message);
      setBulk({ ...EMPTY_BULK, hall: "", series: "" });
      loadBooths(expoId);
    } catch (err) {
      onMessage(errorText(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const payload = {
      boothNumber: editing.boothNumber,
      floor: editing.floor,
      zone: editing.zone,
      category: editing.category,
      price: Number(editing.price),
    };
    if (editing.status !== "Booked") payload.status = editing.status;
    try {
      await API.put("/admin/booths/" + editing._id, payload);
      onMessage("Booth updated");
      setEditing(null);
      loadBooths(expoId);
    } catch (err) {
      onMessage(errorText(err), "error");
    } finally {
      setBusy(false);
    }
  };

  const removeBooth = async (booth) => {
    if (!window.confirm("Delete booth " + booth.boothNumber + " (" + booth.floor + ")?")) return;
    try {
      await API.delete("/admin/booths/" + booth._id);
      onMessage("Booth deleted");
      loadBooths(expoId);
    } catch (err) {
      onMessage(errorText(err), "error");
    }
  };

  const sorted = sortBooths(booths, sortBy);

  return (
    <div className="space-y-6">
      <div>
        <label className={labelClass}>Expo</label>
        <select
          className={selectClass}
          value={expoId}
          onChange={(e) => setExpoId(e.target.value)}
        >
          <option value="" className="bg-[#0b0c10]">
            -- Choose an expo --
          </option>
          {expos.map((ex) => (
            <option key={ex._id} value={ex._id} className="bg-[#0b0c10]">
              {ex.title} {ex.isPublished ? "" : "(draft)"}
            </option>
          ))}
        </select>
      </div>

      {expoId && (
        <form
          onSubmit={createBulk}
          className="rounded-3xl bg-black/40 border border-white/10 p-5 space-y-4"
        >
          <div>
            <h3 className="text-sm font-semibold">Generate booths in bulk</h3>
            <p className="text-xs text-zinc-500">
              Har hall ki ek series hoti hai (Hall 1 = A, Hall 2 = B). Booths series-1, series-2 ... ban jayenge.
              Max {MAX_BULK} booths per request. Preview: {totalToCreate} booths.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className={labelClass}>Hall name</label>
              <input
                required
                className={inputClass}
                placeholder="Hall 1"
                value={bulk.hall}
                onChange={(e) => setBulk({ ...bulk, hall: e.target.value })}
              />
            </div>
            <div>
              <label className={labelClass}>Series</label>
              <input
                required
                maxLength={2}
                className={inputClass + " uppercase"}
                placeholder="A"
                value={bulk.series}
                onChange={(e) => setBulk({ ...bulk, series: e.target.value.toUpperCase() })}
              />
            </div>
            <div>
              <label className={labelClass}>Booths per row</label>
              <input
                required
                type="number"
                min={1}
                max={50}
                className={inputClass}
                value={bulk.cols}
                onChange={(e) => setBulk({ ...bulk, cols: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className={labelClass}>Zone (optional)</label>
            <input
              className={inputClass}
              placeholder="Main Expo Hall"
              value={bulk.zone}
              onChange={(e) => setBulk({ ...bulk, zone: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <p className="text-xs text-zinc-400">Rows (har row ek line ke booths banayegi)</p>
            {bulk.rows.map((r, i) => (
              <div key={i} className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-1 text-xs text-zinc-500 pb-2.5 text-center">{i + 1}</div>
                <div className="col-span-5">
                  <label className={labelClass}>Category</label>
                  <select
                    className={selectClass}
                    value={r.category}
                    onChange={(e) => setRow(i, "category", e.target.value)}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c} className="bg-[#0b0c10]">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-4">
                  <label className={labelClass}>Price ($)</label>
                  <input
                    required
                    type="number"
                    min={0}
                    className={inputClass}
                    value={r.price}
                    onChange={(e) => setRow(i, "price", e.target.value)}
                  />
                </div>
                <div className="col-span-2">
                  <button
                    type="button"
                    onClick={() => removeRow(i)}
                    disabled={bulk.rows.length === 1}
                    className="w-full py-2 rounded-xl bg-rose-500/15 text-rose-200 text-xs disabled:opacity-30"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={addRow}
              disabled={bulk.rows.length >= MAX_ROWS}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" /> Add row
            </button>
            <button
              type="submit"
              disabled={busy}
              className="px-5 py-2.5 rounded-full bg-white text-black text-sm font-semibold disabled:opacity-40"
            >
              {busy ? "Creating..." : "Create " + totalToCreate + " booths"}
            </button>
          </div>
        </form>
      )}

      {expoId && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-zinc-400">{booths.length} booth(s) in this expo</p>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-zinc-500">Sort by</span>
              {SORTS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSortBy(s.id)}
                  className={
                    "px-3 py-1.5 rounded-full " +
                    (sortBy === s.id ? "bg-white text-black" : "bg-white/5 text-zinc-300 hover:text-white")
                  }
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-3xl bg-black/40 border border-white/10 overflow-x-auto">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="border-b border-white/10 text-left text-[11px] uppercase tracking-wide text-zinc-500">
                <tr>
                  <th className="px-4 py-3">Booth</th>
                  <th className="px-4 py-3">Hall</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Exhibitor</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {sorted.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-zinc-500">
                      No booths yet. Generate them above.
                    </td>
                  </tr>
                )}
                {sorted.map((b) => (
                  <tr key={b._id}>
                    <td className="px-4 py-3 font-semibold">{b.boothNumber}</td>
                    <td className="px-4 py-3 text-zinc-300">{b.floor}</td>
                    <td className="px-4 py-3 text-zinc-300">{b.category}</td>
                    <td className="px-4 py-3 text-zinc-300">${Number(b.price).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <span className={"px-2.5 py-0.5 rounded-full text-[11px] border " + statusClass(b.status)}>
                        {b.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-300">
                      {b.exhibitorId ? b.exhibitorId.company || b.exhibitorId.email : "-"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setEditing({ ...b })}
                          className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs inline-flex items-center gap-1"
                        >
                          <Pencil className="h-3 w-3" /> Edit
                        </button>
                        <button
                          onClick={() => removeBooth(b)}
                          className="px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-xs inline-flex items-center gap-1"
                        >
                          <Trash2 className="h-3 w-3" /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <form
            onSubmit={saveEdit}
            className="w-full max-w-md rounded-3xl bg-[#0b0c10] border border-white/15 p-6"
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold">Edit booth {editing.boothNumber}</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="h-8 w-8 flex items-center justify-center rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Booth number</label>
                <input
                  required
                  className={inputClass}
                  value={editing.boothNumber}
                  onChange={(e) => setEditing({ ...editing, boothNumber: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Hall</label>
                <input
                  required
                  className={inputClass}
                  value={editing.floor}
                  onChange={(e) => setEditing({ ...editing, floor: e.target.value })}
                />
              </div>
              <div>
                <label className={labelClass}>Category</label>
                <select
                  className={selectClass}
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} className="bg-[#0b0c10]">
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Price ($)</label>
                <input
                  required
                  type="number"
                  min={0}
                  className={inputClass}
                  value={editing.price}
                  onChange={(e) => setEditing({ ...editing, price: e.target.value })}
                />
              </div>
              <div className="col-span-2">
                <label className={labelClass}>Status</label>
                {editing.status === "Booked" ? (
                  <p className="text-xs text-rose-300">
                    Booked. Revoke the booking from Booking Requests to free it.
                  </p>
                ) : (
                  <select
                    className={selectClass}
                    value={editing.status}
                    onChange={(e) => setEditing({ ...editing, status: e.target.value })}
                  >
                    <option value="Available" className="bg-[#0b0c10]">Available</option>
                    <option value="Maintenance" className="bg-[#0b0c10]">Maintenance (hidden from exhibitors)</option>
                  </select>
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-5 py-2.5 rounded-full bg-white/10 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy}
                className="px-5 py-2.5 rounded-full bg-white text-black text-sm font-semibold disabled:opacity-40"
              >
                {busy ? "Saving..." : "Save"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}