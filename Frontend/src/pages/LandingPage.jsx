import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Layers,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Mail,
  Phone,
  Send,
  CheckCircle2,
  AlertCircle,
  Building2,
  Users,
} from "lucide-react";
import API from "../services/api";
import { AmbientBackground } from "../components/SiteShell";
import FeedbackModal from "../components/FeedbackModal";

var SERVICES = [
  { image: "/imgs/heropic2.jpg", title: "Event Management", text: "Create and manage exhibitions with ease." },
  { image: "/imgs/heropic3.jpg", title: "Booth Management", text: "Explore booth availability and book your space." },
  { image: "/imgs/heropic4.jpeg", title: "Schedule Management", text: "Discover sessions and speakers." },
  { image: "/imgs/heropic5.jpg", title: "Analytics and Reports", text: "Track engagement and event performance." },
  { image: "/imgs/heropic6.jpg", title: "Event Registration", text: "Register for events in just a few clicks." },
];

var STEPS = [
  { title: "Create account", text: "Sign up and choose your role." },
  { title: "Explore events", text: "Find events that interest you." },
  { title: "Register", text: "Book your spot easily." },
  { title: "Connect", text: "Meet, network and explore opportunities." },
];

var NAV_LINKS = [
  { href: "#home", label: "Home" },
  { href: "#events", label: "Explore events" },
  { href: "#about", label: "About" },
  { href: "#contact", label: "Contact" },
];

var CONTACT_EMPTY = { name: "", email: "", subject: "", message: "" };

function formatRange(start, end) {
  var opts = { day: "numeric", month: "short", year: "numeric" };
  return new Date(start).toLocaleDateString(undefined, opts) + " – " + new Date(end).toLocaleDateString(undefined, opts);
}

function dashboardPath(role) {
  if (role === "Admin") return "/admin";
  if (role === "Exhibitor") return "/exhibitor";
  return "/attendee";
}

function LandingPage() {
  var navigate = useNavigate();
  var [expos, setExpos] = useState([]);
  var [loadingExpos, setLoadingExpos] = useState(true);
  var [expoError, setExpoError] = useState("");
  var [feedbackOpen, setFeedbackOpen] = useState(false);
  var [user] = useState(function () {
    try {
      return JSON.parse(sessionStorage.getItem("userInfo") || "null");
    } catch (e) {
      return null;
    }
  });
    var [contactForm, setContactForm] = useState(function () {
    var saved = null;
    try {
      saved = JSON.parse(sessionStorage.getItem("userInfo") || "null");
    } catch (e) {
      saved = null;
    }
    return {
      name: saved && saved.name ? saved.name : "",
      email: saved && saved.email ? saved.email : "",
      subject: "",
      message: "",
    };
  });
  var [contactSending, setContactSending] = useState(false);
  var [contactNotice, setContactNotice] = useState(null);

  useEffect(function () {
    API.get("/expos")
      .then(function (res) {
        setExpos(res.data.expos.slice(0, 4));
      })
      .catch(function (err) {
        setExpos([]);
        setExpoError((err.response && err.response.data && err.response.data.message) || "Could not load events. Check that the backend is running.");
      })
      .finally(function () {
        setLoadingExpos(false);
      });
  }, []);

  function goLogin() {
    navigate("/login");
  }

  function goSignup() {
    navigate("/signup");
  }

  function goDashboard() {
    navigate(dashboardPath(user && user.role));
  }

  // Logged-in user ko uske role ka dashboard, logged-out user ko role wala form
  function goRole(role) {
    if (user && user.token) {
      navigate(dashboardPath(user.role));
      return;
    }
    navigate("/join", { state: { role: role } });
  }

  function contactChange(e) {
    setContactForm({ ...contactForm, [e.target.name]: e.target.value });
  }

  function contactSubmit(e) {
    e.preventDefault();
        var EMAIL_OK = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)*\.[a-zA-Z]{2,}$/;
    if (!EMAIL_OK.test(contactForm.email) || /\.\./.test(contactForm.email)) {
      setContactNotice({ type: "error", text: "Enter a valid email address, for example name@gmail.com." });
      return;
    }
    setContactSending(true);
    setContactNotice(null);
    API.post("/contact", contactForm)
      .then(function (res) {
        setContactNotice({ type: "success", text: res.data.message });
        setContactForm(CONTACT_EMPTY);
      })
      .catch(function (err) {
        setContactNotice({
          type: "error",
          text: (err.response && err.response.data && err.response.data.message) || "Something went wrong. Please try again.",
        });
      })
      .finally(function () {
        setContactSending(false);
      });
  }

  return (
    <div className="relative min-h-screen bg-[#050507] text-white selection:bg-cyan-400/30 selection:text-cyan-100 overflow-x-hidden">
      <AmbientBackground />

      <header className="fixed top-5 inset-x-0 z-40 flex justify-center px-4">
        <nav className="flex items-center justify-between gap-4 sm:gap-8 px-3 py-2 pl-4 bg-white/5 backdrop-blur-md border border-white/10 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.6)]">
          <a href="#home" className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600">
              <Layers className="h-3.5 w-3.5 text-black stroke-[2.5]" />
            </div>
            <span className="text-sm font-semibold tracking-tight">EventSphere</span>
          </a>

          <div className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-400">
            {NAV_LINKS.map(function (l) {
              return (
                <a key={l.href} href={l.href} className="hover:text-white transition-colors">
                  {l.label}
                </a>
              );
            })}
            <button onClick={function () { setFeedbackOpen(true); }} className="hover:text-white transition-colors">
              Feedback
            </button>
          </div>

          {user ? (
            <button onClick={goDashboard} className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-cyan-50 transition-colors">
              Dashboard
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button onClick={goLogin} className="px-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-medium transition-colors">
                Login
              </button>
              <button onClick={goSignup} className="px-4 py-1.5 rounded-full bg-white text-black text-xs font-semibold hover:bg-cyan-50 transition-colors">
                Sign up
              </button>
            </div>
          )}
        </nav>
      </header>

      <main className="relative z-10">
        <section id="home" className="max-w-6xl mx-auto px-4 sm:px-6 pt-36 pb-20 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="inline-block text-[11px] px-3 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/20">
              Your event, our platform
            </span>
            <h1 className="mt-5 text-4xl sm:text-6xl font-extrabold tracking-tight leading-[1.05]">
              Discover. Connect.
              <br />
              <span className="bg-gradient-to-r from-cyan-300 to-blue-500 bg-clip-text text-transparent">Experience.</span>
            </h1>
            <p className="mt-5 text-sm sm:text-base text-zinc-400 leading-relaxed max-w-lg">
              Your gateway to exceptional exhibitions, trade shows and professional events.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#events" className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors">
                Explore events <ArrowRight className="h-4 w-4" />
              </a>
              <a href="#about" className="px-6 py-3 rounded-full bg-white/5 border border-white/10 text-sm font-medium hover:bg-white/10 transition-colors">
                Learn more
              </a>
            </div>
          </div>

          <div className="relative h-[360px] sm:h-[440px] rounded-3xl bg-black/40 border border-white/10 overflow-hidden">
            <img src="/imgs/heroimg1.jpeg" alt="EventSphere expo hall" className="absolute inset-0 w-full h-full object-cover opacity-70" />
            <div className="absolute left-6 right-6 bottom-6 grid grid-cols-3 gap-3">
              {["Expos", "Booths", "Attendees"].map(function (label) {
                return (
                  <div key={label} className="rounded-2xl bg-black/50 backdrop-blur-xl border border-white/10 p-4">
                    <p className="text-[11px] text-zinc-400">{label}</p>
                    <p className="mt-1 text-xl font-bold">{label === "Expos" ? "2+" : label === "Booths" ? "40+" : "100K+"}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section id="about" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div>
            <p className="text-xs font-medium text-cyan-300 mb-1">About EventSphere</p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight">More than an event management platform</h2>
            <p className="mt-5 text-sm sm:text-base text-zinc-400 leading-relaxed">
              EventSphere brings organizers, exhibitors and attendees together on one easy-to-use platform. Discover events, manage your
              participation and explore new opportunities.
            </p>
            <button onClick={goLogin} className="mt-8 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors">
              Discover more <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="relative h-[280px] sm:h-[380px] rounded-3xl bg-black/40 border border-white/10 overflow-hidden">
            <img src="/imgs/aboutpic1.jpg" alt="EventSphere about" className="absolute inset-0 w-full h-full object-cover" />
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Our services</h2>
            <p className="mt-2 text-sm text-zinc-400">Everything you need to manage and enjoy events in one place.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {SERVICES.map(function (s) {
              return (
                <div key={s.title} className="group rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 overflow-hidden flex flex-col hover:border-cyan-400/40 transition-colors">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-white/5">
                    <img src={s.image} alt={s.title} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  </div>
                  <div className="p-5 flex flex-col flex-1">
                    <h3 className="text-base font-semibold">{s.title}</h3>
                    <p className="mt-2 text-sm text-zinc-400 leading-relaxed">{s.text}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="text-center mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">How it works</h2>
            <p className="mt-2 text-sm text-zinc-400">From registration to participation, in four simple steps.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {STEPS.map(function (s, i) {
              return (
                <div key={s.title} className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-6">
                  <span className="h-8 w-8 flex items-center justify-center rounded-full bg-cyan-400 text-black text-sm font-bold">{i + 1}</span>
                  <h3 className="mt-5 text-sm font-semibold">{s.title}</h3>
                  <p className="mt-1.5 text-xs text-zinc-400 leading-relaxed">{s.text}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-7">
            <Building2 className="h-5 w-5 text-cyan-300" />
            <h3 className="mt-4 text-lg font-semibold">Exhibitors</h3>
            <p className="mt-2 text-sm text-zinc-400 leading-relaxed">Register your company, request a booth, and showcase your products to the right audience.</p>
            <button onClick={function () { goRole("Exhibitor"); }} className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-cyan-50 transition-colors">
              Book a booth <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-7">
            <Users className="h-5 w-5 text-cyan-300" />
            <h3 className="mt-4 text-lg font-semibold">Attendees</h3>
            <p className="mt-2 text-sm text-zinc-400 leading-relaxed">Discover events, register for sessions and get your pass to explore everything on show.</p>
            <button onClick={function () { goRole("Attendee"); }} className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white text-black text-xs font-semibold hover:bg-cyan-50 transition-colors">
              Register yourself in Events <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </section>

        <section id="events" className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-medium text-cyan-300 mb-1">Upcoming events</p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Explore our events</h2>
            </div>
            <button onClick={goLogin} className="self-start px-4 py-2 rounded-full bg-white/5 border border-white/10 text-xs font-medium hover:bg-white/10 transition-colors">
              View all events
            </button>
          </div>

          {loadingExpos && <p className="text-sm text-zinc-500">Loading events...</p>}
          {expoError && <p className="text-sm text-rose-300 mb-4">{expoError}</p>}
          {!loadingExpos && expos.length === 0 && (
            <div className="rounded-3xl bg-black/40 border border-white/10 p-10 text-center text-sm text-zinc-500">
              No upcoming events yet.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {expos.map(function (ex) {
              return (
                <div key={ex._id} className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-5 flex flex-col">
                  {ex.category && (
                    <span className="self-start text-[11px] px-2.5 py-0.5 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-400/20">
                      {ex.category}
                    </span>
                  )}
                  <h3 className="mt-3 text-base font-semibold">{ex.title}</h3>
                  <div className="mt-3 space-y-1.5 text-xs text-zinc-400">
                    <div className="flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5" /> {formatRange(ex.startDate, ex.endDate)}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5" /> {ex.location}
                    </div>
                  </div>
                  <button onClick={function () { navigate("/expos/" + ex._id); }} className="mt-5 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-full bg-white/5 border border-white/10 text-xs font-medium hover:bg-white/10 transition-colors">
                    View details <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section id="contact" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 grid grid-cols-1 lg:grid-cols-2 gap-10">
          <div>
            <p className="text-xs font-medium text-cyan-300 mb-1">Contact us</p>
            <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">Let's talk about your next event</h2>
            <p className="mt-4 text-sm text-zinc-400 leading-relaxed max-w-md">
              Questions about booths, registration or becoming an exhibitor? Send us a message and our team will reply by email.
            </p>
            <div className="mt-8 space-y-4 text-sm text-zinc-300">
              <div className="flex items-center gap-3"><Mail className="h-4 w-4 text-cyan-300" /> info@eventsphere.com</div>
              <div className="flex items-center gap-3"><Phone className="h-4 w-4 text-cyan-300" /> +92 000 0000000</div>
              <div className="flex items-center gap-3"><MapPin className="h-4 w-4 text-cyan-300" /> Karachi, Pakistan</div>
            </div>
          </div>

          <form onSubmit={contactSubmit} className="rounded-3xl bg-black/40 backdrop-blur-xl border border-white/10 p-6 sm:p-7 space-y-4">
            {contactNotice && (
              <div
                className={
                  "flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm " +
                  (contactNotice.type === "error"
                    ? "bg-rose-950/80 border-rose-500/40 text-rose-200"
                    : "bg-[#0b1322]/90 border-cyan-500/40 text-white")
                }
              >
                {contactNotice.type === "error" ? (
                  <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                )}
                {contactNotice.text}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                required
                name="name"
                value={contactForm.name}
                onChange={contactChange}
                maxLength={80}
                placeholder="Your name"
                className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60"
              />
              <input
                required
                type="email"
                name="email"
                value={contactForm.email}
                onChange={contactChange}
                maxLength={120}
                placeholder="you@domain.com"
                className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            <input
              name="subject"
              value={contactForm.subject}
              onChange={contactChange}
              maxLength={120}
              placeholder="Subject (optional)"
              className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60"
            />

            <textarea
              required
              name="message"
              value={contactForm.message}
              onChange={contactChange}
              maxLength={1000}
              rows={5}
              placeholder="How can we help?"
              className="w-full rounded-xl bg-white/5 border border-white/10 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-cyan-400/60 resize-none"
            />

            <button
              type="submit"
              disabled={contactSending}
              className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-white text-black text-sm font-semibold hover:bg-cyan-50 transition-colors disabled:opacity-40"
            >
              {contactSending ? "Sending..." : "Send message"} <Send className="h-4 w-4" />
            </button>
          </form>
        </section>

        <footer className="border-t border-white/10 px-4 sm:px-6 py-12">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-sm">
            <div>
              <div className="flex items-center gap-2.5">
                <Layers className="h-4 w-4 text-cyan-400" />
                <span className="font-semibold">EventSphere</span>
              </div>
              <p className="mt-3 text-xs text-zinc-500 leading-relaxed">Connecting people, businesses and opportunities through smarter event management.</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-white mb-3">Quick links</p>
              <div className="space-y-2 text-xs text-zinc-400">
                {NAV_LINKS.map(function (l) {
                  return (
                    <a key={l.href} href={l.href} className="block hover:text-white transition-colors">
                      {l.label}
                    </a>
                  );
                })}
                <button onClick={function () { setFeedbackOpen(true); }} className="block hover:text-white transition-colors">
                  Feedback
                </button>
              </div>
            </div>
            <div>
              <p className="text-xs font-semibold text-white mb-3">Contact us</p>
              <div className="space-y-2 text-xs text-zinc-400">
                <div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" /> info@eventsphere.com</div>
                <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" /> +92 000 0000000</div>
              </div>
            </div>
          </div>
          <p className="mt-10 text-center text-[11px] text-zinc-600">© {new Date().getFullYear()} EventSphere. All rights reserved.</p>
        </footer>
      </main>

      <FeedbackModal isOpen={feedbackOpen} onClose={function () { setFeedbackOpen(false); }} />
    </div>
  );
}

export default LandingPage;