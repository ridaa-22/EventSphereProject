import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, X } from "lucide-react";
import API from "../services/api";

const EMPTY_EXPO = {
  title: "", theme: "", description: "", location: "",
  startDate: "", endDate: "", isPublished: false, sessions: [],
};
const EMPTY_SESSION = { title: "", speaker: "", timeSlot: "", location: "" };

const inputClass = "w-full rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60";
const labelClass = "block text-xs font-medium text-zinc-400 mb-1";

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Something went wrong";
}

function toLocalInput(value) {
  if (!value) return "";
  const d = new Date(value);
  const pad = (n) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + "T" + pad(d.getHours()) + ":" + pad(d.getMinutes());
}

export default function AdminExpos({ onMessage, onChanged }) {
  const [expos, setExpos] = useState([]);
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_EXPO);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const { data } = await API.get("/admin/expos");
      setExpos(data.expos);
    } catch (err) {
      onMessage(errorText(err), "error");
    }
  };

  useEffect(() => { load(); }, []);

  const openNew = () => {
    setEditingId(null);
    setForm(EMPTY_EXPO);
    setOpen(true);
  };

  const openEdit = (ex) => {
    setEditingId(ex._id);
    setForm({
      title: ex.title || "",
      theme: ex.theme || "",
      description: ex.description || "",
      location: ex.location || "",
      startDate: toLocalInput(ex.startDate),
      endDate: toLocalInput(ex.endDate),
      isPublished: !!ex.isPublished,
      sessions: ex.sessions || [],
    });
    setOpen(true);
  };

  const setField = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const setSession = (i, field, value) =>
    setForm((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s, idx) => (idx === i ? { ...s, [field]: value } : s)),
    }));

  const addSession = () =>
    setForm((prev) => ({ ...prev, sessions: [...prev.sessions, { ...EMPTY_SESSION }] }));

  const removeSession = (i) =>
    setForm((prev) => ({ ...prev, sessions: prev.sessions.filter((_, idx) => idx !== i) }));

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = { ...form, sessions: form.sessions.filter((s) => s.title.trim()) };
    try {
      if (editingId) await API.put("/admin/expos/" + editingId, payload);
      else await API.post("/admin/expos", payload);
      onMessage(editingId ? "Expo updated" : "Expo created");
      setOpen(false);
      load();
      if (onChanged) onChanged();
    } catch (err) {
      onMessage(errorText(err), "error");
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (ex) => {
    try {
      await API.put("/admin/expos/" + ex._id, { isPublished: !ex.isPublished });
      onMessage(ex.isPublished ? "Expo unpublished" : "Expo published");
      load();
    } catch (err) {
      onMessage(errorText(err), "error");
    }
  };

  const remove = async (ex) => {
    if (!window.confirm('Delete "' + ex.title + '" and all its booths?')) return;
    try {
      await API.delete("/admin/expos/" + ex._id);
      onMessage("Expo deleted");
      load();
      if (onChanged) onChanged();
    } catch (err) {
      onMessage(errorText(err), "error");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-zinc-400">{expos.length} expo(s). Only published expos are visible to attendees and exhibitors.</p>
        <button onClick={openNew} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-cyan-50">
          <Plus className="h-3.5 w-3.5" /> New expo
        </button>
      </div>

      <div className="rounded-3xl bg-black/40 border border-white/10 overflow-x-auto">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-white/10 text-left text-[11px] uppercase tracking-wide text-zinc-500">
            <tr>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Theme</th>
              <th className="px-4 py-3">Dates</th>
              <th className="px-4 py-3">Location</th>
              <th className="px-4 py-3">Sessions</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {expos.length === 0 && (
              <tr><td colSpan={7} className="px-4 py-10 text-center text-zinc-500">No expos yet.</td></tr>
            )}
            {expos.map((ex) => (
              <tr key={ex._id}>
                <td className="px-4 py-3 font-medium">{ex.title}</td>
                <td className="px-4 py-3 text-zinc-300">{ex.theme || "-"}</td>
                <td className="px-4 py-3 text-zinc-300">
                  {new Date(ex.startDate).toLocaleDateString()} – {new Date(ex.endDate).toLocaleDateString()}
                </td>
                <td className="px-4 py-3 text-zinc-300">{ex.location}</td>
                <td className="px-4 py-3 text-zinc-300">{(ex.sessions || []).length}</td>
                <td className="px-4 py-3">
                  <span className={"px-2.5 py-0.5 rounded-full text-[11px] border " + (ex.isPublished ? "bg-emerald-500/10 text-emerald-300 border-emerald-400/25" : "bg-zinc-500/10 text-zinc-300 border-zinc-400/25")}>
                    {ex.isPublished ? "Published" : "Draft"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => openEdit(ex)} className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs inline-flex items-center gap-1">
                      <Pencil className="h-3 w-3" /> Edit
                    </button>
                    <button onClick={() => togglePublish(ex)} className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs">
                      {ex.isPublished ? "Unpublish" : "Publish"}
                    </button>
                    <button onClick={() => remove(ex)} className="px-3 py-1.5 rounded-full bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-xs inline-flex items-center gap-1">
                      <Trash2 className="h-3 w-3" /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4 overflow-y-auto">
          <form onSubmit={save} className="w-full max-w-2xl rounded-3xl bg-[#0b0c10] border border-white/15 p-6 my-8">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold">{editingId ? "Edit expo" : "New expo"}</h3>
              <button type="button" onClick={() => setOpen(false)} className="h-8 w-8 flex items-center justify-center rounded-full bg-white/5 border border-white/10 text-zinc-400 hover:text-white">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelClass}>Title</label>
                <input required className={inputClass} value={form.title} onChange={(e) => setField("title", e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Theme</label>
                <input className={inputClass} value={form.theme} onChange={(e) => setField("theme", e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>Start date & time</label>
                <input required type="datetime-local" className={inputClass} value={form.startDate} onChange={(e) => setField("startDate", e.target.value)} />
              </div>
              <div>
                <label className={labelClass}>End date & time</label>
                <input required type="datetime-local" className={inputClass} value={form.endDate} onChange={(e) => setField("endDate", e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Location</label>
                <input required className={inputClass} value={form.location} onChange={(e) => setField("location", e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass}>Description</label>
                <textarea rows={3} className={inputClass} value={form.description} onChange={(e) => setField("description", e.target.value)} />
              </div>
            </div>

            <div className="mt-6">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-semibold">Sessions & speakers</h4>
                <button type="button" onClick={addSession} className="text-xs px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20">+ Add session</button>
              </div>
              {form.sessions.length === 0 && <p className="text-xs text-zinc-500">No sessions added.</p>}
              <div className="space-y-3">
                {form.sessions.map((s, i) => (
                  <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-2xl bg-white/[0.03] border border-white/10 p-3">
                    <input placeholder="Session title" className={inputClass} value={s.title} onChange={(e) => setSession(i, "title", e.target.value)} />
                    <input placeholder="Speaker" className={inputClass} value={s.speaker} onChange={(e) => setSession(i, "speaker", e.target.value)} />
                    <input placeholder="Time slot (10:00 AM - 11:30 AM)" className={inputClass} value={s.timeSlot} onChange={(e) => setSession(i, "timeSlot", e.target.value)} />
                    <div className="flex gap-2">
                      <input placeholder="Hall / room" className={inputClass} value={s.location} onChange={(e) => setSession(i, "location", e.target.value)} />
                      <button type="button" onClick={() => removeSession(i)} className="shrink-0 px-3 rounded-xl bg-rose-500/15 text-rose-200 text-xs">Remove</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <label className="mt-5 flex items-center gap-2 text-sm text-zinc-300">
              <input type="checkbox" checked={form.isPublished} onChange={(e) => setField("isPublished", e.target.checked)} />
              Publish now (visible to attendees and exhibitors)
            </label>

            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={() => setOpen(false)} className="px-5 py-2.5 rounded-full bg-white/10 text-sm">Cancel</button>
              <button type="submit" disabled={saving} className="px-5 py-2.5 rounded-full bg-white text-black text-sm font-semibold disabled:opacity-40">
                {saving ? "Saving..." : "Save expo"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}