import { useEffect, useState } from "react";
import { Mail } from "lucide-react";
import API from "../services/api";

var FILTERS = ["All", "Guest", "Attendee", "Exhibitor"];
var EMAIL_OK = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/;

function isValidEmail(value) {
  return EMAIL_OK.test(value || "") && !/\.\./.test(value);
}

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Something went wrong";
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : "-";
}

function firstName(name) {
  return (name || "").trim().split(" ")[0] || "there";
}

function gmailReplyUrl(item) {
  var subject = "Re: Your message to EventSphere";
  var body =
    "Hi " + firstName(item.name) + ",\n\n" +
    "Thank you for contacting EventSphere.\n\n" +
    "Regarding your message:\n\"" + item.message + "\"\n\n\n" +
    "Best regards,\nEventSphere Team";

  return (
    "https://mail.google.com/mail/?view=cm&fs=1" +
    "&to=" + encodeURIComponent(item.email) +
    "&su=" + encodeURIComponent(subject) +
    "&body=" + encodeURIComponent(body)
  );
}

export default function AdminContacts({ onMessage }) {
  var [role, setRole] = useState("All");
  var [items, setItems] = useState([]);
  var [loading, setLoading] = useState(true);
  var [openId, setOpenId] = useState(null);

  function load(selected) {
    setLoading(true);
    API.get("/contact", { params: { role: selected } })
      .then(function (res) {
        setItems(res.data.messages);
      })
      .catch(function (err) {
        onMessage(errorText(err), "error");
      })
      .finally(function () {
        setLoading(false);
      });
  }

  useEffect(function () {
    load(role);
  }, [role]);

  function toggle(item) {
    setOpenId(openId === item._id ? null : item._id);
    if (!item.isRead) {
      API.put("/contact/" + item._id + "/read").then(function () {
        setItems(function (prev) {
          return prev.map(function (x) {
            return x._id === item._id ? Object.assign({}, x, { isRead: true }) : x;
          });
        });
      });
    }
  }

  var unread = items.filter(function (x) { return !x.isRead; }).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-cyan-300 mb-1">Contact messages</p>
          <h3 className="text-xl font-semibold">
            Messages ({items.length}){unread > 0 ? " · " + unread + " unread" : ""}
          </h3>
        </div>
        <div className="inline-flex gap-1 p-1 rounded-full bg-white/5 border border-white/10 w-fit">
          {FILTERS.map(function (f) {
            return (
              <button
                key={f}
                onClick={function () { setRole(f); }}
                className={"px-4 py-1.5 rounded-full text-xs font-medium transition-colors " + (role === f ? "bg-white text-black" : "text-zinc-400 hover:text-white")}
              >
                {f}
              </button>
            );
          })}
        </div>
      </div>

      {loading && <p className="text-sm text-zinc-500">Loading messages...</p>}
      {!loading && items.length === 0 && (
        <div className="rounded-3xl bg-black/40 border border-white/10 p-10 text-center text-sm text-zinc-500">
          No messages for this filter.
        </div>
      )}

      <div className="space-y-3">
        {items.map(function (item) {
          var isOpen = openId === item._id;
          var validEmail = isValidEmail(item.email);

          return (
            <div key={item._id} className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-5">
              <div
                role="button"
                tabIndex={0}
                onClick={function () { toggle(item); }}
                className="cursor-pointer"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {!item.isRead && <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-400" />}
                    <span className="text-sm font-semibold truncate">{item.name}</span>
                    <span className="text-xs text-zinc-400 truncate">{item.email}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/20">{item.role}</span>
                    <span className="text-[11px] text-zinc-500">{formatDate(item.createdAt)}</span>
                  </div>
                </div>

                {item.subject && <p className="mt-2 text-sm font-medium text-zinc-200">{item.subject}</p>}
                <p className={"mt-2 text-sm text-zinc-400 leading-relaxed " + (isOpen ? "whitespace-pre-line" : "line-clamp-2")}>
                  {item.message}
                </p>
              </div>

              {isOpen && (
                <div className="mt-4">
                  {validEmail ? (
                    <a
                      href={gmailReplyUrl(item)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-cyan-50 transition-colors"
                    >
                      <Mail className="h-3.5 w-3.5" /> Reply by Gmail
                    </a>
                  ) : (
                    <p className="text-xs text-rose-300">
                     This user's email is not valid  ({item.email}), so a reply cannot be sent.
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}