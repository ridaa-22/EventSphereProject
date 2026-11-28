import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays, MapPin, Download } from "lucide-react";
import API from "../services/api";
import FloorPlan from "../components/FloorPlan";
import { AmbientBackground, TopBar } from "../components/SiteShell";
import { downloadPassPng } from "../utils/passImage";

function formatRange(start, end) {
  var opts = { day: "numeric", month: "short", year: "numeric" };
  return new Date(start).toLocaleDateString(undefined, opts) + " – " + new Date(end).toLocaleDateString(undefined, opts);
}

export default function ExhibitorExpoPage({ user, onLogout }) {
  var params = useParams();
  var expoId = params.expoId;
  var navigate = useNavigate();
  var [expo, setExpo] = useState(null);
  var [error, setError] = useState("");
  var [myBooth, setMyBooth] = useState(null);

  useEffect(function () {
    API.get("/expos/" + expoId)
      .then(function (res) {
        setExpo(res.data.expo);
      })
      .catch(function (err) {
        setError((err.response && err.response.data && err.response.data.message) || "Expo load nahi ho saka.");
      });
  }, [expoId]);

  // Is expo mein exhibitor ka confirmed (Booked) booth
  useEffect(function () {
    API.get("/booths", { params: { expoId: expoId } })
      .then(function (res) {
        var mine = res.data.booths.filter(function (b) {
          return b.mine && b.status === "Booked";
        })[0];
        setMyBooth(mine || null);
      })
      .catch(function () {
        setMyBooth(null);
      });
  }, [expoId]);

  function downloadBoothPass() {
    if (!expo || !myBooth) return;
    downloadPassPng({
      eyebrow: "EXHIBITOR ACCESS",
      expoTitle: expo.title,
      tag: "EXHIBITOR BOOTH PASS",
      status: "CONFIRMED",
      holderLabel: "EXHIBITOR / COMPANY",
      holder: myBooth.companyName || "Company",
      sub: user && user.email ? (user.name || "") + " · " + user.email : "",
      fields: [
        { label: "BOOTH", value: myBooth.boothNumber },
        { label: "HALL", value: myBooth.floor },
        { label: "PRODUCT", value: myBooth.productName || "-" },
        { label: "EXPO DATE", value: formatRange(expo.startDate, expo.endDate) }
      ],
      passId: "EXH-" + String(myBooth._id).slice(-8).toUpperCase()
    });
  }

  return (
    <div className="relative min-h-screen bg-[#050507] text-white selection:bg-cyan-400/30 overflow-x-hidden">
      <AmbientBackground />
      <TopBar user={user} onLogout={onLogout} subtitle="Exhibitor Dashboard" links={[]} />

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 pt-28 pb-20 space-y-6">
        <button onClick={function () { navigate("/"); }} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-xs text-zinc-400 hover:text-white hover:bg-white/10 transition-colors">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to events
        </button>

        {error && <p className="text-sm text-rose-300">{error}</p>}

        {expo && (
          <div className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-6 sm:p-7">
            {expo.category && <p className="text-xs font-medium text-cyan-300 mb-1">{expo.category}</p>}
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{expo.title}</h1>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs text-zinc-400">
              <span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" /> {formatRange(expo.startDate, expo.endDate)}</span>
              <span className="flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> {expo.location}</span>
            </div>

            {myBooth && (
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <span className="px-3 py-1.5 rounded-full text-[11px] bg-emerald-500/10 text-emerald-300 border border-emerald-400/25">
                  Booth {myBooth.boothNumber} confirmed
                </span>
                <button onClick={downloadBoothPass} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-cyan-50 transition-colors">
                  <Download className="h-3.5 w-3.5" /> Download booth pass (PNG)
                </button>
              </div>
            )}
          </div>
        )}

        <FloorPlan key={expoId} expoId={expoId} user={user} />
      </main>
    </div>
  );
}