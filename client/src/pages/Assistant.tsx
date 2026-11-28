import { SPECIALITY_INFO } from "@shared/health";
import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Streamdown } from "streamdown";
import { AlertTriangle, ArrowRight, Bot, FileText, Phone, RotateCcw, Send, Sparkles, Stethoscope, User, Lock, Siren, Building2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { PageHeader } from "@/components/mg/Layout";
import { profileContext, URGENCY_META, useStore, type UiMsg } from "@/lib/store";
import { detectEmergency, type Guidance } from "@shared/health";
import { Button } from "@/components/ui/button";
import { doctorSearchUrl } from "@/components/mg/Listing";
import { toast } from "sonner";

const STARTERS = [
  "I've had a fever and sore throat for 2 days",
  "Lower back pain after lifting something heavy",
  "Skin rash that itches, started yesterday",
  "My 4-year-old has a cough and runny nose",
  "Feeling anxious and unable to sleep for a week",
  "Burning sensation in stomach after meals",
];
const uid = () => Math.random().toString(36).slice(2, 10);

export function GuidancePanel({ g, compact = false }: { g: Guidance; compact?: boolean }) {
  const meta = URGENCY_META[g.urgency];
  return (
    <div className="space-y-4">
      <div className={`rounded-2xl p-4 ${meta.tone}`}>
        <div className="text-xs font-semibold uppercase tracking-wider opacity-80">Suggested urgency</div>
        <div className="font-display text-xl font-bold">{meta.label}</div>
        <div className="text-sm opacity-90">{meta.desc}</div>
        {g.urgency === "emergency" && (
          <a href="tel:112" className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-white py-2.5 font-bold text-red-600"><Phone className="h-4 w-4" /> Call 112 now</a>
        )}
      </div>
      {g.urgency === "emergency" && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900" data-testid="emergency-no-doctor-search">Do not search for a doctor now. Call <a href="tel:112" className="font-bold underline">112</a> immediately or ask someone nearby to. MediGuide cannot verify nearby hospitals.</div>
      )}
      {g.urgency !== "emergency" && g.specialities.length > 0 && (
        <Section title="Suggested speciality">
          <div className="space-y-2" data-testid="suggested-speciality">
            {g.specialities.map((s) => (
              <div key={s} className="rounded-xl bg-teal-50 p-3 ring-1 ring-teal-200">
                <div className="flex items-center gap-1.5 font-semibold text-teal-900"><Stethoscope className="h-4 w-4" />{s}</div>
                <p className="mt-1 text-sm text-slate-700">{SPECIALITY_INFO[s] ?? "A speciality that may be relevant to what you described."}</p>
                <a href={doctorSearchUrl(s)} target="_blank" rel="noopener noreferrer" data-testid="doctor-search-link" className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#0b1f44] px-3 py-2.5 text-sm font-semibold text-white hover:bg-[#12356f]"><Stethoscope className="h-4 w-4" />Find {s} doctors in Bengaluru (Google Maps)<ArrowRight className="h-3 w-3" /></a>
                <Link href={`/doctors?speciality=${encodeURIComponent(s)}`} asChild><a className="mt-1.5 inline-block text-xs font-semibold text-[#0f9d94] underline">How to verify a {s} doctor</a></Link>
              </div>
            ))}
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900" data-testid="google-disclaimer">The button opens Google Maps in a new tab. <b>Google supplies those results; MediGuide has not verified those doctors, their qualifications, clinic affiliations or availability.</b> Check registration yourself on the <a className="underline" target="_blank" rel="noopener noreferrer" href="https://www.nmc.org.in/information-desk/indian-medical-register/">NMC Indian Medical Register</a> or <a className="underline" target="_blank" rel="noopener noreferrer" href="https://nmr.abdm.gov.in/">ABDM NMR</a>.</div>
            <p className="text-xs text-slate-600">This is speciality guidance, not a diagnosis or a referral. MediGuide cannot recommend or book a specific doctor yet, because no authorised doctor source is connected. <Link href="/doctors" className="underline">Verify a doctor yourself</Link> on the official registers.</p>
          </div>
        </Section>
      )}
      {g.redFlags.length > 0 && (
        <Section title="Go to emergency care / call 112 if">
          <ul className="space-y-1.5 text-sm text-slate-700">{g.redFlags.map((r) => <li key={r} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />{r}</li>)}</ul>
        </Section>
      )}
      {g.possibleCauses.length > 0 && (
        <Section title="Possible explanations (not a diagnosis)">
          <ul className="space-y-2 text-sm">{g.possibleCauses.map((c) => <li key={c.name} className="rounded-lg bg-slate-50 p-2.5"><b className="text-[#0b1f44]">{c.name}</b><div className="text-slate-600">{c.note}</div></li>)}</ul>
        </Section>
      )}
      {g.nextSteps.length > 0 && (
        <Section title="Suggested next steps">
          <ol className="list-decimal space-y-1 pl-5 text-sm text-slate-700">{g.nextSteps.map((n) => <li key={n}>{n}</li>)}</ol>
        </Section>
      )}
      {!compact && g.selfCare.length > 0 && (
        <Section title="General self-care">
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{g.selfCare.map((n) => <li key={n}>{n}</li>)}</ul>
          <p className="mt-2 text-xs text-slate-500">Ask a doctor or pharmacist before taking any medicine.</p>
        </Section>
      )}
    </div>
  );
}
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">{title}</div>{children}</div>;
}

export default function Assistant() {
  const { messages, guidance, profile, set } = useStore();
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const [, nav] = useLocation();
  const chat = trpc.ai.chat.useMutation();
  const busy = chat.isPending;
  const emergency = guidance?.urgency === "emergency" || messages.some((m) => m.role === "user" && detectEmergency(m.content));

  const search = useSearch();
  const sentQ = useRef(false);
  useEffect(() => {
    const q = new URLSearchParams(search).get("q");
    if (q && !sentQ.current) { sentQ.current = true; set({ messages: [], guidance: null, summary: null }); setTimeout(() => { send(q); nav("/assistant", { replace: true }); }, 50); }
  }, [search]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages.length, busy]);

  const send = async (text: string) => {
    const t = text.trim();
    if (!t || busy) return;
    const userMsg: UiMsg = { id: uid(), role: "user", content: t };
    const base = sentQ.current && messages.length && new URLSearchParams(search).get("q") ? [] : messages;
    const next = [...base, userMsg];
    set({ messages: next });
    setInput("");
    try {
      const g = await chat.mutateAsync({ messages: next.map(({ role, content }) => ({ role, content })), context: profileContext(profile) });
      set({ messages: [...next, { id: uid(), role: "assistant", content: g.reply, guidance: g }], guidance: g, summary: null });
    } catch (e) {
      toast.error("Could not reach the assistant. Your message is kept; please retry.");
      set({ messages: next });
    }
  };
  const last = messages[messages.length - 1];
  const quick = last?.role === "assistant" ? last.guidance?.quickReplies ?? [] : [];

  return (
    <div>
      <PageHeader eyebrow="Conversational AI · guidance, not diagnosis" title="Describe how you feel" desc="I'll ask a few follow-up questions, flag warning signs and point you to the right speciality." />
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-5 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex h-[calc(100vh-190px)] min-h-[520px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {emergency && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-red-600 px-4 py-3 text-white">
              <div className="flex items-center gap-2 text-sm font-semibold"><Siren className="h-5 w-5" /> Possible emergency warning signs detected. Do not wait for chat guidance.</div>
              <a href="tel:112" className="rounded-lg bg-white px-3 py-1.5 text-sm font-bold text-red-600">Call 112</a>
            </div>
          )}
          <div className="flex-1 space-y-4 overflow-y-auto p-4 md:p-6">
            {messages.length === 0 && (
              <div className="mx-auto max-w-xl py-4 text-center">
                <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-[#0b1f44] to-[#0f9d94] text-white"><Sparkles className="h-7 w-7" /></div>
                <h2 className="text-xl font-bold">How can I help today?</h2>
                <p className="mt-1 text-sm text-slate-500">Tell me what you're experiencing, in your own words. Try one of these:</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {STARTERS.map((s) => <button key={s} onClick={() => send(s)} className="rounded-xl border border-slate-200 bg-white p-3 text-left text-sm text-slate-700 transition hover:border-[#0f9d94] hover:bg-teal-50">{s}</button>)}
                </div>
                <div className="mt-5 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-left text-xs text-slate-600"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#0f9d94]" />Your chat is saved only on this device. Messages are sent to the AI service to generate replies; avoid sharing your full name, phone or ID numbers.</div>
              </div>
            )}
            <AnimatePresence initial={false}>
              {messages.map((m) => (
                <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex gap-3 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                  <div className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${m.role === "user" ? "bg-slate-200 text-slate-600" : "bg-[#0b1f44] text-[#2dd4bf]"}`}>{m.role === "user" ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}</div>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${m.role === "user" ? "rounded-tr-sm bg-[#0b1f44] text-white" : "rounded-tl-sm bg-slate-100 text-slate-800"}`}>
                    {m.role === "assistant" ? <div className="prose prose-sm max-w-none prose-p:my-1"><Streamdown>{m.content}</Streamdown></div> : m.content}
                    {m.guidance && m.guidance.followUpQuestions.length > 0 && (
                      <ul className="mt-2 space-y-1 border-t border-slate-300/60 pt-2 text-sm font-medium text-[#0b1f44]">{m.guidance.followUpQuestions.map((q) => <li key={q}>• {q}</li>)}</ul>
                    )}
                    {m.guidance?.source === "demo-rules" && <div className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-amber-700">Demo rules mode · live AI unavailable</div>}
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {busy && (
              <div className="flex gap-3"><div className="grid h-8 w-8 place-items-center rounded-full bg-[#0b1f44] text-[#2dd4bf]"><Bot className="h-4 w-4" /></div>
                <div className="flex items-center gap-1 rounded-2xl bg-slate-100 px-4 py-4"><span className="dot h-2 w-2 rounded-full bg-slate-500" /><span className="dot h-2 w-2 rounded-full bg-slate-500" /><span className="dot h-2 w-2 rounded-full bg-slate-500" /></div></div>
            )}
            <div ref={endRef} />
          </div>
          {quick.length > 0 && !busy && (
            <div className="flex flex-wrap gap-2 border-t bg-slate-50 px-4 py-2.5">
              {quick.map((q) => <button key={q} onClick={() => send(q)} className="rounded-full border border-teal-200 bg-white px-3 py-1 text-sm text-teal-800 hover:bg-teal-50">{q}</button>)}
            </div>
          )}
          <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="flex items-end gap-2 border-t p-3">
            <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } }} rows={1} placeholder="Describe your symptoms…" className="max-h-32 min-h-[44px] flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-[15px] outline-none focus:border-[#0f9d94] focus:ring-2 focus:ring-teal-100" aria-label="Describe your symptoms" />
            <Button type="submit" disabled={busy || !input.trim()} className="h-11 rounded-xl bg-[#0f9d94] px-4 hover:bg-[#0c857d]" aria-label="Send"><Send className="h-4 w-4" /></Button>
          </form>
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-bold">Guidance</h3>
              {messages.length > 0 && <button onClick={() => { set({ messages: [], guidance: null, summary: null }); }} className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#0b1f44]"><RotateCcw className="h-3 w-3" />New chat</button>}
            </div>
            {guidance && guidance.stage === "guidance" || guidance?.urgency === "emergency" ? (
              <GuidancePanel g={guidance!} />
            ) : (
              <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">{guidance ? "Answer the follow-up questions and I'll show urgency, specialities and next steps here." : "Your urgency level, suggested speciality and next steps will appear here as we talk."}</div>
            )}
            {guidance && messages.length > 0 && (
              <div className="mt-5 grid gap-2">
                {guidance.urgency !== "emergency" && guidance.specialities[0] && <Button asChild className="bg-[#0b1f44] hover:bg-[#12356f]"><a href={doctorSearchUrl(guidance.specialities[0])} target="_blank" rel="noopener noreferrer"><Stethoscope className="mr-2 h-4 w-4" />Find {guidance.specialities[0]} doctors in Bengaluru</a></Button>}
                <Button variant="outline" onClick={() => nav("/summary")}><FileText className="mr-2 h-4 w-4" />Generate health summary</Button>
                <Button variant="outline" onClick={() => nav("/emergency")}><Siren className="mr-2 h-4 w-4" />Emergency help (112)</Button>
              </div>
            )}
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">MediGuide AI cannot diagnose or prescribe. If you feel very unwell, call <a href="tel:112" className="font-bold underline">112</a>. <Link href="/safety" asChild><a className="underline">Read how it works</a></Link>.</div>
        </aside>
      </div>
    </div>
  );
}
