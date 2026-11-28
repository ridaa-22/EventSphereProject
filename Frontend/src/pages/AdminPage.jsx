import { useEffect, useState } from "react";
import {
  Users,
  Building2,
  Ticket,
  CalendarCheck,
  CheckCircle2,
  XCircle,
  Trash2,
  RotateCcw,
  LogOut,
  Layers,
  AlertCircle,
  FileText,
} from "lucide-react";
import API from "../services/api";
import AdminExpos from "../components/AdminExpos";
import AdminBooths from "../components/AdminBooths";
import AdminExtras from "../components/AdminExtras";
import AdminFeedback from "../components/AdminFeedback";
import AdminContacts from "../components/AdminContacts";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "expos", label: "Expos" },
  { id: "booths", label: "Booths" },
  { id: "extras", label: "Registrations & Exports" },
  { id: "exhibitors", label: "Exhibitors" },
  { id: "requests", label: "Booking Requests" },
  { id: "booked", label: "Booked Booths" },
  { id: "attendees", label: "Attendees" },
  { id: "feedback", label: "Feedback" },
  { id: "contacts", label: "Contact messages" },
];

const EXHIBITOR_FILTERS = ["pending", "approved", "rejected", "all"];
const REQUEST_FILTERS = ["requested", "waitlisted", "offered", "approved", "rejected", "cancelled", "all"];

const thClass = "px-4 py-3 text-left text-[11px] font-medium uppercase tracking-wide text-zinc-500";
const tdClass = "px-4 py-3 text-sm text-zinc-200 align-middle";

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString();
}

function StatusBadge({ status }) {
  const styles = {
    pending: "bg-amber-500/10 text-amber-300 border-amber-400/25",
    requested: "bg-amber-500/10 text-amber-300 border-amber-400/25",
    waitlisted: "bg-violet-500/10 text-violet-300 border-violet-400/25",
    offered: "bg-cyan-500/10 text-cyan-300 border-cyan-400/25",
    approved: "bg-emerald-500/10 text-emerald-300 border-emerald-400/25",
    rejected: "bg-rose-500/10 text-rose-300 border-rose-400/25",
    declined: "bg-zinc-500/10 text-zinc-300 border-zinc-400/25",
    expired: "bg-zinc-500/10 text-zinc-300 border-zinc-400/25",
    cancelled: "bg-zinc-500/10 text-zinc-300 border-zinc-400/25",
  };
  return (
    <span
      className={
        "inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-medium border capitalize " +
        (styles[status] || styles.cancelled)
      }
    >
      {status}
    </span>
  );
}

function StatCard({ icon: Icon, label, value, hint }) {
  return (
    <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-5">
      <div className="flex items-center justify-between">
        <span className="text-xs text-zinc-400">{label}</span>
        <Icon className="h-4 w-4 text-cyan-300" />
      </div>
      <div className="mt-3 text-3xl font-bold tracking-tight">{value}</div>
      {hint && <p className="mt-1 text-[11px] text-zinc-500">{hint}</p>}
    </div>
  );
}

function FilterPills({ options, value, onChange }) {
  return (
    <div className="inline-flex flex-wrap gap-1 p-1 rounded-full bg-white/[0.04] border border-white/10">
      {options.map((opt) => (
        <button
          key={opt}
          onClick={() => onChange(opt)}
          className={
            "px-3 py-1 rounded-full text-xs font-medium capitalize transition-colors " +
            (value === opt ? "bg-white text-black" : "text-zinc-400 hover:text-white")
          }
        >
          {opt}
        </button>
      ))}
    </div>
  );
}

function ActionButton({ onClick, disabled, tone, children }) {
  const tones = {
    default: "bg-white/10 hover:bg-white/20 text-white",
    success: "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 border border-emerald-400/25",
    danger: "bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/25",
  };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={
        "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed " +
        (tones[tone || "default"])
      }
    >
      {children}
    </button>
  );
}

function EmptyRow({ colSpan, text }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-10 text-center text-sm text-zinc-500">
        {text}
      </td>
    </tr>
  );
}

export default function AdminPage({ user, onLogout }) {
  const [tab, setTab] = useState("overview");
  const [stats, setStats] = useState(null);
  const [bookedBooths, setBookedBooths] = useState([]);
  const [exhibitors, setExhibitors] = useState([]);
  const [exFilter, setExFilter] = useState("pending");
  const [requests, setRequests] = useState([]);
  const [reqFilter, setReqFilter] = useState("requested");
  const [attendees, setAttendees] = useState([]);
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState(null);

  const flash = (message, type) => {
    setNotice({ message: message, type: type || "success" });
    setTimeout(() => setNotice(null), 4000);
  };

  const errorText = (err) =>
    (err.response && err.response.data && err.response.data.message) || "Something went wrong";

  const loadDashboard = async () => {
    const { data } = await API.get("/admin/dashboard");
    setStats(data.stats);
    setBookedBooths(data.bookedBooths);
  };

  const loadExhibitors = async () => {
    const query = exFilter === "all" ? "" : "?status=" + exFilter;
    const { data } = await API.get("/admin/exhibitors" + query);
    setExhibitors(data.exhibitors);
  };

  const loadRequests = async () => {
    const query = reqFilter === "all" ? "" : "?status=" + reqFilter;
    const { data } = await API.get("/admin/booking-requests" + query);
    setRequests(data.requests);
  };

  const loadAttendees = async () => {
    const { data } = await API.get("/admin/attendees");
    setAttendees(data.attendees);
  };

  const reloadAll = async () => {
    await Promise.all([loadDashboard(), loadExhibitors(), loadRequests(), loadAttendees()]);
  };

  useEffect(() => {
    loadDashboard().catch((err) => flash(errorText(err), "error"));
    loadAttendees().catch((err) => flash(errorText(err), "error"));
  }, []);

  useEffect(() => {
    loadExhibitors().catch((err) => flash(errorText(err), "error"));
  }, [exFilter]);

  useEffect(() => {
    loadRequests().catch((err) => flash(errorText(err), "error"));
  }, [reqFilter]);

  const runAction = async (id, action, successMsg) => {
    setBusyId(id);
    try {
      await action();
      flash(successMsg, "success");
      await reloadAll();
    } catch (err) {
      flash(errorText(err), "error");
    } finally {
      setBusyId(null);
    }
  };

  const approveExhibitor = (ex) =>
    runAction(ex._id, () => API.put("/admin/exhibitors/" + ex._id + "/approve"), ex.name + " approved. They have been emailed.");
  const viewDocument = (ex) => {
    const win = window.open("", "_blank");
    API.get("/admin/exhibitors/" + ex._id + "/document")
      .then(({ data }) => fetch(data.data).then((r) => r.blob()).then((blob) => {
        const url = URL.createObjectURL(blob);
        if (win) win.location.href = url;
      }))
      .catch((err) => {
        if (win) win.close();
        flash(errorText(err), "error");
      });
  };
  const rejectExhibitor = (ex) =>
    runAction(ex._id, () => API.put("/admin/exhibitors/" + ex._id + "/reject"), ex.name + " rejected.");

  const removeExhibitor = (ex) => {
    if (!window.confirm("Remove " + ex.name + "? Their booths will be released.")) return;
    runAction(ex._id, () => API.delete("/admin/exhibitors/" + ex._id), "Exhibitor removed and booths released.");
  };

  const approveRequest = (r) =>
    runAction(r._id, () => API.put("/admin/booking-requests/" + r._id + "/approve"), "Booth " + r.booth.boothNumber + " approved.");

  const rejectRequest = (r) =>
    runAction(r._id, () => API.put("/admin/booking-requests/" + r._id + "/reject"), "Booth request rejected.");

  const revokeRequest = (r) => {
    if (!window.confirm("Revoke booth " + r.booth.boothNumber + " from " + r.companyName + "?")) return;
    runAction(r._id, () => API.put("/admin/booking-requests/" + r._id + "/revoke"), "Booth allocation revoked.");
  };
    const revokeBoothById = (b) => {
    if (!b.requestId) return flash("No approved request found for this booth.", "error");
    if (!window.confirm("Revoke booth " + b.boothNumber + " from " + b.exhibitorName + "? The exhibitor will be emailed.")) return;
    runAction(b._id, () => API.put("/admin/booking-requests/" + b.requestId + "/revoke"), "Booth " + b.boothNumber + " is available again.");
  };

  const deleteBoothById = (b) => {
    if (!window.confirm("Delete booth " + b.boothNumber + " permanently?")) return;
    runAction(b._id, () => API.delete("/admin/booths/" + b._id), "Booth " + b.boothNumber + " deleted.");
  };

  return (
    <div className="min-h-screen bg-[#050507] text-white">
      <header className="sticky top-0 z-30 border-b border-white/10 bg-black/60 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600">
              <Layers className="h-3.5 w-3.5 text-black stroke-[2.5]" />
            </div>
            <span className="font-semibold">EventSphere</span>
            <span className="text-xs text-zinc-500 hidden sm:inline">Admin Console</span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="text-zinc-300 hidden sm:inline">{user ? user.name : ""}</span>
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      {notice && (
        <div
          className={
            "fixed top-20 right-6 z-50 flex items-center gap-2 max-w-sm px-5 py-3 rounded-2xl border text-sm backdrop-blur-xl shadow-2xl " +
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <nav className="flex flex-wrap gap-2 mb-8">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={
                "px-4 py-2 rounded-full text-xs font-medium transition-colors " +
                (tab === t.id ? "bg-white text-black" : "bg-white/5 text-zinc-400 hover:text-white")
              }
            >
              {t.label}
            </button>
          ))}
        </nav>

        {tab === "overview" && stats && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard icon={Users} label="Attendees registered" value={stats.attendees} />
            <StatCard icon={Ticket} label="Passes generated" value={stats.passes} hint="Attendees who claimed a pass" />
            <StatCard icon={Building2} label="Pending exhibitors" value={stats.pendingExhibitors} hint="Waiting for your approval" />
            <StatCard icon={Building2} label="Approved exhibitors" value={stats.approvedExhibitors} />
            <StatCard
              icon={CalendarCheck}
              label="Booths booked"
              value={stats.bookedBooths + " / " + stats.totalBooths}
              hint="Booked against total booths"
            />
            <StatCard icon={CalendarCheck} label="Pending booth requests" value={stats.pendingBoothRequests} />
            <StatCard icon={Users} label="Feedback received" value={stats.feedbacks} hint="Attendee feedback submissions" />
            <StatCard icon={CalendarCheck} label="Contact messages" value={stats.contactMessages} hint="Messages from the contact form" />
            <StatCard icon={CalendarCheck} label="Unread messages" value={stats.unreadContacts} hint="Waiting for a reply" />
          </div>
        )}

        {tab === "expos" && <AdminExpos onMessage={flash} onChanged={loadDashboard} />}

        {tab === "booths" && <AdminBooths onMessage={flash} />}
        {tab === "extras" && <AdminExtras onMessage={flash} />}
        {tab === "feedback" && <AdminFeedback onMessage={flash} />}
        {tab === "contacts" && <AdminContacts onMessage={flash} />}

        {tab === "exhibitors" && (
          <div className="space-y-4">
            <FilterPills options={EXHIBITOR_FILTERS} value={exFilter} onChange={setExFilter} />
            <div className="rounded-3xl bg-black/40 border border-white/10 overflow-x-auto">
              <table className="w-full min-w-[960px]">
                <thead className="border-b border-white/10">
                  <tr>
                    <th className={thClass}>Logo</th>
                    <th className={thClass}>Name</th>
                    <th className={thClass}>Email</th>
                    <th className={thClass}>Company</th>
                    <th className={thClass}>Phone</th>
                    <th className={thClass}>Status</th>
                    <th className={thClass}>Registered</th>
                    <th className={thClass}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {exhibitors.length === 0 && <EmptyRow colSpan={8} text="No exhibitors in this filter." />}
                  {exhibitors.map((ex) => (
                    <tr key={ex._id}>
                      <td className={tdClass}>
                        {ex.companyLogo ? (
                          <img
                            src={ex.companyLogo}
                            alt="logo"
                            className="h-9 w-9 rounded-lg object-contain bg-white/5 border border-white/10 p-1"
                          />
                        ) : (
                          <span className="text-zinc-500 text-xs">No logo</span>
                        )}
                      </td>
                      <td className={tdClass}>{ex.name}</td>
                      <td className={tdClass}>{ex.email}</td>
                      <td className={tdClass}>{ex.company || "-"}</td>
                      <td className={tdClass}>{ex.phone || "-"}</td>
                      <td className={tdClass}>
                        <StatusBadge status={ex.approvalStatus} />
                      </td>
                      <td className={tdClass}>{formatDate(ex.createdAt)}</td>
                      <td className={tdClass}>
                        <div className="flex flex-wrap gap-2">
                                                    {ex.companyDocumentName && (
                            <ActionButton tone="default" disabled={busyId === ex._id} onClick={() => viewDocument(ex)}>
                              <FileText className="h-3.5 w-3.5" /> View document
                            </ActionButton>
                          )}
                          {ex.approvalStatus === "pending" && (
                            <>
                              <ActionButton tone="success" disabled={busyId === ex._id} onClick={() => approveExhibitor(ex)}>
                                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                              </ActionButton>
                              <ActionButton tone="danger" disabled={busyId === ex._id} onClick={() => rejectExhibitor(ex)}>
                                <XCircle className="h-3.5 w-3.5" /> Reject
                              </ActionButton>
                            </>
                          )}
                          {ex.approvalStatus === "approved" && (
                            <ActionButton tone="danger" disabled={busyId === ex._id} onClick={() => removeExhibitor(ex)}>
                              <Trash2 className="h-3.5 w-3.5" /> Remove
                            </ActionButton>
                          )}
                          {ex.approvalStatus === "rejected" && (
                            <ActionButton tone="success" disabled={busyId === ex._id} onClick={() => approveExhibitor(ex)}>
                              <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                            </ActionButton>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "requests" && (
          <div className="space-y-4">
            <FilterPills options={REQUEST_FILTERS} value={reqFilter} onChange={setReqFilter} />
            <div className="rounded-3xl bg-black/40 border border-white/10 overflow-x-auto">
              <table className="w-full min-w-[860px]">
                <thead className="border-b border-white/10">
                  <tr>
                    <th className={thClass}>Booth</th>
                    <th className={thClass}>Hall</th>
                    <th className={thClass}>Company</th>
                    <th className={thClass}>Product</th>
                    <th className={thClass}>Exhibitor</th>
                    <th className={thClass}>Status</th>
                    <th className={thClass}>Requested</th>
                    <th className={thClass}>Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {requests.length === 0 && <EmptyRow colSpan={8} text="No booking requests in this filter." />}
                  {requests.map((r) => (
                    <tr key={r._id}>
                      <td className={tdClass + " font-semibold"}>{r.booth ? r.booth.boothNumber : "-"}</td>
                      <td className={tdClass}>{r.booth ? r.booth.floor : "-"}</td>
                      <td className={tdClass}>{r.companyName}</td>
                      <td className={tdClass}>{r.productName || "-"}</td>
                      <td className={tdClass}>{r.exhibitor ? r.exhibitor.email : "-"}</td>
                      <td className={tdClass}>
                        <StatusBadge status={r.status} />
                      </td>
                      <td className={tdClass}>{formatDate(r.createdAt)}</td>
                      <td className={tdClass}>
                        <div className="flex flex-wrap gap-2">
                          {r.status === "requested" && (
                            <>
                              <ActionButton tone="success" disabled={busyId === r._id} onClick={() => approveRequest(r)}>
                                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                              </ActionButton>
                              <ActionButton tone="danger" disabled={busyId === r._id} onClick={() => rejectRequest(r)}>
                                <XCircle className="h-3.5 w-3.5" /> Reject
                              </ActionButton>
                            </>
                          )}
                          {r.status === "approved" && (
                            <ActionButton tone="danger" disabled={busyId === r._id} onClick={() => revokeRequest(r)}>
                              <RotateCcw className="h-3.5 w-3.5" /> Revoke
                            </ActionButton>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

               {tab === "booked" && (
          <div className="space-y-4">
            {bookedBooths.length === 0 && (
              <div className="rounded-3xl bg-black/40 border border-white/10 p-10 text-center text-sm text-zinc-500">
                No booths are booked yet.
              </div>
            )}
            {bookedBooths.map((b) => (
              <div
                key={b._id}
                className="rounded-3xl bg-black/40 border border-white/10 p-5 flex flex-col sm:flex-row gap-5"
              >
              
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-lg font-bold">{b.boothNumber}</span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full border border-white/10 bg-white/5 text-zinc-300">
                      {b.floor} · {b.category}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    {b.companyLogo && (
                      <img
                        src={b.companyLogo}
                        alt="Company logo"
                        className="h-9 w-9 rounded-lg object-contain bg-white/5 border border-white/10 p-1"
                      />
                    )}
                    <div>
                      <div className="text-sm font-semibold text-white">{b.exhibitorName || "-"}</div>
                      <div className="text-xs text-zinc-400">
                        {b.exhibitorId ? b.exhibitorId.email : "Exhibitor not found"}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 text-sm font-medium text-cyan-300">{b.productName || "-"}</div>
                  {b.productDetails ? (
                    <p className="mt-1 text-sm text-zinc-300 leading-relaxed whitespace-pre-line">
                      {b.productDetails}
                    </p>
                  ) : (
                    <p className="mt-1 text-xs text-zinc-500">No product details</p>
                  )}

                  <div className="mt-3 text-[11px] text-zinc-500">
                    Booked on {formatDate(b.updatedAt)}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <ActionButton
                      tone="danger"
                      disabled={busyId === b._id}
                      onClick={() => revokeBoothById(b)}
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Revoke
                    </ActionButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "attendees" && (
          <div className="rounded-3xl bg-black/40 border border-white/10 overflow-x-auto">
            <table className="w-full min-w-[640px]">
              <thead className="border-b border-white/10">
                <tr>
                  <th className={thClass}>Name</th>
                  <th className={thClass}>Email</th>
                  <th className={thClass}>Pass ID</th>
                  <th className={thClass}>Registered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {attendees.length === 0 && <EmptyRow colSpan={4} text="No attendees registered yet." />}
                {attendees.map((a) => (
                  <tr key={a._id}>
                    <td className={tdClass}>{a.name}</td>
                    <td className={tdClass}>{a.email}</td>
                    <td className={tdClass}>
                      {a.passId ? (
                        <span className="font-mono text-cyan-300">{a.passId}</span>
                      ) : (
                        <span className="text-zinc-500">No pass yet</span>
                      )}
                    </td>
                    <td className={tdClass}>{formatDate(a.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
