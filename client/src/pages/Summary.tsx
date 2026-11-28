import { Link } from "wouter";
import { Copy, Download, FileText, Loader2, Printer, Sparkles, Bot } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { profileContext, useStore, URGENCY_META } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/mg/Layout";
import { toast } from "sonner";
import type { HealthSummary } from "../../../server/mediguide";

function toText(s: HealthSummary, p: ReturnType<typeof useStore>["profile"], city: string) {
  const L = (t: string, a: string[]) => `${t}\n${a.length ? a.map((x) => `  - ${x}`).join("\n") : "  - None reported"}\n`;
  return [
    "MEDIGUIDE AI - PRE-CONSULTATION HEALTH SUMMARY", `Generated: ${new Date().toLocaleString("en-IN")} | City: ${city}`,
    "NOT A MEDICAL RECORD OR DIAGNOSIS. Prepared from patient-reported chat.\n",
    `Patient: ${p.name || "Not provided"} | Age: ${p.age || "-"} | Sex: ${p.sex || "-"} | Blood group: ${p.bloodGroup || "-"}`,
    `Known conditions: ${p.conditions || "None provided"}`, `Allergies: ${p.allergies || "None provided"}`, `Current medicines: ${p.medications || "None provided"}\n`,
    `Chief complaint: ${s.chiefComplaint}`, `Duration: ${s.duration}`, `Severity: ${s.severity}`, `Suggested urgency: ${s.urgency}\n`,
    L("Symptoms:", s.symptoms.map((x) => `${x.name}: ${x.detail}`)), L("Warning signs reported:", s.redFlagsReported),
    `Relevant history: ${s.relevantHistory}\n`, L("Possible areas to discuss (not diagnoses):", s.possibleAreasToDiscuss),
    L("Suggested specialities:", s.suggestedSpecialities), L("Questions to ask the doctor:", s.questionsForDoctor), L("Self-care so far:", s.selfCareSoFar),
  ].join("\n");
}

export default function Summary() {
  const { messages, guidance, profile, summary, set, city } = useStore();
  const gen = trpc.ai.summary.useMutation();
  const userCount = messages.filter((m) => m.role === "user").length;
  const run = async () => {
    try {
      const s = await gen.mutateAsync({ messages: messages.map(({ role, content }) => ({ role, content })), profile: profileContext({ ...profile, shareWithAI: true }), guidance });
      set({ summary: s });
      toast.success("Summary generated");
    } catch { toast.error("Could not generate summary. Please retry."); }
  };
  const download = () => {
    if (!summary) return;
    const blob = new Blob([toText(summary, profile, city)], { type: "text/plain" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "mediguide-health-summary.txt"; a.click(); URL.revokeObjectURL(a.href);
  };
  const Box = ({ t, items }: { t: string; items: string[] }) => (
    <div><h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">{t}</h3>
      {items.length ? <ul className="list-disc space-y-1 pl-5 text-sm">{items.map((i) => <li key={i}>{i}</li>)}</ul> : <p className="text-sm text-slate-400">None reported</p>}</div>
  );
  return (
    <div>
      <PageHeader eyebrow="Structured · shareable with your doctor" title="Health summary" desc="Turns your conversation and profile into a one-page summary you can print or take to a consultation." />
      <div className="mx-auto max-w-4xl px-4 py-6">
        {userCount === 0 ? (
          <div className="rounded-2xl border border-dashed p-12 text-center"><FileText className="mx-auto h-12 w-12 text-slate-300" /><h2 className="mt-3 text-lg font-bold">No conversation yet</h2><p className="mt-1 text-sm text-slate-500">Describe your symptoms to the assistant first, and the summary will be built from that chat.</p>
            <Button asChild className="mt-4 bg-[#0f9d94] hover:bg-[#0c857d]"><Link href="/assistant"><Bot className="mr-2 h-4 w-4" />Talk to the assistant</Link></Button></div>
        ) : (
          <>
            <div className="no-print mb-4 flex flex-wrap items-center gap-2">
              <Button onClick={run} disabled={gen.isPending} className="bg-[#0f9d94] hover:bg-[#0c857d]">{gen.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}{summary ? "Regenerate" : "Generate summary"}</Button>
              {summary && <>
                <Button variant="outline" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" />Print / Save PDF</Button>
                <Button variant="outline" onClick={download}><Download className="mr-2 h-4 w-4" />Download .txt</Button>
                <Button variant="outline" onClick={() => navigator.clipboard.writeText(toText(summary, profile, city)).then(() => toast.success("Copied"))}><Copy className="mr-2 h-4 w-4" />Copy</Button></>}
              <span className="text-xs text-slate-500">{userCount} message{userCount > 1 ? "s" : ""} from your chat will be used.{!profile.name && " Add your profile in My Health for a richer summary."}</span>
            </div>
            {summary ? (
              <article id="print-area" className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
                <header className="flex flex-wrap items-start justify-between gap-2 border-b pb-4">
                  <div><div className="font-display text-xl font-bold text-[#0b1f44]">MediGuide AI · Health Summary</div><div className="text-xs text-slate-500">{new Date().toLocaleString("en-IN")} · {city}{summary.source === "demo-rules" && " · demo rules mode (live AI unavailable)"}</div></div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${(URGENCY_META[summary.urgency] ?? URGENCY_META.unknown).tone}`}>{(URGENCY_META[summary.urgency] ?? { label: summary.urgency }).label}</span>
                </header>
                <div className="grid gap-2 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-4">
                  {[["Patient", profile.name], ["Age", profile.age], ["Sex", profile.sex], ["Blood group", profile.bloodGroup]].map(([l, v]) => <div key={l}><div className="text-xs text-slate-500">{l}</div><div className="font-semibold">{v || "Not provided"}</div></div>)}
                  <div className="sm:col-span-2"><div className="text-xs text-slate-500">Conditions</div><div className="font-semibold">{profile.conditions || "Not provided"}</div></div>
                  <div><div className="text-xs text-slate-500">Allergies</div><div className="font-semibold">{profile.allergies || "Not provided"}</div></div>
                  <div><div className="text-xs text-slate-500">Medicines</div><div className="font-semibold">{profile.medications || "Not provided"}</div></div>
                </div>
                <div><h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">Chief complaint</h3><p className="mt-1 text-lg font-semibold">{summary.chiefComplaint}</p>
                  <p className="mt-1 text-sm text-slate-600">Duration: <b>{summary.duration}</b> · Severity: <b>{summary.severity}</b></p></div>
                <div><h3 className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">Symptoms</h3>
                  <div className="grid gap-2 sm:grid-cols-2">{summary.symptoms.map((s, i) => <div key={i} className="rounded-lg border p-2.5 text-sm"><b>{s.name}</b><div className="text-slate-600">{s.detail}</div></div>)}</div></div>
                <div className="grid gap-5 sm:grid-cols-2"><Box t="Warning signs reported" items={summary.redFlagsReported} /><Box t="Suggested specialities" items={summary.suggestedSpecialities} /></div>
                <div><h3 className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">Relevant history</h3><p className="text-sm">{summary.relevantHistory}</p></div>
                <Box t="Possible areas to discuss (not diagnoses)" items={summary.possibleAreasToDiscuss} />
                <div className="grid gap-5 sm:grid-cols-2"><Box t="Questions to ask the doctor" items={summary.questionsForDoctor} /><Box t="Self-care so far" items={summary.selfCareSoFar} /></div>
                <footer className="border-t pt-3 text-[11px] text-slate-500">Generated by an AI assistant from patient-reported information. It is not a diagnosis, prescription or medical record. Verify all details with a licensed clinician. In an emergency call 112.</footer>
              </article>
            ) : (
              <div className="rounded-2xl border border-dashed bg-slate-50 p-10 text-center text-slate-500">{gen.isPending ? "Building your summary…" : "Click Generate summary to create a structured document from your chat and profile."}</div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
