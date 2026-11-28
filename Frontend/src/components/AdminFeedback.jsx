import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, Trash2, Star } from "lucide-react";
import API from "../services/api";

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Something went wrong";
}

function formatDate(value) {
  return value ? new Date(value).toLocaleDateString() : "-";
}

function Stars({ count }) {
  var items = [];
  for (var i = 0; i < 5; i++) {
    items.push(
      <Star key={i} className={"h-3.5 w-3.5 " + (i < count ? "text-amber-300 fill-amber-300" : "text-zinc-600")} />
    );
  }
  return <div className="flex items-center gap-0.5">{items}</div>;
}

export default function AdminFeedback({ onMessage }) {
  var [items, setItems] = useState([]);
  var [loading, setLoading] = useState(true);
  var [search, setSearch] = useState("");
  var [busyId, setBusyId] = useState(null);

  function load() {
    setLoading(true);
    API.get("/feedback")
      .then(function (res) {
        setItems(res.data.feedbacks);
      })
      .catch(function (err) {
        onMessage(errorText(err), "error");
      })
      .finally(function () {
        setLoading(false);
      });
  }

  useEffect(function () {
    load();
  }, []);

  var visible = useMemo(
    function () {
      var q = search.trim().toLowerCase();
      if (!q) return items;
      return items.filter(function (f) {
        return (
          (f.name || "").toLowerCase().includes(q) ||
          (f.email || "").toLowerCase().includes(q) ||
          (f.message || "").toLowerCase().includes(q)
        );
      });
    },
    [items, search]
  );

  function remove(item) {
    if (!window.confirm("Delete this feedback?")) return;
    setBusyId(item._id);
    API.delete("/feedback/" + item._id)
      .then(function () {
        setItems(function (prev) {
          return prev.filter(function (x) {
            return x._id !== item._id;
          });
        });
        onMessage("Feedback deleted");
      })
      .catch(function (err) {
        onMessage(errorText(err), "error");
      })
      .finally(function () {
        setBusyId(null);
      });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-300 mb-1">User feedback</p>
          <h3 className="text-xl font-semibold">Feedback ({visible.length})</h3>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              value={search}
              onChange={function (e) { setSearch(e.target.value); }}
              placeholder="Search by name, email or message"
              className="w-full rounded-xl bg-white/5 border border-white/10 pl-9 pr-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60"
            />
          </div>
          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {loading && <p className="text-sm text-zinc-500">Loading feedback...</p>}
      {!loading && visible.length === 0 && (
        <div className="rounded-3xl bg-black/40 border border-white/10 p-10 text-center text-sm text-zinc-500">
          Koi feedback nahi mila.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {visible.map(function (item) {
          return (
            <div key={item._id} className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{item.name || "Anonymous"}</p>
                    <p className="text-xs text-zinc-400 truncate">{item.email || "-"}</p>
                  </div>
                  <Stars count={Number(item.rating) || 0} />
                </div>
                <p className="mt-3 text-sm text-zinc-300 leading-relaxed whitespace-pre-line break-words">{item.message}</p>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-white/10">
                <span className="text-[11px] text-zinc-500">{formatDate(item.createdAt)}</span>
                <button
                  type="button"
                  onClick={function () { remove(item); }}
                  disabled={busyId === item._id}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/25 text-rose-200 text-xs font-medium disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" /> {busyId === item._id ? "Deleting..." : "Delete"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}