import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Download, Search } from "lucide-react";
import API from "../services/api";

const EXPORTS = [
  { key: "attendees", label: "Attendees", path: "attendees", file: "attendees.xlsx" },
  { key: "exhibitors", label: "Approved exhibitors", path: "exhibitors", file: "approved_exhibitors.xlsx" },
  { key: "booth-requests", label: "Booth requests", path: "booth-requests", file: "booth_requests.xlsx" },
  { key: "feedback", label: "Feedback", path: "feedback", file: "feedback.xlsx" },
];

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Something went wrong";
}

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : "-";
}

export default function AdminExtras({ onMessage }) {
  const [regs, setRegs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch] = useState("");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    API.get("/admin/registrations")
      .then(({ data }) => setRegs(data.registrations))
      .catch((err) => onMessage(errorText(err), "error"))
      .finally(() => setLoading(false));
  }, []);

  const groups = useMemo(() => {
    const map = new Map();
    regs.forEach((r) => {
      const id = r.expo._id;
      if (!map.has(id)) map.set(id, { id: id, expo: r.expo, users: [] });
      map.get(id).users.push({ ...r.user, registeredOn: r.createdAt });
    });
    return Array.from(map.values());
  }, [regs]);

  const selected = groups.find((g) => g.id === selectedId) || null;

  const visibleUsers = useMemo(() => {
    if (!selected) return [];
    const q = search.trim().toLowerCase();
    if (!q) return selected.users;
    return selected.users.filter(
      (u) => (u.name || "").toLowerCase().includes(q) || (u.email || "").toLowerCase().includes(q)
    );
  }, [selected, search]);

  const download = async (item) => {
    setBusy(item.key);
    try {
      const { data } = await API.get("/admin/exports/" + item.path, { responseType: "blob" });
      const url = URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = item.file;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onMessage(item.file + " downloaded");
    } catch (err) {
      onMessage("Excel download nahi ho saka. Admin login check karein.", "error");
    } finally {
      setBusy("");
    }
  };

  return (
    <div className="space-y-10">
      <section className="space-y-4">
        <div>
          <p className="text-xs font-medium text-cyan-300 mb-1">Excel exports</p>
          <h3 className="text-xl font-semibold">Download reports</h3>
          <p className="mt-1 text-xs text-zinc-500">Password kisi file mein shamil nahi hota.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {EXPORTS.map((item) => (
            <button
              key={item.key}
              onClick={() => download(item)}
              disabled={!!busy}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" />
              {busy === item.key ? "Downloading..." : item.label}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-4">
        <div>
          <p className="text-xs font-medium text-cyan-300 mb-1">Expo registrations</p>
          <h3 className="text-xl font-semibold">Attendees registered per expo</h3>
        </div>

        {loading && <p className="text-sm text-zinc-500">Loading...</p>}
        {!loading && groups.length === 0 && (
          <div className="rounded-3xl bg-black/40 border border-white/10 p-10 text-center text-sm text-zinc-500">
            Abhi koi registration nahi hai.
          </div>
        )}

        {!selected && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {groups.map((g) => (
              <button
                key={g.id}
                onClick={() => {
                  setSelectedId(g.id);
                  setSearch("");
                }}
                className="text-left rounded-3xl bg-black/40 border border-white/10 p-5 hover:border-cyan-400/40 transition-colors"
              >
                <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/20">
                  {g.expo.category || "Expo"}
                </span>
                <h4 className="mt-3 text-base font-semibold">{g.expo.title}</h4>
                <p className="mt-1 text-xs text-zinc-400">{g.expo.location}</p>
                <p className="mt-4 text-sm font-semibold text-emerald-300">
                  {g.users.length} registered
                </p>
              </button>
            ))}
          </div>
        )}

        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                onClick={() => setSelectedId(null)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-400 hover:text-white"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> All expos
              </button>
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Name ya email se dhoondhein"
                  className="w-full rounded-xl bg-white/5 border border-white/10 pl-9 pr-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60"
                />
              </div>
            </div>

            <div className="rounded-3xl bg-black/40 border border-white/10 overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="border-b border-white/10 text-left text-[11px] uppercase tracking-wide text-zinc-500">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Email</th>
                    <th className="px-4 py-3">Registered On</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {visibleUsers.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-zinc-500">
                        Koi user nahi mila.
                      </td>
                    </tr>
                  )}
                  {visibleUsers.map((u, i) => (
                    <tr key={u._id}>
                      <td className="px-4 py-3 text-zinc-500">{i + 1}</td>
                      <td className="px-4 py-3 text-zinc-200">{u.name}</td>
                      <td className="px-4 py-3 text-zinc-300">{u.email}</td>
                      <td className="px-4 py-3 text-zinc-300">{formatDate(u.registeredOn)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}