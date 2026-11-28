import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Trash2, Eye, FileText } from "lucide-react";
import API from "../services/api";

const MAX_LOGO_BYTES = 500 * 1024;
const MAX_DOC_BYTES = 1.5 * 1024 * 1024;
const inputClass =
  "w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60";
const labelClass = "block text-xs font-medium text-zinc-400 mb-1.5";

function errorText(err) {
  return (err.response && err.response.data && err.response.data.message) || "Something went wrong";
}

function readFile(file, types, maxBytes, typeMessage, sizeMessage) {
  return new Promise((resolve, reject) => {
    if (!types.includes(file.type)) {
      reject(new Error(typeMessage));
      return;
    }
    if (file.size > maxBytes) {
      reject(new Error(sizeMessage));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could not read the file."));
    reader.readAsDataURL(file);
  });
}

export default function ExhibitorProfile() {
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [productName, setProductName] = useState("");
  const [productDetails, setProductDetails] = useState("");
  const [logoPreview, setLogoPreview] = useState("");
  const [newLogo, setNewLogo] = useState(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [documentName, setDocumentName] = useState("");
  const [newDocument, setNewDocument] = useState(null);
  const [newDocumentName, setNewDocumentName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState(null);

  const flash = (type, text) => {
    setNotice({ type: type, text: text });
    setTimeout(() => setNotice(null), 5000);
  };

  useEffect(() => {
    API.get("/profile")
      .then(({ data }) => {
        const p = data.profile;
        setCompany(p.company || "");
        setPhone(p.phone || "");
        setProductName(p.productName || "");
        setProductDetails(p.productDetails || "");
        setLogoPreview(p.companyLogo || "");
        setDocumentName(p.companyDocumentName || "");
      })
      .catch((err) => flash("error", errorText(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleLogo = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await readFile(
        file,
        ["image/png", "image/jpeg", "image/webp"],
        MAX_LOGO_BYTES,
        "Logo must be a PNG, JPG or WebP image.",
        "Logo must be under 500 KB."
      );
      setNewLogo(dataUrl);
      setLogoPreview(dataUrl);
      setRemoveLogo(false);
    } catch (err) {
      flash("error", err.message);
      e.target.value = "";
    }
  };

  const clearLogo = () => {
    setNewLogo(null);
    setLogoPreview("");
    setRemoveLogo(true);
  };

  const handleDocument = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    try {
      const dataUrl = await readFile(
        file,
        ["application/pdf"],
        MAX_DOC_BYTES,
        "Company document must be a PDF file.",
        "Company document must be under 1.5 MB."
      );
      setNewDocument(dataUrl);
      setNewDocumentName(file.name);
    } catch (err) {
      flash("error", err.message);
      e.target.value = "";
    }
  };

  const viewDocument = () => {
    const win = window.open("", "_blank");
    API.get("/profile/document")
      .then(({ data }) =>
        fetch(data.data)
          .then((r) => r.blob())
          .then((blob) => {
            const url = URL.createObjectURL(blob);
            if (win) win.location.href = url;
          })
      )
      .catch((err) => {
        if (win) win.close();
        flash("error", errorText(err));
      });
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      company: company.trim(),
      phone: phone.trim(),
      productName: productName.trim(),
      productDetails: productDetails.trim(),
    };
    if (newLogo) payload.companyLogo = newLogo;
    if (removeLogo) payload.companyLogo = "";
    if (newDocument) {
      payload.companyDocument = newDocument;
      payload.companyDocumentName = newDocumentName;
    }

    try {
      const { data } = await API.put("/profile", payload);
      setDocumentName(data.profile.companyDocumentName || "");
      setNewLogo(null);
      setRemoveLogo(false);
      setNewDocument(null);
      setNewDocumentName("");
      flash("success", "Profile saved. New booth requests will use these details.");
    } catch (err) {
      flash("error", errorText(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="text-sm text-zinc-500">Loading profile...</p>;

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <p className="text-xs font-medium text-cyan-300 mb-1">Company profile</p>
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Your company details</h2>
      </div>

      {notice && (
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
          {notice.text}
        </div>
      )}

      <form onSubmit={save} className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-6 space-y-5">
        <div>
          <label className={labelClass}>Company name</label>
          <input
            required
            maxLength={120}
            className={inputClass}
            value={company}
            onChange={(e) => setCompany(e.target.value)}
          />
        </div>

        <div>
          <label className={labelClass}>Phone number</label>
          <input
            required
            type="tel"
            className={inputClass}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+923001234567"
          />
        </div>

        <div>
          <label className={labelClass}>Product name</label>
          <input
            maxLength={120}
            className={inputClass}
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="AI Chatbot Platform"
          />
        </div>

        <div>
          <label className={labelClass}>Product details</label>
          <textarea
            rows={4}
            maxLength={1000}
            className={inputClass + " resize-none"}
            value={productDetails}
            onChange={(e) => setProductDetails(e.target.value)}
            placeholder="What your product does, who it is for, key features..."
          />
        </div>

        <div>
          <label className={labelClass}>Company logo (PNG, JPG or WebP, max 500 KB)</label>
          <div className="flex items-center gap-4">
            {logoPreview ? (
              <img
                src={logoPreview}
                alt="Logo"
                className="h-16 w-16 shrink-0 rounded-2xl object-contain bg-white/5 border border-white/10 p-2"
              />
            ) : (
              <div className="h-16 w-16 shrink-0 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-[11px] text-zinc-500">
                No logo
              </div>
            )}
            <div className="flex-1 space-y-2">
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogo}
                className="block w-full text-xs text-zinc-400 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white hover:file:bg-white/20"
              />
              {logoPreview && (
                <button
                  type="button"
                  onClick={clearLogo}
                  className="inline-flex items-center gap-1.5 text-xs text-rose-300 hover:text-rose-200"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remove logo
                </button>
              )}
            </div>
          </div>
        </div>

        <div>
          <label className={labelClass}>Company document (PDF, max 1.5 MB)</label>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs text-zinc-300 min-w-0">
              <FileText className="h-4 w-4 text-cyan-300 shrink-0" />
              <span className="truncate max-w-[220px]">
                {newDocumentName
                  ? newDocumentName + " (not saved yet)"
                  : documentName || "No document uploaded"}
              </span>
            </div>
            {documentName && !newDocumentName && (
              <button
                type="button"
                onClick={viewDocument}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs"
              >
                <Eye className="h-3.5 w-3.5" /> View
              </button>
            )}
          </div>
          <input
            type="file"
            accept="application/pdf"
            onChange={handleDocument}
            className="mt-3 block w-full text-xs text-zinc-400 file:mr-3 file:rounded-full file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-white hover:file:bg-white/20"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 disabled:opacity-40 transition-colors"
        >
          {saving ? "Saving..." : "Save profile"}
        </button>
      </form>
    </div>
  );
}