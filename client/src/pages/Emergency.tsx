import { useMemo, useState } from "react";
import { Link } from "wouter";
import { AlertTriangle, Copy, Info, LocateFixed, MessageCircle, Navigation, Phone, Share2, Siren, HeartPulse } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { CITIES, getProviders, haversine, type Facility } from "@/data/providers";
import { useStore } from "@/lib/store";
import { DemoBadge } from "@/components/mg/Layout";
import { ProviderMap, Stars } from "@/pages/Doctors";
import { FacilityDialog, dirLink } from "@/pages/Facilities";
import { toast } from "sonner";

const HELPLINES = [
  ["112", "National emergency number (police, fire, ambulance)", "112"],
  ["108", "Ambulance service (available in many states; may vary)", "108"],
  ["102", "Ambulance for pregnant women & infants (many states)", "102"],
  ["14416", "Tele-MANAS mental health helpline (24x7)", "14416"],
  ["181", "Women helpline", "181"],
  ["1098", "Childline", "1098"],
];
const FIRST_AID: { t: string; steps: string[] }[] = [
  { t: "Chest pain / suspected heart attack", steps: ["Call 112 immediately.", "Keep the person calm, seated and resting; loosen tight clothing.", "If they are not allergic and a doctor has previously advised it, they may chew one regular aspirin. Do not give anything else by mouth.", "If unresponsive and not breathing normally, start CPR (below)."] },
  { t: "Stroke signs (FAST)", steps: ["Face drooping, Arm weakness, Speech difficulty = Time to call 112.", "Note the time symptoms started and tell the responders.", "Do not give food, drink or medicines. Keep the person lying with head slightly raised."] },
  { t: "Unresponsive & not breathing normally (CPR)", steps: ["Call 112 and ask someone to find an AED if available.", "Push hard and fast in the centre of the chest, about 100-120 compressions per minute, about 5 cm deep.", "Continue until help arrives or the person recovers. Hands-only CPR is acceptable if untrained."] },
  { t: "Severe bleeding", steps: ["Call 112.", "Press firmly on the wound with a clean cloth. Do not remove it if soaked; add more on top.", "Keep the injured part raised if possible and keep the person lying down."] },
  { t: "Choking (adult, can't speak or cough)", steps: ["Call 112 or ask someone else to.", "Give up to 5 firm back blows between the shoulder blades.", "Then up to 5 abdominal thrusts (Heimlich). Alternate until the object clears or the person becomes unresponsive (then start CPR)."] },
  { t: "Burns", steps: ["Cool the burn under cool running water for 20 minutes.", "Remove rings or tight items near the area before swelling. Do not apply ice, butter or toothpaste.", "Cover loosely with clean non-fluffy material. Call 112 for large, deep or facial burns."] },
  { t: "Seizure", steps: ["Stay calm and note the time. Move hard objects away.", "Do not hold the person down or put anything in the mouth.", "After shaking stops, place them on their side. Call 112 if it lasts over 5 minutes, repeats, or it is a first seizure."] },
  { t: "Snake bite / poisoning", steps: ["Call 112 and go to a hospital immediately.", "Keep the person still and the bitten limb at heart level; do not cut, suck or tie tightly.", "For poisoning, keep the container/label and do not induce vomiting unless instructed by professionals."] },
];

export default function Emergency() {
  const { city, profile } = useStore();
  const c = CITIES.find((x) => x.name === city) ?? CITIES[0];
  const [loc, setLoc] = useState<{ lat: number; lng: number; acc?: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [open, setOpen] = useState<Facility | null>(null);
  const origin = loc ?? c;
  const hospitals = useMemo(() => getProviders(city).facilities.filter((f) => f.kind === "hospital" && f.emergency).map((f) => ({ ...f, distanceKm: haversine(origin, f) })).sort((a, b) => a.distanceKm - b.distanceKm), [city, origin.lat, origin.lng]);
  const link = loc ? `https://maps.google.com/?q=${loc.lat},${loc.lng}` : "";
  const msg = `EMERGENCY: I need help. My location: ${link}`;

  const locate = () => {
    if (!navigator.geolocation) return toast.error("Location is not supported on this device");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setLoc({ lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy }); setLocating(false); toast.success("Location found. Distances updated."); },
      () => { setLocating(false); toast.error("Could not get location. Allow permission or use the city centre."); },
      { enableHighAccuracy: true, timeout: 10000 });
  };
  const copy = async () => { await navigator.clipboard.writeText(msg).then(() => toast.success("Message copied")).catch(() => toast.error("Copy failed")); };

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-red-700 via-red-600 to-[#7f1d1d] text-white">
        <div className="bg-grid absolute inset-0 opacity-10" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-8 px-4 py-10 md:grid-cols-[1.2fr_1fr] md:py-14">
          <div>
            <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold"><Siren className="h-3.5 w-3.5" />Emergency SOS · India</div>
            <h1 className="text-3xl font-extrabold md:text-5xl">In danger or a medical emergency?</h1>
            <p className="mt-3 max-w-xl text-red-50">Call <b>112</b> now. It connects you to India's emergency response services. Don't wait for chat advice.</p>
            <a href="tel:112" className="sos-pulse mt-6 flex w-full max-w-md items-center justify-center gap-3 rounded-2xl bg-white py-5 font-display text-2xl font-extrabold text-red-600 shadow-2xl hover:bg-red-50"><Phone className="h-7 w-7" /> Call 112 now</a>
            <p className="mt-3 flex max-w-md items-start gap-2 text-xs text-red-100"><Info className="mt-0.5 h-4 w-4 shrink-0" />This button opens your phone dialler with 112. MediGuide AI does <b>not</b> dispatch ambulances or track vehicles; that needs a live integration with emergency services.</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-5 backdrop-blur">
            <h2 className="text-lg font-bold">Share your location</h2>
            <p className="mt-1 text-sm text-red-50">Get your coordinates so you can tell responders or a trusted contact exactly where you are.</p>
            <Button onClick={locate} disabled={locating} className="mt-3 w-full bg-white font-semibold text-red-700 hover:bg-red-50"><LocateFixed className="mr-2 h-4 w-4" />{locating ? "Locating…" : loc ? "Update location" : "Use my current location"}</Button>
            {loc && (
              <div className="mt-3 space-y-2 rounded-xl bg-white p-3 text-sm text-slate-800">
                <div className="font-mono text-xs">{loc.lat.toFixed(5)}, {loc.lng.toFixed(5)} {loc.acc && `(±${Math.round(loc.acc)} m)`}</div>
                <div className="grid grid-cols-3 gap-2">
                  <Button size="sm" variant="outline" onClick={copy}><Copy className="mr-1 h-3.5 w-3.5" />Copy</Button>
                  <Button size="sm" variant="outline" asChild><a href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer"><MessageCircle className="mr-1 h-3.5 w-3.5" />WhatsApp</a></Button>
                  <Button size="sm" variant="outline" asChild><a href={`sms:${profile.emergencyContactPhone || ""}?body=${encodeURIComponent(msg)}`}><Share2 className="mr-1 h-3.5 w-3.5" />SMS</a></Button>
                </div>
                {!profile.emergencyContactPhone && <p className="text-xs text-slate-500">Add an emergency contact in <Link href="/my-health" className="underline">My Health</Link> to pre-fill SMS.</p>}
              </div>
            )}
            {profile.emergencyContactPhone && (
              <Button asChild variant="outline" className="mt-3 w-full border-white/40 bg-transparent text-white hover:bg-white/10"><a href={`tel:${profile.emergencyContactPhone}`}><Phone className="mr-2 h-4 w-4" />Call {profile.emergencyContactName || "emergency contact"}</a></Button>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8">
        <section>
          <h2 className="text-xl font-bold">Warning signs: call 112 immediately</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {["Chest pain, pressure or tightness", "Severe difficulty breathing", "Face drooping, arm weakness, slurred speech", "Unconsciousness or seizure", "Heavy bleeding that won't stop", "Vomiting or coughing blood", "Severe allergic reaction with swelling", "Thoughts of suicide or self-harm"].map((w) => (
              <div key={w} className="flex gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm font-medium text-red-900"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{w}</div>))}
          </div>
        </section>

        <section>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
            <div><h2 className="text-xl font-bold">Emergency hospitals in {city} <DemoBadge className="ml-1 align-middle" /></h2>
              <p className="text-sm text-slate-500">Fictional demo hospitals with emergency departments, sorted by distance from {loc ? "your location" : `${city} centre`}.</p></div>
          </div>
          <div className="grid gap-4 lg:grid-cols-[1fr_1.1fr]">
            <div className="space-y-3">
              {hospitals.slice(0, 5).map((h) => (
                <div key={h.id} className="rounded-xl border bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div><button className="text-left font-display font-bold hover:text-[#0f9d94]" onClick={() => setOpen(h)}>{h.name}</button><div className="text-xs text-slate-500">{h.area} · {h.distanceKm!.toFixed(1)} km · {h.beds} beds</div><div className="mt-1"><Stars r={h.rating} n={h.reviews} /></div></div>
                    <DemoBadge />
                  </div>
                  <div className="mt-3 flex gap-2"><Button size="sm" asChild className="bg-red-600 hover:bg-red-700"><a href={dirLink(h)} target="_blank" rel="noreferrer"><Navigation className="mr-1 h-3.5 w-3.5" />Directions</a></Button><Button size="sm" variant="outline" onClick={() => setOpen(h)}>Details</Button></div>
                </div>))}
              <Link href="/facilities" className="inline-block text-sm font-semibold text-[#0f9d94] underline">Browse all hospitals →</Link>
            </div>
            <ProviderMap items={hospitals.slice(0, 8)} onPick={(p) => setOpen(p as Facility)} height="h-[420px]" />
          </div>
        </section>

        <section className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold"><HeartPulse className="h-5 w-5 text-red-500" />First-aid checklist</h2>
            <p className="mb-3 text-sm text-slate-500">General guidance while waiting for help. It does not replace training or professional care.</p>
            <Accordion type="single" collapsible className="rounded-xl border bg-white px-4">
              {FIRST_AID.map((f, i) => (
                <AccordionItem key={f.t} value={String(i)}><AccordionTrigger className="text-left font-semibold">{f.t}</AccordionTrigger>
                  <AccordionContent><ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700">{f.steps.map((s) => <li key={s}>{s}</li>)}</ol></AccordionContent></AccordionItem>))}
            </Accordion>
          </div>
          <div>
            <h2 className="text-xl font-bold">Helplines in India</h2>
            <p className="mb-3 text-sm text-slate-500">Tap to call from your phone. Availability of 108/102 varies by state.</p>
            <div className="divide-y rounded-xl border bg-white">
              {HELPLINES.map(([n, d, t]) => (
                <a key={n} href={`tel:${t}`} className="flex items-center gap-3 p-3.5 hover:bg-slate-50"><span className="grid h-11 min-w-[3.5rem] place-items-center rounded-lg bg-red-50 px-2 font-display font-bold text-red-600">{n}</span><span className="flex-1 text-sm text-slate-700">{d}</span><Phone className="h-4 w-4 text-slate-400" /></a>))}
            </div>
            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600"><b className="text-[#0b1f44]">Integration-ready:</b> live ambulance dispatch, vehicle tracking and bed availability would connect here through partner APIs (e.g. state 108 services, hospital bed systems). They are <b>not connected</b> in this MVP.</div>
          </div>
        </section>
      </div>
      <FacilityDialog f={open} onClose={() => setOpen(null)} />
    </div>
  );
}
