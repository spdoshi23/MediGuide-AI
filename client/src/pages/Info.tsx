import { AlertTriangle, Brain, Database, Lock, Plug, ShieldCheck, Siren } from "lucide-react";
import { PageHeader } from "@/components/mg/Layout";

export function Safety() {
  const items = [
    [Brain, "What the AI does", "MediGuide AI uses a large language model to ask follow-up questions, explain possible causes cautiously and suggest a speciality and urgency level. It can be wrong, incomplete or out of date."],
    [AlertTriangle, "What it never does", "It does not diagnose conditions, prescribe medicines or doses, replace a doctor, or provide emergency services. Outputs are navigation guidance only."],
    [Siren, "Emergencies", "If you have chest pain, severe breathlessness, stroke signs, heavy bleeding, unconsciousness, seizures or thoughts of self-harm, call 112 immediately. The SOS button opens your phone dialler; the app does not dispatch ambulances or track vehicles."],
    [Database, "Demo data", "All doctors, hospitals, diagnostic centres and pharmacies are fictional, procedurally generated for this demonstration, and labelled DEMO DATA. Names, ratings, fees and phone numbers are not real and no one is verified."],
    [Lock, "Privacy", "Profile, chats, summaries, saved providers and appointment requests are stored only in this browser. Chat text is sent to the AI service to produce replies; avoid entering identifiers. You can erase everything from My Health. No sensitive records are stored on a server."],
  ] as const;
  return (
    <div><PageHeader eyebrow="Trust & safety" title="Disclaimer, AI limits & privacy" desc="Read this before relying on any guidance." />
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-8">
        {items.map(([I, t, d]) => <div key={t} className="flex gap-4 rounded-2xl border bg-white p-5"><I className="mt-0.5 h-6 w-6 shrink-0 text-[#0f9d94]" /><div><h2 className="font-display text-lg font-bold">{t}</h2><p className="mt-1 text-sm text-slate-600">{d}</p></div></div>)}
        <div className="rounded-2xl bg-[#0b1f44] p-5 text-center text-white"><ShieldCheck className="mx-auto h-7 w-7 text-[#2dd4bf]" /><p className="mt-2 text-sm">Always consult a licensed medical professional for health decisions.</p><a href="tel:112" className="mt-3 inline-block rounded-lg bg-red-600 px-5 py-2 font-bold">Emergency: call 112</a></div>
      </div></div>
  );
}

export function Integrations() {
  const rows = [
    ["AI symptom assistant", "Live", "Built-in Manus LLM via server (tRPC ai.chat). Falls back to labelled demo rules if unavailable."],
    ["Maps", "Live", "Google Maps via Manus proxy. Marker positions for demo listings are illustrative."],
    ["Provider directory", "Demo", "src/data/providers.ts → replace getProviders() with a verified directory API (e.g. ABDM Healthcare Professionals / Facility Registry)."],
    ["Appointment booking", "Demo", "Requests stored on device. Connect clinic scheduling / HIS APIs and OTP-verified patient identity."],
    ["Ambulance dispatch & tracking", "Not connected", "Requires partnership with state 108/112 services. Not simulated."],
    ["Hospital bed availability", "Not connected", "Requires hospital information system feeds."],
    ["Health records (ABHA/FHIR)", "Not connected", "Summary is FHIR-mappable; needs consent manager integration."],
    ["Pharmacy ordering & lab bookings", "Not connected", "Requires partner commerce APIs."],
  ];
  const tone: Record<string, string> = { Live: "bg-emerald-100 text-emerald-800", Demo: "bg-amber-100 text-amber-800", "Not connected": "bg-slate-200 text-slate-700" };
  return (
    <div><PageHeader eyebrow="Roadmap" title="Integration status" desc="What is live, what is demo, and where real integrations plug in." />
      <div className="mx-auto max-w-4xl space-y-3 px-4 py-8">
        {rows.map(([n, s, d]) => <div key={n} className="flex flex-wrap items-start gap-3 rounded-xl border bg-white p-4"><Plug className="mt-0.5 h-5 w-5 text-[#0f9d94]" /><div className="min-w-0 flex-1"><div className="font-semibold">{n}</div><div className="text-sm text-slate-500">{d}</div></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${tone[s]}`}>{s}</span></div>)}
      </div></div>
  );
}
