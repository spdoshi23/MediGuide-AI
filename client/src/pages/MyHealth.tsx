import { useState } from "react";
import { Link } from "wouter";
import { CalendarDays, Lock, Trash2, Heart, Bot, ShieldCheck, Save } from "lucide-react";
import { useStore, type Profile } from "@/lib/store";
import { findProvider, type Doctor, type Facility } from "@/data/providers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { DemoBadge, PageHeader } from "@/components/mg/Layout";
import { toast } from "sonner";

export default function MyHealth() {
  const s = useStore();
  const [p, setP] = useState<Profile>(s.profile);
  const [tab, setTab] = useState("profile");
  const f = (k: keyof Profile) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setP({ ...p, [k]: e.target.value });
  const savedItems = s.saved.map(findProvider).filter(Boolean) as (Doctor | Facility)[];
  const field = (label: string, k: keyof Profile, ph = "", area = false) => (
    <div><label className="mb-1 block text-sm font-semibold">{label}</label>
      {area ? <textarea value={p[k] as string} onChange={f(k)} placeholder={ph} rows={2} className="w-full rounded-md border border-input bg-white px-3 py-2 text-sm outline-none focus:border-[#0f9d94]" /> : <Input value={p[k] as string} onChange={f(k)} placeholder={ph} />}</div>
  );
  return (
    <div>
      <PageHeader eyebrow="Private · stored on this device" title="My Health" desc="Your profile, appointment requests, saved providers and consultation history." />
      <div className="mx-auto max-w-4xl px-4 py-6">
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="profile">Profile</TabsTrigger><TabsTrigger value="appts">Appointments ({s.appointments.length})</TabsTrigger>
            <TabsTrigger value="saved">Saved ({savedItems.length})</TabsTrigger><TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          <TabsContent value="profile" className="mt-4 space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-teal-200 bg-teal-50 p-4 text-sm text-teal-900"><Lock className="mt-0.5 h-4 w-4 shrink-0" /><div><b>Privacy:</b> this profile is saved only in this browser (localStorage), not on our servers. It is sent to the AI only if you switch on "Use profile to personalise AI answers" below. Use a private device; clear data anytime.</div></div>
            <div className="grid gap-4 rounded-2xl border bg-white p-5 sm:grid-cols-2">
              {field("Name (optional)", "name", "Your name")}{field("Age", "age", "e.g. 34")}
              {field("Sex", "sex", "Female / Male / Other")}{field("Blood group", "bloodGroup", "e.g. B+")}
              <div className="sm:col-span-2">{field("Known conditions", "conditions", "e.g. Type 2 diabetes, hypertension", true)}</div>
              {field("Allergies", "allergies", "e.g. Penicillin")}{field("Current medicines", "medications", "As prescribed by your doctor")}
              {field("Emergency contact name", "emergencyContactName")}{field("Emergency contact phone", "emergencyContactPhone", "+91…")}
              <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3 sm:col-span-2"><div><div className="text-sm font-semibold">Use profile to personalise AI answers</div><div className="text-xs text-slate-500">Sends age, sex, conditions, allergies and medicines (not name/phone) with chat messages.</div></div><Switch checked={p.shareWithAI} onCheckedChange={(v) => setP({ ...p, shareWithAI: v })} /></div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button className="bg-[#0f9d94] hover:bg-[#0c857d]" onClick={() => { s.set({ profile: p }); toast.success("Profile saved on this device"); }}><Save className="mr-2 h-4 w-4" />Save profile</Button>
              <AlertDialog><AlertDialogTrigger asChild><Button variant="outline" className="text-red-600"><Trash2 className="mr-2 h-4 w-4" />Erase all my data</Button></AlertDialogTrigger>
                <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Erase all data on this device?</AlertDialogTitle><AlertDialogDescription>This deletes your profile, chat, summary, saved providers and appointment requests. This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
                  <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => { s.clearAll(); setP({ ...s.profile, name: "", age: "", sex: "", bloodGroup: "", conditions: "", allergies: "", medications: "", emergencyContactName: "", emergencyContactPhone: "", shareWithAI: false }); toast.success("All data erased"); }}>Erase</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
            </div>
          </TabsContent>
          <TabsContent value="appts" className="mt-4 space-y-3">
            <div className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900"><b>DEMO:</b> appointment requests are saved locally and are not sent to any clinic.</div>
            {s.appointments.length === 0 ? <Empty icon={CalendarDays} text="No appointment requests yet." href="/doctors" cta="Find a doctor" /> :
              s.appointments.map((a) => (
                <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
                  <div><div className="font-display font-bold">{a.doctorName} <DemoBadge className="ml-1" /></div><div className="text-sm text-slate-600">{a.speciality} · {a.hospital}, {a.city}</div>
                    <div className="mt-1 text-sm"><CalendarDays className="mr-1 inline h-4 w-4 text-[#0f9d94]" />{new Date(a.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })} at {a.slot} · {a.mode} · for {a.patientName}</div></div>
                  <div className="flex items-center gap-2"><span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800">{a.status}</span><Button size="sm" variant="outline" onClick={() => { s.cancelAppointment(a.id); toast("Request cancelled"); }}>Cancel</Button></div>
                </div>))}
          </TabsContent>
          <TabsContent value="saved" className="mt-4 space-y-3">
            {savedItems.length === 0 ? <Empty icon={Heart} text="Tap the heart on a doctor or facility to save it here." href="/doctors" cta="Browse doctors" /> :
              savedItems.map((it) => (
                <div key={it.id} className="flex items-center justify-between rounded-xl border bg-white p-4"><div><div className="font-display font-bold">{it.name} <DemoBadge className="ml-1" /></div><div className="text-sm capitalize text-slate-600">{it.kind === "doctor" ? (it as Doctor).speciality : it.kind} · {it.area}, {it.city}</div></div>
                  <Button size="sm" variant="outline" onClick={() => s.toggleSaved(it.id)}>Remove</Button></div>))}
          </TabsContent>
          <TabsContent value="history" className="mt-4 space-y-3">
            {s.messages.length === 0 ? <Empty icon={Bot} text="Your assistant conversations will appear here." href="/assistant" cta="Start a conversation" /> : (
              <div className="rounded-xl border bg-white p-4">
                <div className="mb-2 flex items-center justify-between"><div className="font-semibold">Latest consultation ({s.messages.length} messages)</div><div className="flex gap-2"><Button size="sm" variant="outline" asChild><Link href="/assistant">Continue</Link></Button><Button size="sm" variant="outline" onClick={() => { s.resetChat(); toast("Chat cleared"); }}>Clear</Button></div></div>
                <div className="max-h-80 space-y-2 overflow-y-auto text-sm">{s.messages.map((m) => <div key={m.id} className={m.role === "user" ? "text-right" : ""}><span className={`inline-block max-w-[85%] rounded-xl px-3 py-2 ${m.role === "user" ? "bg-[#0b1f44] text-white" : "bg-slate-100"}`}>{m.content}</span></div>)}</div>
              </div>)}
          </TabsContent>
        </Tabs>
        <div className="mt-6 flex items-center gap-2 text-xs text-slate-500"><ShieldCheck className="h-4 w-4" />No account needed. Data never leaves your browser except chat text sent to generate AI replies.</div>
      </div>
    </div>
  );
}
function Empty({ icon: I, text, href, cta }: any) {
  return <div className="rounded-2xl border border-dashed p-10 text-center"><I className="mx-auto h-10 w-10 text-slate-300" /><p className="mt-2 text-sm text-slate-500">{text}</p><Button asChild className="mt-3 bg-[#0f9d94] hover:bg-[#0c857d]"><Link href={href}>{cta}</Link></Button></div>;
}
