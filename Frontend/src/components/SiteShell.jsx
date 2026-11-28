import { motion } from "framer-motion";
import { Layers } from "lucide-react";

export function AmbientBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      <div
        className="absolute inset-x-0 top-0 h-[520px] opacity-50"
        style={{
          background:
            "radial-gradient(ellipse 65% 45% at 50% 0%, rgba(56, 189, 248, 0.12) 0%, rgba(5, 5, 7, 0) 100%)",
        }}
      />
      <div className="absolute inset-x-0 top-[240px] sm:top-[220px] h-[680px] w-full flex items-center justify-center">
        <div
          className="absolute w-[130%] h-[340px] -rotate-12 blur-[100px] opacity-40"
          style={{
            background:
              "linear-gradient(90deg, rgba(6,182,212,0) 0%, rgba(37,99,235,0.75) 32%, rgba(34,211,238,0.85) 55%, rgba(59,130,246,0.45) 78%, rgba(6,182,212,0) 100%)",
          }}
        />
        <svg
          viewBox="0 0 1440 520"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[125%] max-w-none h-full opacity-80"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="wave-stroke-1" x1="0%" y1="75%" x2="100%" y2="15%">
              <stop offset="0%" stopColor="#0284c7" stopOpacity="0" />
              <stop offset="28%" stopColor="#2563eb" stopOpacity="0.85" />
              <stop offset="52%" stopColor="#22d3ee" stopOpacity="1" />
              <stop offset="76%" stopColor="#38bdf8" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="wave-fill" x1="0%" y1="70%" x2="100%" y2="20%">
              <stop offset="0%" stopColor="#1d4ed8" stopOpacity="0" />
              <stop offset="45%" stopColor="#0ea5e9" stopOpacity="0.22" />
              <stop offset="65%" stopColor="#22d3ee" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
            </linearGradient>
            <filter id="glow-blur" x="-10%" y="-20%" width="120%" height="140%">
              <feGaussianBlur stdDeviation="14" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <path
            d="M-80 460 C 260 440, 480 280, 760 220 C 1020 164, 1240 120, 1520 40 L 1520 155 C 1220 230, 990 250, 740 315 C 460 388, 240 500, -80 510 Z"
            fill="url(#wave-fill)"
          />
          <path
            d="M-80 465 C 270 435, 490 275, 765 215 C 1030 157, 1250 115, 1520 45"
            stroke="url(#wave-stroke-1)"
            strokeWidth="3.5"
            filter="url(#glow-blur)"
          />
          <path
            d="M-80 495 C 290 470, 520 330, 810 265 C 1080 205, 1270 150, 1520 95"
            stroke="url(#wave-stroke-1)"
            strokeWidth="1.5"
            strokeOpacity="0.55"
          />
        </svg>
      </div>
      <div
        className="absolute inset-0 opacity-[0.025]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />
    </div>
  );
}

export function TopBar({ user, onLogout, subtitle, links = [] }) {
  return (
    <header className="fixed top-5 inset-x-0 z-40 flex justify-center px-4">
      <motion.nav
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 28 }}
        className="flex items-center justify-between gap-4 sm:gap-8 px-3 py-2 pl-4 bg-white/5 backdrop-blur-md border border-white/10 rounded-full shadow-[0_8px_32px_rgba(0,0,0,0.6)]"
      >
        <a href="#top" className="flex items-center gap-2.5 group">
          <div className="relative flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-cyan-400 to-blue-600 shadow-[0_0_15px_rgba(34,211,238,0.5)]">
            <Layers className="h-3.5 w-3.5 text-black stroke-[2.5]" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-white group-hover:text-cyan-200 transition-colors">
            EventSphere
          </span>
          {subtitle && <span className="hidden sm:inline text-xs text-zinc-500">{subtitle}</span>}
        </a>

        {links.length > 0 && (
          <div className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-400">
            {links.map((l) => (
              <a key={l.href} href={l.href} className="hover:text-white transition-colors">
                {l.label}
              </a>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2 pl-3 pr-1.5 py-1 rounded-full bg-white/10 border border-white/10 text-xs">
          <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
          <span className="text-zinc-200 font-medium hidden sm:inline">
            {user ? user.name : ""}
          </span>
          <button
            onClick={onLogout}
            className="ml-1 px-2 py-0.5 rounded-full bg-white/10 hover:bg-white/20 text-zinc-300 transition-colors"
          >
            Sign out
          </button>
        </div>
      </motion.nav>
    </header>
  );
}