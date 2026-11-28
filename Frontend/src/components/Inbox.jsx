import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Search, Send, AlertCircle, CheckCircle2 } from "lucide-react";
import API from "../services/api";

const MAX = 1000;

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Something went wrong";
}

function timeText(value) {
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

// Company logo agar ho to wo dikhega, warna company ka pehla letter
function Avatar({ user, size }) {
  const box = size === "lg" ? "h-12 w-12" : "h-9 w-9";
  if (user.companyLogo) {
    return (
      <img
        src={user.companyLogo}
        alt={user.company || user.name}
        className={box + " shrink-0 rounded-full object-contain bg-white border border-white/10 p-1"}
      />
    );
  }
  const letter = (user.company || user.name || "E").charAt(0).toUpperCase();
  return (
    <div className={box + " shrink-0 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-sm font-bold"}>
      {letter}
    </div>
  );
}

export default function Inbox() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [unread, setUnread] = useState({});
  const [active, setActive] = useState(null);
  const [thread, setThread] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState(null);
  const endRef = useRef(null);

  const flash = (message, type) => {
    setNotice({ message: message, type: type || "success" });
    setTimeout(() => setNotice(null), 4000);
  };

  const loadDirectory = useCallback(async () => {
    try {
      const { data } = await API.get("/messages/directory");
      setUsers(data.users);
    } catch (err) {
      setNotice({ message: errorText(err), type: "error" });
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  const loadUnread = useCallback(async () => {
    try {
      const { data } = await API.get("/messages/unread");
      setUnread(data.counts);
    } catch (err) {
      /* poll ka error chhupa do */
    }
  }, []);

  const loadThread = useCallback(
    async (otherId) => {
      try {
        const { data } = await API.get("/messages/with/" + otherId);
        setThread(data.messages);
        setActive((prev) => (prev && prev._id === otherId ? { ...prev, ...data.user } : prev));
        await API.post("/messages/read", { senderId: otherId });
        loadUnread();
      } catch (err) {
        flash(errorText(err), "error");
      }
    },
    [loadUnread]
  );

  // Directory aur unread count
  useEffect(() => {
    loadDirectory();
    loadUnread();
    const dirTimer = setInterval(loadDirectory, 60000);
    const unreadTimer = setInterval(loadUnread, 5000);
    return () => {
      clearInterval(dirTimer);
      clearInterval(unreadTimer);
    };
  }, [loadDirectory, loadUnread]);

  // Khuli chat: har 3 second mein refresh
  useEffect(() => {
    if (!active) {
      setThread([]);
      return;
    }
    loadThread(active._id);
    const timer = setInterval(() => loadThread(active._id), 3000);
    return () => clearInterval(timer);
  }, [active && active._id, loadThread]);

  // Naya message aane par neeche scroll
  useEffect(() => {
    if (endRef.current) endRef.current.scrollIntoView({ behavior: "smooth" });
  }, [thread.length, active]);

  const openChat = (u) => {
    setText("");
    setActive(u);
  };

  const send = async (e) => {
    e.preventDefault();
    const body = text.trim();
    if (!body || !active || sending) return;
    if (body.length > MAX) {
      flash("Message 1000 characters se zyada nahi ho sakta.", "error");
      return;
    }

    setSending(true);
    try {
      const { data } = await API.post("/messages", { receiverId: active._id, body: body });
      setThread((prev) => [...prev, data.message]);
      setText("");
    } catch (err) {
      flash(errorText(err), "error");
    } finally {
      setSending(false);
    }
  };

  const filtered = users.filter((u) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (u.company || "").toLowerCase().includes(q) || (u.name || "").toLowerCase().includes(q);
  });

  const noticeEl = notice && (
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
      {notice.message}
    </div>
  );

  // Directory: sab approved exhibitors, company name aur logo ke saath
  if (!active) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-cyan-300 mb-1">Exhibitor directory</p>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Messages</h2>
            <p className="mt-1 text-sm text-zinc-400">Approved exhibitors ko message karein.</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Company ya naam se dhoondhein"
              className="w-full rounded-xl bg-white/5 border border-white/10 pl-9 pr-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60"
            />
          </div>
        </div>

        {noticeEl}
        {loadingUsers && <p className="text-sm text-zinc-500">Loading...</p>}
        {!loadingUsers && filtered.length === 0 && (
          <div className="rounded-3xl bg-black/40 border border-white/10 p-10 text-center text-sm text-zinc-500">
            No approved exhibitors found.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((u) => {
            const count = unread[u._id] || 0;
            return (
              <div
                key={u._id}
                className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-5 flex flex-col justify-between gap-5"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <Avatar user={u} size="lg" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{u.company || "-"}</p>
                    <p className="text-xs text-zinc-400 truncate">{u.name}</p>
                  </div>
                </div>

                <div className="relative">
                  {count > 0 && (
                    <span className="absolute -top-2 right-0 px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                      {count} new
                    </span>
                  )}
                  <button
                    onClick={() => openChat(u)}
                    className="w-full py-2.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-cyan-50 transition-colors"
                  >
                    Message
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // Chat view: header mein company name aur logo, jaise WhatsApp
  return (
    <div className="space-y-4">
      {noticeEl}
      <div className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 overflow-hidden flex flex-col h-[70vh] min-h-[480px]">
        <div className="flex items-center gap-3 px-5 py-4 border-b border-white/10">
          <button
            onClick={() => setActive(null)}
            className="h-8 w-8 flex items-center justify-center rounded-full bg-white/5 border border-white/10 text-zinc-300 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <Avatar user={active} />
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{active.company || "-"}</p>
            <p className="text-[11px] text-zinc-400 truncate">{active.name}</p>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-3">
          {thread.length === 0 && (
            <p className="text-sm text-zinc-500 text-center py-10">Abhi koi message nahi. Pehla message bhejein.</p>
          )}
          {thread.map((m) => (
            <div key={m._id} className={"flex " + (m.mine ? "justify-end" : "justify-start")}>
              <div
                className={
                  "max-w-[75%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed whitespace-pre-line break-words " +
                  (m.mine ? "bg-cyan-500/15 border border-cyan-400/25" : "bg-white/5 border border-white/10")
                }
              >
                {m.body}
                <div className="mt-1 text-[10px] text-zinc-500 text-right">{timeText(m.createdAt)}</div>
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        <form onSubmit={send} className="flex items-end gap-3 px-5 py-4 border-t border-white/10">
          <textarea
            rows={2}
            maxLength={MAX}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(e);
              }
            }}
            placeholder={"Message " + (active.company || active.name) + " ko... (Enter bhejega)"}
            className="flex-1 rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60 resize-none"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="h-10 w-10 shrink-0 flex items-center justify-center rounded-full bg-white text-black disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}