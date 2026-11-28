import { useState } from "react";
import { Link, useLocation } from "wouter";
import { motion } from "framer-motion";
import { ArrowRight, Bot, Building2, FileText, HeartPulse, Lock, MapPin, Phone, Search, ShieldCheck, Siren, Stethoscope, Sparkles } from "lucide-react";
import { SPECIALITIES } from "@shared/health";
import { useStore } from "@/lib/store";
import { trpc } from "@/lib/trpc";

const fade = (i = 0) => ({ initial: { opacity: 0, y: 18 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true }, transition: { delay: i * 0.07, duration: 0.45 } });

export default function Home() {
  const [q, setQ] = useState("");
  const [, nav] = useLocation();
  const { city } = useStore();
  const facets = trpc.directory.facets.useQuery();
  const n = (k: string) => facets.data?.categories.find((c) => c.k === k)?.n;
  const go = (text: string) => nav(`/assistant?q=${encodeURIComponent(text)}`);
  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0b1f44] via-[#0d2a5a] to-[#0a5560] text-white">
        <div className="bg-grid absolute inset-0 opacity-25" />
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#2dd4bf]/20 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 md:py-24 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <motion.div {...fade()} className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-[#5eead4]"><Sparkles className="h-3.5 w-3.5" />AI healthcare navigation · built for India</motion.div>
            <motion.h1 {...fade(1)} className="text-4xl font-extrabold leading-[1.08] md:text-6xl">Know where to go <span className="text-[#2dd4bf]">before you go.</span></motion.h1>
            <motion.p {...fade(2)} className="mt-4 max-w-xl text-lg text-white/75">Describe your symptoms, get cautious guidance and the right speciality, then explore real, source-attributed hospitals, clinics, labs and pharmacies in <b className="text-white">{city}</b>, with one-tap SOS when it matters.</motion.p>
            <motion.form {...fade(3)} onSubmit={(e) => { e.preventDefault(); go(q || "I'd like to describe my symptoms"); }} className="mt-7 flex max-w-xl items-center gap-2 rounded-2xl bg-white p-2 shadow-2xl">
              <Search className="ml-2 h-5 w-5 shrink-0 text-slate-400" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="e.g. fever and body ache for 2 days" className="h-11 min-w-0 flex-1 bg-transparent text-slate-900 outline-none placeholder:text-slate-400" aria-label="Describe your symptoms" />
              <button type="submit" className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#0f9d94] px-4 font-semibold text-white hover:bg-[#0c857d]">Check <ArrowRight className="h-4 w-4" /></button>
            </motion.form>
            <motion.div {...fade(4)} className="mt-4 flex flex-wrap gap-2">
              {["Fever & cough", "Back pain", "Skin rash", "Child with cold", "Stomach pain"].map((s) => <button key={s} onClick={() => go(s)} className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-sm text-white/80 hover:bg-white/15">{s}</button>)}
            </motion.div>
            <motion.div {...fade(5)} className="mt-8 flex flex-wrap items-center gap-4 text-sm text-white/70">
              <a href="tel:112" className="sos-pulse inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 font-bold text-white hover:bg-red-700"><Phone className="h-4 w-4" />Emergency? Call 112</a>
              <span className="inline-flex items-center gap-1.5"><Lock className="h-4 w-4 text-[#2dd4bf]" />Data stays on your device</span>
            </motion.div>
          </div>
          <motion.div {...fade(3)} className="relative hidden lg:block">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-5 backdrop-blur-xl">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Bot className="h-4 w-4 text-[#2dd4bf]" />Assistant preview</div>
              <div className="space-y-2.5 text-sm">
                <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-sm bg-white px-3.5 py-2.5 text-slate-800">Sharp pain in my lower right abdomen since last night</div>
                <div className="w-fit max-w-[90%] rounded-2xl rounded-tl-sm bg-[#0b1f44]/70 px-3.5 py-2.5">Sorry you're in pain. Is it getting worse, and do you have fever or vomiting?</div>
                <div className="flex flex-wrap gap-1.5">{["Getting worse", "Fever", "Vomiting"].map((c) => <span key={c} className="rounded-full border border-[#2dd4bf]/50 px-2.5 py-0.5 text-xs text-[#5eead4]">{c}</span>)}</div>
                <div className="rounded-xl bg-orange-500/90 px-3.5 py-2.5 text-xs font-semibold">Urgent · see a doctor within hours · General Surgery / Gastroenterology</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14">
        <motion.div {...fade()} className="mx-auto max-w-2xl text-center"><h2 className="text-3xl font-bold md:text-4xl">From symptom to next step in minutes</h2><p className="mt-2 text-slate-500">Four connected steps, one calm experience.</p></motion.div>
        <div className="mt-9 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {[[Bot, "Describe", "Chat naturally. The assistant asks follow-ups and screens for red flags.", "/assistant"], [Stethoscope, "Get guided", "Urgency level, possible explanations and the right speciality.", "/assistant"], [MapPin, "Find care", `Hospitals, clinics, labs & pharmacies in ${city}, with sources shown.`, "/facilities"], [FileText, "Summarise", "A structured summary to share with your doctor.", "/summary"]].map(([I, t, d, h]: any, i) => (
            <motion.div key={t} {...fade(i)}><Link href={h} className="group block h-full rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-teal-300 hover:shadow-lg">
              <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-teal-50 text-[#0f9d94] transition group-hover:bg-[#0f9d94] group-hover:text-white"><I className="h-6 w-6" /></div>
              <div className="text-xs font-bold text-[#0f9d94]">STEP {i + 1}</div><h3 className="mt-1 text-lg font-bold">{t}</h3><p className="mt-1 text-sm text-slate-500">{d}</p></Link></motion.div>))}
        </div>
      </section>

      <section className="bg-slate-50 py-14">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-2xl font-bold md:text-3xl">Live directory · {city}</h2><p className="mt-1 text-sm text-slate-500">{facets.data?.total ? `${n("hospital")} hospitals · ${n("clinic")} clinics · ${n("diagnostic")} diagnostics · ${n("pharmacy")} pharmacies` : "Loading directory…"} · OpenStreetMap contributors, not independently verified</p></div><Link href="/facilities" className="text-sm font-semibold text-[#0f9d94]">Open directory →</Link></div>
          <div className="mt-6 flex flex-wrap gap-2.5">
            {SPECIALITIES.map((s) => <Link key={s} href={`/doctors?speciality=${encodeURIComponent(s)}`} className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-[#0f9d94] hover:bg-teal-50 hover:text-[#0b1f44]">{s}</Link>)}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-5 px-4 py-14 lg:grid-cols-3">
        <div className="rounded-3xl bg-gradient-to-br from-red-600 to-red-800 p-7 text-white lg:col-span-2">
          <Siren className="h-9 w-9" /><h3 className="mt-3 text-2xl font-bold">Emergency SOS, always one tap away</h3>
          <p className="mt-2 max-w-lg text-red-50">Direct 112 calling, shareable location and a first-aid checklist. Honest by design: we do not recommend unverified hospitals and there is no fake ambulance tracking.</p>
          <div className="mt-5 flex flex-wrap gap-3"><a href="tel:112" className="rounded-xl bg-white px-5 py-3 font-bold text-red-600">Call 112</a><Link href="/emergency" className="rounded-xl border border-white/40 px-5 py-3 font-semibold hover:bg-white/10">Open SOS centre</Link></div>
        </div>
        <div className="rounded-3xl border border-slate-200 bg-white p-7">
          <ShieldCheck className="h-9 w-9 text-[#0f9d94]" /><h3 className="mt-3 text-xl font-bold">Safe & transparent</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-600"><li>• Never diagnoses or prescribes</li><li>• Every listing shows its source and verification status</li><li>• No invented doctors, ratings or bookings</li><li>• Health data stays in your browser</li></ul>
          <Link href="/safety" className="mt-4 inline-block text-sm font-semibold text-[#0f9d94]">How MediGuide stays safe →</Link>
        </div>
      </section>
    </div>
  );
}
export { HeartPulse, Building2 };
