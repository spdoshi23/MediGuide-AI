import { useState } from "react";
import { Link } from "wouter";
import { AlertTriangle, Brain, CheckCircle2, Database, Lock, RefreshCw, ShieldCheck, Siren, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { PageHeader } from "@/components/mg/Layout";

export function Safety() {
  const items = [
    [Brain, "What the AI does", "MediGuide AI uses a large language model to ask follow-up questions, explain possible causes cautiously and suggest a speciality and urgency level. It can be wrong, incomplete or out of date."],
    [AlertTriangle, "What it never does", "It does not diagnose conditions, prescribe medicines or doses, replace a doctor, or provide emergency services. Outputs are navigation guidance only."],
    [Siren, "Emergencies", "If you have chest pain, severe breathlessness, stroke signs, heavy bleeding, unconsciousness, seizures or thoughts of self-harm, call 112 immediately. The SOS button opens your phone dialler; the app does not dispatch ambulances, track vehicles, or recommend hospitals."],
    [Database, "Directory data", "Facility listings come from OpenStreetMap contributors and are source-listed, not independently verified. They may be out of date, incomplete or wrong, and say nothing about emergency capability, beds or which doctors work there. No doctor listings, ratings, fees, availability or bookings are shown. A separate, clearly marked Demo Mode with fictional data exists for presentations only."],
    [Lock, "Privacy", "Profile, chats, summaries and saved listings are stored only in this browser. Chat text is sent to the AI service to produce replies; avoid entering identifiers. Listing reports you submit are stored on the server (your IP is used only for rate limiting), so do not include personal or medical details. You can erase local data from My Health."],
  ] as const;
  return (
    <div><PageHeader eyebrow="Trust & safety" title="Disclaimer, AI limits & privacy" desc="Read this before relying on any guidance." />
      <div className="mx-auto max-w-3xl space-y-4 px-4 py-8">
        {items.map(([I, t, d]) => <div key={t} className="flex gap-4 rounded-2xl border bg-white p-5"><I className="mt-0.5 h-6 w-6 shrink-0 text-[#0f9d94]" /><div><h2 className="font-display text-lg font-bold">{t}</h2><p className="mt-1 text-sm text-slate-600">{d}</p></div></div>)}
        <div className="rounded-2xl bg-[#0b1f44] p-5 text-center text-white"><ShieldCheck className="mx-auto h-7 w-7 text-[#2dd4bf]" /><p className="mt-2 text-sm">Always consult a licensed medical professional for health decisions.</p><a href="tel:112" className="mt-3 inline-block rounded-lg bg-red-600 px-5 py-2 font-bold">Emergency: call 112</a></div>
      </div></div>
  );
}

const TONE: Record<string, string> = { connected: "bg-emerald-100 text-emerald-800", blocked: "bg-red-100 text-red-800", manual_only: "bg-amber-100 text-amber-800", not_evaluated: "bg-slate-200 text-slate-700" };
const LABEL: Record<string, string> = { connected: "Connected", blocked: "Blocked", manual_only: "Manual only", not_evaluated: "Not integrated" };
const when = (d: any) => (d ? new Date(d).toLocaleString("en-IN") : "never");

export function Integrations() {
  const status = trpc.directory.status.useQuery(undefined, { refetchInterval: 15000 });
  const utils = trpc.useUtils();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const refresh = trpc.directory.refresh.useMutation({
    onSuccess: (r) => { setMsg({ ok: r.ok, text: r.message }); utils.directory.invalidate(); },
    onError: (e) => setMsg({ ok: false, text: e.message }),
  });
  const s = status.data;
  const c = s?.coverage;
  const pct = (n: any) => (c && Number(c.total) ? `${Math.round((Number(n) / Number(c.total)) * 100)}%` : "n/a");
  return (
    <div><PageHeader eyebrow="Transparency" title="Data sources & status" desc="Exactly what is connected, what is blocked, what access each blocked source needs, and how fresh the live data is." />
      <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <section className="rounded-2xl border bg-white p-5" data-testid="refresh-status">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold">Live directory refresh</h2>
            <Button onClick={() => { setMsg(null); refresh.mutate(); }} disabled={refresh.isPending} className="bg-[#0b1f44]"><RefreshCw className={`mr-2 h-4 w-4 ${refresh.isPending ? "animate-spin" : ""}`} />{refresh.isPending ? "Refreshing (up to 2 min)…" : "Request refresh"}</Button>
          </div>
          {msg && <div role="status" className={`mt-3 rounded-lg p-3 text-sm ${msg.ok ? "bg-emerald-50 text-emerald-900" : "bg-amber-50 text-amber-900"}`}>{msg.text}</div>}
          <div className="mt-3 grid gap-3 text-sm sm:grid-cols-4">
            <Stat l="Last successful refresh" v={when(s?.lastSuccessAt)} />
            <Stat l="Age" v={s?.ageHours == null ? "n/a" : `${s.ageHours} h`} />
            <Stat l="Freshness" v={!s?.lastSuccessAt ? "No data" : s.stale ? "STALE (>48 h)" : "Fresh"} bad={!s?.lastSuccessAt || s.stale} />
            <Stat l="Latest attempt" v={s?.lastRunStatus ?? "none"} bad={s?.lastRunStatus === "failed"} />
          </div>
          {s?.lastError && <div className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-900"><b>Last error:</b> {s.lastError}. Previously fetched data stays visible and flagged until a refresh succeeds.</div>}
          <p className="mt-3 text-xs text-slate-500">Policy: the server fetches the public Overpass API in one batch query, at most once per 20 hours (retry 30 minutes after a failure), and checks the result is plausible before replacing data. Listings missing from a successful fetch are hidden, not deleted. Searches never trigger live queries. Source data timestamp: {s?.sourceTimestamp ?? "n/a"}.</p>
          {s && s.runs.length > 0 && (
            <div className="mt-3 overflow-x-auto"><table className="w-full text-left text-xs"><thead className="text-slate-500"><tr><th className="py-1 pr-3">Started</th><th className="pr-3">Trigger</th><th className="pr-3">Status</th><th className="pr-3">Fetched</th><th className="pr-3">Stored</th><th className="pr-3">Hidden</th><th>Error</th></tr></thead>
              <tbody>{s.runs.map((r) => <tr key={r.id} className="border-t"><td className="py-1 pr-3">{when(r.startedAt)}</td><td className="pr-3">{r.trigger}</td><td className={`pr-3 font-semibold ${r.status === "failed" ? "text-red-700" : ""}`}>{r.status}</td><td className="pr-3">{r.fetched ?? "-"}</td><td className="pr-3">{r.upserted ?? "-"}</td><td className="pr-3">{r.deactivated ?? "-"}</td><td className="max-w-[240px] truncate">{r.error ?? ""}</td></tr>)}</tbody></table></div>
          )}
        </section>

        <section className="rounded-2xl border bg-white p-5" data-testid="coverage">
          <h2 className="font-display text-xl font-bold">Coverage of what is connected</h2>
          {c && Number(c.total) > 0 ? (<>
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-5">
              <Stat l="Listings" v={String(c.total)} /><Stat l="With address" v={pct(c.withAddress)} /><Stat l="With phone" v={pct(c.withPhone)} /><Stat l="With opening hours" v={pct(c.withHours)} /><Stat l="Edited >2 yrs ago" v={pct(c.olderThan2y)} />
            </div>
            <div className="mt-4 text-sm font-semibold">Listings by part of the city (relative to the city centre)</div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">{c.zones.map((z: any) => <div key={z.z} className="rounded-lg bg-slate-50 p-3"><div className="text-xs text-slate-500">{({ NE: "North-east", NW: "North-west", SE: "South-east", SW: "South-west" } as any)[z.z]}</div><b>{z.n}</b> listings · {z.ph} with phone</div>)}</div>
            <div className="mt-3 text-xs text-slate-500">Open user reports awaiting review: {c.openReports}</div>
          </>) : <p className="mt-2 text-sm text-slate-500">No data loaded yet.</p>}
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><b>What remains uncovered in Bengaluru:</b> OpenStreetMap is volunteer-mapped, so density is uneven and many facilities are missing, mis-tagged, closed, or lack phone numbers and hours. Registered facilities in ABDM's Health Facility Registry that were never mapped on OSM are completely absent, and we cannot measure how many because HFR is blocked. Outer and newer areas are likely under-mapped. There are no doctors, no beds, no ambulances and no booking anywhere in the city.</div>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold">Every source we evaluated (checked 28 Nov 2026)</h2>
          {s?.sources.map((x) => (
            <div key={x.id} className="rounded-2xl border bg-white p-5" data-testid={`source-${x.id}`}>
              <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-display text-lg font-bold">{x.name}</h3><div className="text-xs text-slate-500">Covers: {x.covers}</div></div>
                <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${TONE[x.status]}`}>{x.status === "connected" ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}{LABEL[x.status]}</span></div>
              <p className="mt-2 text-sm text-slate-600">{x.summary}</p>
              {x.accessNeeded && <p className="mt-2 text-sm"><b>Access needed:</b> {x.accessNeeded}</p>}
              <p className="mt-2 text-sm"><b>Fields it would provide:</b> {x.fields.join(", ")}</p>
              <p className="mt-1 text-sm"><b>Permitted use:</b> {x.permittedUse}</p>
              <p className="mt-1 text-sm"><b>Update limits:</b> {x.updateLimits}</p>
              {x.url && <a className="mt-2 inline-block text-xs font-semibold text-[#0f9d94] underline" target="_blank" rel="noopener noreferrer" href={x.url}>Source / terms</a>}
            </div>))}
          {!s && <div className="h-32 animate-pulse rounded-2xl bg-slate-100" />}
        </section>

        <section className="rounded-2xl border bg-white p-5 text-sm text-slate-600">
          <h2 className="font-display text-lg font-bold text-slate-900">Other parts of the app</h2>
          <p className="mt-1"><b>AI assistant:</b> live, via the built-in Manus LLM (falls back to labelled demo rules if unavailable). <b>Maps:</b> Google Maps through the Manus proxy; display only, no directions. <b>Demo mode:</b> a separate, clearly marked presentation set with fictional doctors and facilities: <Link href="/demo/facilities" className="font-semibold text-[#0f9d94] underline">Demo facilities</Link> · <Link href="/demo/doctors" className="font-semibold text-[#0f9d94] underline">Demo doctors</Link>. Never use demo data for real care.</p>
        </section>
      </div>
    </div>
  );
}
function Stat({ l, v, bad }: { l: string; v: string; bad?: boolean }) {
  return <div className={`rounded-lg p-3 ${bad ? "bg-red-50 text-red-900" : "bg-slate-50"}`}><div className="text-xs text-slate-500">{l}</div><div className="font-semibold">{v}</div></div>;
}
