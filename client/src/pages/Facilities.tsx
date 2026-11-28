import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Building2, Clock, Heart, MapIcon, MapPin, Navigation, Pill, Search, TestTube2, Siren, ListIcon, Phone } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CITIES, getProviders, haversine, type Facility, type FacilityType } from "@/data/providers";
import { SPECIALITIES } from "@shared/health";
import { useStore } from "@/lib/store";
import { DemoBadge, PageHeader } from "@/components/mg/Layout";
import { ProviderMap, Stars } from "@/pages/Doctors";
import { toast } from "sonner";

const TABS: { k: FacilityType; label: string; icon: any }[] = [
  { k: "hospital", label: "Hospitals", icon: Building2 },
  { k: "diagnostic", label: "Diagnostic centres", icon: TestTube2 },
  { k: "pharmacy", label: "Pharmacies", icon: Pill },
];
export const dirLink = (f: { lat: number; lng: number }) => `https://www.google.com/maps/dir/?api=1&destination=${f.lat},${f.lng}`;

export function FacilityCard({ f, onOpen }: { f: Facility; onOpen: () => void }) {
  const { saved, toggleSaved } = useStore();
  const fav = saved.includes(f.id);
  const Icon = TABS.find((t) => t.k === f.kind)!.icon;
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md">
      <div className="flex items-start gap-3">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-teal-50 text-[#0f9d94]"><Icon className="h-5 w-5" /></div>
        <div className="min-w-0 flex-1">
          <button onClick={onOpen} className="text-left"><h3 className="font-display font-bold text-[#0b1f44] hover:text-[#0f9d94]">{f.name}</h3></button>
          <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3 w-3" />{f.area}{f.distanceKm !== undefined && ` · ${f.distanceKm.toFixed(1)} km from centre`}</div>
        </div>
        <button onClick={() => { toggleSaved(f.id); toast(fav ? "Removed from saved" : "Saved to My Health"); }} aria-label="Save"><Heart className={`h-5 w-5 ${fav ? "fill-red-500 text-red-500" : "text-slate-400"}`} /></button>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
        {f.emergency && <span className="rounded bg-red-50 px-2 py-0.5 font-semibold text-red-700">Emergency dept</span>}
        {f.open24x7 && <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">Open 24x7</span>}
        {f.homeDelivery && <span className="rounded bg-violet-50 px-2 py-0.5 font-semibold text-violet-700">Home delivery</span>}
        {f.homeCollection && <span className="rounded bg-sky-50 px-2 py-0.5 font-semibold text-sky-700">Home sample collection</span>}
        {f.beds && <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600">{f.beds} beds</span>}
      </div>
      <div className="mt-3 flex items-center justify-between"><Stars r={f.rating} n={f.reviews} />
        <div className="flex gap-2"><Button size="sm" variant="outline" onClick={onOpen}>Details</Button><Button size="sm" asChild className="bg-[#0b1f44] hover:bg-[#12356f]"><a href={dirLink(f)} target="_blank" rel="noreferrer"><Navigation className="mr-1 h-3.5 w-3.5" />Directions</a></Button></div></div>
      <div className="mt-3 border-t pt-2"><DemoBadge /> <span className="text-[11px] text-slate-400">Fictional, unverified listing</span></div>
    </div>
  );
}

export function FacilityDialog({ f, onClose }: { f: Facility | null; onClose: () => void }) {
  return (
    <Dialog open={!!f} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        {f && (<>
          <DialogHeader><DialogTitle>{f.name}</DialogTitle><DialogDescription className="capitalize">{f.kind} · {f.area}, {f.city} <DemoBadge className="ml-1" /></DialogDescription></DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="rounded-lg bg-slate-50 p-3"><div className="text-xs text-slate-500">Address (fictional)</div>{f.address}</div>
            <div className="flex items-center gap-4"><Stars r={f.rating} n={f.reviews} /><span className="inline-flex items-center gap-1"><Clock className="h-4 w-4 text-slate-400" />{f.open24x7 ? "Open 24x7" : "9:00 - 21:00"}</span></div>
            <div><div className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">Services</div><div className="flex flex-wrap gap-1.5">{f.services.map((s) => <span key={s} className="rounded-md bg-teal-50 px-2 py-1 text-xs text-teal-800">{s}</span>)}</div></div>
            {f.specialities && <div><div className="mb-1 text-xs font-bold uppercase tracking-wider text-slate-500">Specialities</div><div className="flex flex-wrap gap-1.5">{f.specialities.map((s) => <Link key={s} href={`/doctors?speciality=${encodeURIComponent(s)}`} asChild><a className="rounded-md bg-slate-100 px-2 py-1 text-xs hover:bg-teal-100">{s}</a></Link>)}</div></div>}
            <div className="flex items-center gap-2 rounded-lg border border-dashed p-2.5 text-xs text-slate-500"><Phone className="h-3.5 w-3.5" />{f.phone} (placeholder, not a real number)</div>
            <Button asChild className="w-full bg-[#0f9d94] hover:bg-[#0c857d]"><a href={dirLink(f)} target="_blank" rel="noreferrer"><Navigation className="mr-2 h-4 w-4" />Open directions in Google Maps</a></Button>
            <p className="text-center text-[11px] text-slate-500">Integration-ready: replace with a verified facility API for live data.</p>
          </div>
        </>)}
      </DialogContent>
    </Dialog>
  );
}

export default function Facilities() {
  const { city } = useStore();
  const c = CITIES.find((x) => x.name === city) ?? CITIES[0];
  const [tab, setTab] = useState<FacilityType>("hospital");
  const [q, setQ] = useState("");
  const [only24, setOnly24] = useState(false);
  const [onlyEm, setOnlyEm] = useState(false);
  const [spec, setSpec] = useState("all");
  const [delivery, setDelivery] = useState(false);
  const [view, setView] = useState<"list" | "map">("list");
  const [open, setOpen] = useState<Facility | null>(null);
  const list = useMemo(() => {
    const ql = q.toLowerCase();
    return getProviders(city).facilities.filter((f) => f.kind === tab)
      .map((f) => ({ ...f, distanceKm: haversine(c, f) }))
      .filter((f) => (!only24 || f.open24x7) && (!onlyEm || f.emergency) && (spec === "all" || f.specialities?.includes(spec)) && (!delivery || f.homeDelivery || f.homeCollection) && (!ql || `${f.name} ${f.area} ${f.services.join(" ")}`.toLowerCase().includes(ql)))
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }, [city, tab, q, only24, onlyEm, spec, delivery, c]);
  const Chip = ({ on, set, children }: any) => <button onClick={() => set(!on)} className={`rounded-full border px-3 py-1.5 text-sm font-medium ${on ? "border-[#0f9d94] bg-teal-50 text-teal-800" : "border-slate-200 bg-white text-slate-600"}`}>{children}</button>;
  return (
    <div>
      <PageHeader eyebrow={`Demo directory · ${city}`} title="Hospitals, diagnostics & pharmacies" desc="Explore care options near the city centre. Sorted by distance.">
        <div className="mt-5 flex max-w-xl items-center gap-2 rounded-xl bg-white p-1.5 shadow-lg"><Search className="ml-2 h-5 w-5 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, area or service…" className="h-10 flex-1 bg-transparent text-slate-900 outline-none" aria-label="Search facilities" /></div>
      </PageHeader>
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900"><b>DEMO DATA:</b> every facility is fictional. For real emergencies call <a href="tel:112" className="font-bold underline">112</a> or visit the <Link href="/emergency" className="font-bold underline">Emergency page</Link>.</div>
        <div className="flex flex-wrap items-center gap-2">
          {TABS.map((t) => <button key={t.k} onClick={() => setTab(t.k)} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${tab === t.k ? "bg-[#0b1f44] text-white shadow" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}><t.icon className="h-4 w-4" />{t.label}</button>)}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Chip on={only24} set={setOnly24}>Open 24x7</Chip>
          {tab === "hospital" && <Chip on={onlyEm} set={setOnlyEm}><Siren className="mr-1 inline h-3.5 w-3.5" />Emergency dept</Chip>}
          {tab !== "hospital" && <Chip on={delivery} set={setDelivery}>{tab === "pharmacy" ? "Home delivery" : "Home collection"}</Chip>}
          {tab === "hospital" && (
            <Select value={spec} onValueChange={setSpec}><SelectTrigger className="h-9 w-[190px] bg-white" aria-label="Speciality"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">Any speciality</SelectItem>{SPECIALITIES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent></Select>
          )}
          <div className="ml-auto inline-flex rounded-lg border bg-white p-0.5">
            <button onClick={() => setView("list")} className={`rounded-md px-3 py-1.5 text-sm ${view === "list" ? "bg-[#0b1f44] text-white" : "text-slate-600"}`}><ListIcon className="mr-1 inline h-4 w-4" />List</button>
            <button onClick={() => setView("map")} className={`rounded-md px-3 py-1.5 text-sm ${view === "map" ? "bg-[#0b1f44] text-white" : "text-slate-600"}`}><MapIcon className="mr-1 inline h-4 w-4" />Map</button>
          </div>
        </div>
        <div className="mt-2 text-sm text-slate-500">{list.length} results</div>
        {list.length === 0 ? <div className="mt-8 rounded-2xl border border-dashed p-12 text-center text-slate-500">No results. Try removing a filter.</div>
          : view === "map" ? <div className="mt-3"><ProviderMap items={list} onPick={(p) => setOpen(p as Facility)} /></div>
          : <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{list.map((f) => <FacilityCard key={f.id} f={f} onOpen={() => setOpen(f)} />)}</div>}
      </div>
      <FacilityDialog f={open} onClose={() => setOpen(null)} />
    </div>
  );
}
