import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Activity, AlertTriangle, Bot, Building2, ChevronDown, FileText, HeartPulse, Home, MapPin, Menu, Phone, ShieldCheck, Stethoscope, UserRound, X } from "lucide-react";
import { CITIES } from "@/data/providers";
import { useStore } from "@/lib/store";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

export const NAV = [
  { href: "/", label: "Home", icon: Home },
  { href: "/assistant", label: "AI Assistant", icon: Bot },
  { href: "/doctors", label: "Find a doctor", icon: Stethoscope },
  { href: "/facilities", label: "Care directory", icon: Building2 },
  { href: "/emergency", label: "Emergency", icon: AlertTriangle },
  { href: "/summary", label: "Health Summary", icon: FileText },
  { href: "/my-health", label: "My Health", icon: UserRound },
];

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-[#0b1f44] to-[#12356f] shadow-md">
        <HeartPulse className="h-5 w-5 text-[#2dd4bf]" strokeWidth={2.4} />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#2dd4bf] ring-2 ring-white" />
      </span>
      <span className={`font-display text-lg font-bold tracking-tight ${light ? "text-white" : "text-[#0b1f44]"}`}>
        MediGuide<span className="text-[#0f9d94]"> AI</span>
      </span>
    </span>
  );
}

export function DemoBadge({ className = "" }: { className?: string }) {
  return <span className={`inline-flex items-center rounded-md border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-800 ${className}`}>Demo data</span>;
}

export function CitySelect() {
  return (
    <Select value="Bengaluru" onValueChange={() => toast("Only Bengaluru has a live directory so far.")}>
      <SelectTrigger aria-label="Change city" className="h-9 w-[150px] gap-1 border-slate-200 bg-white text-sm font-medium">
        <MapPin className="h-4 w-4 text-[#0f9d94]" /><SelectValue />
      </SelectTrigger>
      <SelectContent>
        {CITIES.map((c) => <SelectItem key={c.name} value={c.name} disabled={c.name !== "Bengaluru"}>{c.name}{c.name !== "Bengaluru" ? " (not covered yet)" : ", Karnataka"}</SelectItem>)}
      </SelectContent>
    </Select>
  );
}

export default function Layout({ children }: { children: ReactNode }) {
  const [loc] = useLocation();
  const [open, setOpen] = useState(false);
  const active = (h: string) => (h === "/" ? loc === "/" : loc.startsWith(h));
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <div className="no-print bg-[#0b1f44] px-3 py-1.5 text-center text-xs text-white/90">
        <AlertTriangle className="mr-1 inline h-3.5 w-3.5 text-amber-300" />
        Directory data is <b>community-sourced (OpenStreetMap) and not verified</b>. MediGuide AI gives guidance, not diagnosis. In an emergency call{" "}
        <a href="tel:112" className="font-bold underline">112</a>.
      </div>
      {loc.startsWith("/demo") && (
        <div role="alert" className="no-print sticky top-0 z-50 border-b-2 border-amber-500 bg-amber-100 px-3 py-2 text-center text-sm font-semibold text-amber-950">
          DEMO MODE: every doctor, hospital, rating and slot on these pages is FICTIONAL. Nothing here is real, verified or bookable.{" "}
          <Link href="/facilities" className="underline">Leave demo mode</Link>
        </div>
      )}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200/70 glass">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4">
          <Link href="/" asChild><a aria-label="MediGuide AI home"><Logo /></a></Link>
          <nav className="hidden items-center gap-0.5 xl:flex">
            {NAV.slice(1).map((n) => (
              <Link key={n.href} href={n.href} asChild>
                <a className={`relative rounded-lg px-3 py-2 text-sm font-medium transition-colors ${active(n.href) ? "text-[#0b1f44]" : "text-slate-500 hover:text-[#0b1f44]"} ${n.href === "/emergency" ? "text-red-600 hover:text-red-700" : ""}`}>
                  {n.label}
                  {active(n.href) && <motion.span layoutId="nav-underline" className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded bg-[#0f9d94]" />}
                </a>
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <div className="hidden sm:block"><CitySelect /></div>
            <a href="tel:112" className="sos-pulse inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-3 text-sm font-bold text-white shadow hover:bg-red-700" aria-label="Call 112 emergency">
              <Phone className="h-4 w-4" /> SOS 112
            </a>
            <button className="grid h-9 w-9 place-items-center rounded-lg border border-slate-200 xl:hidden" onClick={() => setOpen(!open)} aria-label="Menu">
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
        <AnimatePresence>
          {open && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t bg-white xl:hidden">
              <div className="mx-auto grid max-w-7xl gap-1 p-3">
                <div className="mb-2 sm:hidden"><CitySelect /></div>
                {NAV.map((n) => (
                  <Link key={n.href} href={n.href} asChild>
                    <a onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium ${active(n.href) ? "bg-teal-50 text-[#0b1f44]" : "text-slate-600"}`}>
                      <n.icon className="h-4 w-4 text-[#0f9d94]" /> {n.label}
                    </a>
                  </Link>
                ))}
                <Link href="/safety" asChild><a onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-slate-600"><ShieldCheck className="h-4 w-4 text-[#0f9d94]" /> Safety & Disclaimer</a></Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      <AnimatePresence mode="wait">
        <motion.main key={loc} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="flex-1 pb-20 xl:pb-0">
          {children}
        </motion.main>
      </AnimatePresence>
      <footer className="no-print bg-[#0b1f44] text-white/80">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo light />
            <p className="mt-3 max-w-md text-sm text-white/60">AI-assisted healthcare navigation for India. Not a medical device, not a substitute for a doctor. Facility listings come from OpenStreetMap contributors (ODbL) and are not independently verified. No doctor listings, ratings or bookings are shown because no authorised source is connected.</p>
          </div>
          <div className="text-sm"><div className="mb-2 font-semibold text-white">Explore</div>
            <div className="grid gap-1.5">{NAV.slice(1).map((n) => <Link key={n.href} href={n.href} asChild><a className="hover:text-[#2dd4bf]">{n.label}</a></Link>)}</div></div>
          <div className="text-sm"><div className="mb-2 font-semibold text-white">Safety</div>
            <div className="grid gap-1.5"><Link href="/safety" asChild><a className="hover:text-[#2dd4bf]">Disclaimer & AI limits</a></Link>
              <Link href="/integrations" asChild><a className="hover:text-[#2dd4bf]">Data sources & status</a></Link>
              <a href="tel:112" className="font-semibold text-red-300">Emergency: 112</a></div></div>
        </div>
      </footer>
      {/* mobile bottom nav */}
      <nav className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t bg-white/95 backdrop-blur xl:hidden">
        {[NAV[0], NAV[1], NAV[2], NAV[3], NAV[4]].map((n) => (
          <Link key={n.href} href={n.href} asChild>
            <a className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${active(n.href) ? "text-[#0f9d94]" : "text-slate-500"} ${n.href === "/emergency" ? "!text-red-600" : ""}`}>
              <n.icon className="h-5 w-5" />{n.label.split(" ")[0]}
            </a>
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PageHeader({ eyebrow, title, desc, children }: { eyebrow?: string; title: string; desc?: string; children?: ReactNode }) {
  return (
    <section className="no-print relative overflow-hidden bg-gradient-to-br from-[#0b1f44] via-[#0e2a5c] to-[#0b4a5a] text-white">
      <div className="bg-grid absolute inset-0 opacity-20" />
      <div className="relative mx-auto max-w-7xl px-4 py-9 md:py-12">
        {eyebrow && <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-[#5eead4]"><Activity className="h-3.5 w-3.5" />{eyebrow}</div>}
        <h1 className="text-3xl font-bold md:text-4xl">{title}</h1>
        {desc && <p className="mt-2 max-w-2xl text-white/70">{desc}</p>}
        {children}
      </div>
    </section>
  );
}
export { ChevronDown };
